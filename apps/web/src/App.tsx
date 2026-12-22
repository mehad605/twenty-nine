import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import type { GameAction, GameEvent, GameRules, PlayerView, Seat } from '@twenty9/engine';
import type { LobbySnapshot, MatchCheckpoint, PresetEmoteId } from '@twenty9/protocol';
import {
  BUILTIN_THEMES,
  CLEAN_CLASSIC_THEME,
  applyThemeCssVars,
  type ThemeManifest
} from '@twenty9/themes';
import {
  GuestTableController,
  HostTableController,
  LocalBotsTransport,
  NativeLanTransport,
  OfflineQrTransport,
  TrysteroTransport,
  VoiceManager,
  generateRoomCode,
  isNativeLanAvailable,
  loadProfile,
  saveProfile,
  subscribeFriendChannel,
  type DiscoveredLanRoom,
  type FriendInvitePayload,
  type StoredProfile,
  type TableControllerListener,
  type VoiceState
} from '@twenty9/net';
import { playBidTap, playCardToss, playTrickWin, playTrumpReveal, triggerHaptic } from './audioFx.js';
import { STRINGS, type Lang } from './i18n.js';
import { LobbyView } from './components/LobbyView.js';
import { ProfileModal, ThemesModal, TutorialModal } from './components/Modals.js';
import { TableView } from './components/TableView.js';
import { PortraitAvatar } from './components/Avatars.js';
import {
  IconBook,
  IconBot,
  IconClose,
  IconGlobe,
  IconInfo,
  IconPalette,
  IconUsers,
  IconWifi
} from './components/Icons.js';

const CUSTOM_THEMES_KEY = 'twenty9.customThemes.v1';
const PREFS_KEY = 'twenty9.prefs.v1';

interface UserPrefs {
  lang: Lang;
  themeId: string;
  fourColor: boolean;
  soundOn: boolean;
  vibrateOn: boolean;
}

function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<UserPrefs>;
      return {
        lang: p.lang === 'bn' ? 'bn' : 'en',
        themeId: typeof p.themeId === 'string' ? p.themeId : CLEAN_CLASSIC_THEME.id,
        fourColor: Boolean(p.fourColor),
        soundOn: p.soundOn !== false,
        vibrateOn: p.vibrateOn !== false
      };
    }
  } catch {
    // ignore
  }
  return {
    lang: 'en',
    themeId: CLEAN_CLASSIC_THEME.id,
    fourColor: false,
    soundOn: true,
    vibrateOn: true
  };
}

function loadCustomThemes(): ThemeManifest[] {
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_KEY);
    return raw ? (JSON.parse(raw) as ThemeManifest[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [profile, setProfile] = useState<StoredProfile>(() => loadProfile());
  const [prefs, setPrefs] = useState<UserPrefs>(() => loadPrefs());
  const [customThemes, setCustomThemes] = useState<ThemeManifest[]>(() => loadCustomThemes());

  const [roomInput, setRoomInput] = useState<string>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#join=')) {
      return decodeURIComponent(window.location.hash.slice('#join='.length));
    }
    return '';
  });

  const [notice, setNotice] = useState<string>('');
  const [modal, setModal] = useState<'none' | 'tutorial' | 'themes' | 'profile' | 'offline'>('none');

  // Active session state
  const [lobby, setLobby] = useState<LobbySnapshot | null>(null);
  const [view, setView] = useState<PlayerView | null>(null);
  const [latestEvents, setLatestEvents] = useState<readonly GameEvent[]>([]);
  const [eventSeq, setEventSeq] = useState<number>(0);
  const [turnDeadlineMs, setTurnDeadlineMs] = useState<number | null>(null);
  const [isHost, setIsHost] = useState<boolean>(false);
  const [activeEmotes, setActiveEmotes] = useState<Partial<Record<Seat, PresetEmoteId>>>({});
  const [hostLostCheckpoint, setHostLostCheckpoint] = useState<MatchCheckpoint | null>(null);
  const [hostLost, setHostLost] = useState<boolean>(false);
  const [incomingInvite, setIncomingInvite] = useState<FriendInvitePayload | null>(null);

  // Offline modal state
  const [lanRooms, setLanRooms] = useState<DiscoveredLanRoom[]>([]);
  const [offlineOfferInput, setOfflineOfferInput] = useState('');
  const [offlineAnswerCode, setOfflineAnswerCode] = useState('');
  const [offlineAnswerQr, setOfflineAnswerQr] = useState('');
  const [offlineStatus, setOfflineStatus] = useState('');

  const hostCtrlRef = useRef<HostTableController | null>(null);
  const guestCtrlRef = useRef<GuestTableController | null>(null);
  const offlineQrRef = useRef<OfflineQrTransport | null>(null);
  const trysteroRef = useRef<TrysteroTransport | null>(null);
  const voiceRef = useRef<VoiceManager | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const [voiceState, setVoiceState] = useState<VoiceState>({
    allowedByHost: true,
    micEnabled: false,
    masterMuted: false,
    mutedPeers: [],
    speakingPeers: [],
    localSpeaking: false,
    error: null
  });

  const allThemes = useMemo(() => [...BUILTIN_THEMES, ...customThemes], [customThemes]);
  const activeTheme = useMemo(
    () => allThemes.find((t) => t.id === prefs.themeId) ?? CLEAN_CLASSIC_THEME,
    [allThemes, prefs.themeId]
  );
  const themeRef = useRef(activeTheme);
  themeRef.current = activeTheme;

  const t = STRINGS[prefs.lang];

  useEffect(() => {
    applyThemeCssVars(activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    if (profile.friends.length === 0 || typeof navigator === 'undefined' || !navigator.onLine) {
      return;
    }
    const cleanups: (() => void)[] = [];
    let cancelled = false;
    for (const f of profile.friends) {
      void subscribeFriendChannel(f.pairSecret, (inv) => {
        if (!cancelled && inv.fromPlayerId !== profile.identity.playerId) {
          setIncomingInvite(inv);
        }
      })
        .then((ch) => {
          if (cancelled) ch.leave();
          else cleanups.push(ch.leave);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
      for (const fn of cleanups) fn();
    };
  }, [profile.friends, profile.identity.playerId]);

  const cleanupSession = () => {
    hostCtrlRef.current?.destroy();
    hostCtrlRef.current = null;
    guestCtrlRef.current?.destroy();
    guestCtrlRef.current = null;
    offlineQrRef.current = null;
    trysteroRef.current = null;
    voiceRef.current?.destroy();
    voiceRef.current = null;
    setLobby(null);
    setView(null);
    setLatestEvents([]);
    setEventSeq(0);
    setTurnDeadlineMs(null);
    setIsHost(false);
    setHostLost(false);
    setHostLostCheckpoint(null);
    setActiveEmotes({});
  };

  const handleAudioEvents = (events: readonly GameEvent[]) => {
    const sound = prefsRef.current.soundOn;
    const vib = prefsRef.current.vibrateOn;
    const th = themeRef.current;
    for (const ev of events) {
      if (ev.type === 'CARD_PLAYED') {
        playCardToss(th.sounds?.cardPlayHz ?? 220, sound);
        triggerHaptic(10, vib);
      } else if (ev.type === 'BID_PLACED' || ev.type === 'BID_PASSED') {
        playBidTap(sound);
      } else if (ev.type === 'TRUMP_REVEALED' || ev.type === 'PAIR_DECLARED') {
        playTrumpReveal(th.sounds?.trumpRevealHz ?? 392, sound);
        triggerHaptic(24, vib);
      } else if (ev.type === 'TRICK_WON') {
        playTrickWin(th.sounds?.trickWinHz ?? 587, sound);
      }
    }
  };

  const makeListener = (): TableControllerListener => ({
    onLobbyChange: (nextLobby) => {
      setLobby(nextLobby);
      voiceRef.current?.setAllowedByHost(nextLobby.rules.voiceAllowed);
    },
    onViewChange: (nextView, events, deadline) => {
      setView(nextView);
      setTurnDeadlineMs(deadline);
      if (events.length > 0) {
        setLatestEvents(events);
        setEventSeq((n) => n + 1);
        handleAudioEvents(events);
      }
    },
    onEmote: (seat, emote) => {
      setActiveEmotes((prev) => ({ ...prev, [seat]: emote }));
      setTimeout(() => {
        setActiveEmotes((prev) => {
          const copy = { ...prev };
          if (copy[seat] === emote) delete copy[seat];
          return copy;
        });
      }, 2400);
    },
    onNotice: (msg) => setNotice(msg),
    onHostLost: (cp) => {
      setHostLost(true);
      setHostLostCheckpoint(cp);
    }
  });

  const initVoice = (trystero?: TrysteroTransport | null, offlineQr?: OfflineQrTransport | null) => {
    voiceRef.current?.destroy();
    const vm = new VoiceManager((localStream) => {
      if (localStream) {
        trystero?.addAudioStream(localStream);
        offlineQr?.addAudioStream(localStream);
      }
    });
    vm.subscribe(setVoiceState);
    trystero?.onPeerStream((stream, peerId) => vm.attachRemoteStream(peerId, stream));
    offlineQr?.onPeerStream((stream, peerId) => vm.attachRemoteStream(peerId, stream));
    voiceRef.current = vm;
  };

  const ensureIdentity = () => {
    const nick = profile.identity.nickname.trim() || 'Player';
    if (nick !== profile.identity.nickname) {
      const next = { ...profile, identity: { ...profile.identity, nickname: nick } };
      setProfile(next);
      return next;
    }
    return profile;
  };

  const startPracticeBots = () => {
    cleanupSession();
    const p = ensureIdentity();
    const transport = new LocalBotsTransport();
    initVoice(null, null);
    // Graceful 1050ms bot pace so every card toss, bid, and trick sweep is attractive & easy to follow
    const host = new HostTableController(transport, p.identity, makeListener(), {}, null, 1050);
    hostCtrlRef.current = host;
    setIsHost(true);
    setNotice('');
  };

  const createOnlineTable = async (restoredCheckpoint?: MatchCheckpoint | null) => {
    cleanupSession();
    const p = ensureIdentity();
    const code = generateRoomCode();
    setNotice('Connecting to public signaling relays...');
    try {
      const transport = await TrysteroTransport.connect(code, { turn: p.customTurn });
      trysteroRef.current = transport;
      initVoice(transport, null);
      const host = new HostTableController(
        transport,
        p.identity,
        makeListener(),
        {},
        restoredCheckpoint,
        850
      );
      hostCtrlRef.current = host;
      setIsHost(true);
      setNotice(`Online table ready (${transport.getDiagnostics().activeStrategy}). Share code ${code}.`);
    } catch (err) {
      setNotice(
        `Online connection failed: ${err instanceof Error ? err.message : String(err)}. Try another network or Offline Hotspot mode.`
      );
    }
  };

  const joinOnlineTable = async (codeOverride?: string) => {
    const code = (codeOverride ?? roomInput).trim();
    if (!code) {
      setNotice('Enter a room code first.');
      return;
    }
    cleanupSession();
    const p = ensureIdentity();
    setNotice(`Joining ${code}...`);
    try {
      const transport = await TrysteroTransport.connect(code, { turn: p.customTurn });
      trysteroRef.current = transport;
      initVoice(transport, null);
      const guest = new GuestTableController(
        transport,
        p.identity,
        p.sessionToken,
        makeListener()
      );
      guestCtrlRef.current = guest;
      setIsHost(false);
      setNotice(`Connected to signaling (${transport.getDiagnostics().activeStrategy}). Waiting for host...`);
    } catch (err) {
      setNotice(
        `Could not join room: ${err instanceof Error ? err.message : String(err)}. Check network or configure custom TURN in Profile.`
      );
    }
  };

  const startOfflineQrHost = () => {
    cleanupSession();
    const p = ensureIdentity();
    const transport = new OfflineQrTransport();
    offlineQrRef.current = transport;
    initVoice(null, transport);
    const host = new HostTableController(transport, p.identity, makeListener(), {}, null, 850);
    hostCtrlRef.current = host;
    setIsHost(true);
    setModal('none');
    setNotice('Offline Host ready. Generate an Offer QR or T29-... text code for each guest.');
  };

  const handleJoinOfflineQrOffer = async () => {
    if (!offlineOfferInput.trim()) return;
    cleanupSession();
    const p = ensureIdentity();
    try {
      setOfflineStatus('Creating local answer...');
      const transport = new OfflineQrTransport();
      offlineQrRef.current = transport;
      initVoice(null, transport);
      const guest = new GuestTableController(
        transport,
        p.identity,
        p.sessionToken,
        makeListener()
      );
      guestCtrlRef.current = guest;
      setIsHost(false);
      const { answerCode } = await transport.acceptOfferFromHost(offlineOfferInput.trim());
      setOfflineAnswerCode(answerCode);
      setOfflineStatus('Send this Answer QR or T29-... code back to the host. You will enter the lobby automatically once accepted.');
      const url = await QRCode.toDataURL(answerCode, { width: 170, margin: 1 }).catch(() => '');
      setOfflineAnswerQr(url);
    } catch (err) {
      setOfflineStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const startAndroidLanHost = async () => {
    cleanupSession();
    const p = ensureIdentity();
    const code = generateRoomCode();
    try {
      const transport = await NativeLanTransport.createHost(code, p.identity.nickname);
      initVoice(null, null);
      const host = new HostTableController(transport, p.identity, makeListener(), {}, null, 850);
      hostCtrlRef.current = host;
      setIsHost(true);
      setModal('none');
      setNotice(`Android LAN table broadcasting on Wi-Fi (${code}).`);
    } catch (err) {
      setOfflineStatus(err instanceof Error ? err.message : String(err));
    }
  };

  const scanAndroidLanRooms = async () => {
    setLanRooms([]);
    setOfflineStatus('Scanning local Wi-Fi/hotspot for Android tables...');
    const stop = await NativeLanTransport.discoverRooms((room) => {
      setLanRooms((prev) =>
        prev.some((r) => r.hostIp === room.hostIp && r.port === room.port) ? prev : [...prev, room]
      );
    });
    setTimeout(stop, 12000);
  };

  const joinAndroidLanRoom = async (room: DiscoveredLanRoom) => {
    cleanupSession();
    const p = ensureIdentity();
    try {
      const transport = await NativeLanTransport.joinHost(room);
      initVoice(null, null);
      const guest = new GuestTableController(transport, p.identity, p.sessionToken, makeListener());
      guestCtrlRef.current = guest;
      setIsHost(false);
      setModal('none');
    } catch (err) {
      setOfflineStatus(err instanceof Error ? err.message : String(err));
    }
  };

  const handleInviteFriend = async (pairSecret: string) => {
    if (!lobby || lobby.roomCode === 'BOT-TABLE') {
      setNotice('Create an Online Table first to invite a friend.');
      return;
    }
    try {
      const ch = await subscribeFriendChannel(pairSecret, () => {});
      ch.sendInvite({
        fromPlayerId: profile.identity.playerId,
        fromNickname: profile.identity.nickname || 'Player',
        roomCode: lobby.roomCode,
        sentAt: Date.now()
      });
      setTimeout(() => ch.leave(), 3000);
      setNotice('Invite sent.');
    } catch {
      setNotice('Could not send invite (check internet connection).');
    }
  };

  useEffect(() => {
    if (lobby && modal === 'offline') {
      setModal('none');
    }
  }, [lobby, modal]);

  const mySeat: Seat = isHost
    ? hostCtrlRef.current?.getHostSeat() ?? 0
    : guestCtrlRef.current?.getAssignedSeat() ?? 0;

  if (lobby && view) {
    return (
      <TableView
        lang={prefs.lang}
        lobby={lobby}
        view={view}
        isHost={isHost}
        theme={activeTheme}
        fourColor={prefs.fourColor}
        soundOn={prefs.soundOn}
        vibrateOn={prefs.vibrateOn}
        turnDeadlineMs={turnDeadlineMs}
        activeEmotes={activeEmotes}
        latestEvents={latestEvents}
        eventSeq={eventSeq}
        voiceState={voiceState}
        hostLost={hostLost}
        onAction={(a: GameAction) => {
          if (isHost) hostCtrlRef.current?.submitHostAction(a);
          else guestCtrlRef.current?.submitAction(a);
        }}
        onEmote={(em) => {
          if (isHost) hostCtrlRef.current?.sendEmote(em);
          else guestCtrlRef.current?.sendEmote(em);
        }}
        onToggleSound={() => setPrefs((p) => ({ ...p, soundOn: !p.soundOn }))}
        onToggleVibrate={() => setPrefs((p) => ({ ...p, vibrateOn: !p.vibrateOn }))}
        onToggleMic={() => void voiceRef.current?.toggleMic()}
        onToggleMasterMute={() => voiceRef.current?.toggleMasterMute()}
        onTogglePeerMute={(peerId) => voiceRef.current?.togglePeerMute(peerId)}
        onTakeOverHost={() => void createOnlineTable(hostLostCheckpoint)}
        onRematch={() => hostCtrlRef.current?.rematch()}
        onLeave={cleanupSession}
      />
    );
  }

  if (lobby) {
    return (
      <LobbyView
        lang={prefs.lang}
        lobby={lobby}
        isHost={isHost}
        mySeat={mySeat}
        offlineQrTransport={offlineQrRef.current}
        onUpdateRules={(partial: Partial<GameRules>) => hostCtrlRef.current?.updateRules(partial)}
        onToggleLock={() => hostCtrlRef.current?.setLocked(!lobby.locked)}
        onPickSeat={(seat) => {
          if (isHost) hostCtrlRef.current?.moveHostToSeat(seat);
          else guestCtrlRef.current?.pickSeat(seat);
        }}
        onKickSeat={(seat) => hostCtrlRef.current?.kickSeat(seat)}
        onStartMatch={() => hostCtrlRef.current?.startMatch()}
        onLeave={cleanupSession}
      />
    );
  }

  return (
    <div class="home-shell">
      <header class="home-header">
        <div>
          <h1 class="brand-title">{t.appTitle}</h1>
          <p class="brand-subtitle">{t.subtitle}</p>
        </div>
        <button
          type="button"
          class="btn btn-sm btn-ghost"
          onClick={() => setPrefs((p) => ({ ...p, lang: p.lang === 'en' ? 'bn' : 'en' }))}
        >
          {t.language}
        </button>
      </header>

      {incomingInvite && (
        <div class="notice-bar row" style={{ justifyContent: 'space-between' }}>
          <span>
            <strong>{incomingInvite.fromNickname}</strong> invited you to <strong>{incomingInvite.roomCode}</strong>
          </span>
          <div class="row">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              onClick={() => {
                const code = incomingInvite.roomCode;
                setIncomingInvite(null);
                void joinOnlineTable(code);
              }}
            >
              {t.join}
            </button>
            <button type="button" class="btn btn-sm btn-ghost" onClick={() => setIncomingInvite(null)}>
              <IconClose size={14} />
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div class="notice-bar">
          <IconInfo size={15} />
          <span>{notice}</span>
        </div>
      )}

      {/* Identity */}
      <section class="panel col">
        <label class="col" style={{ gap: '0.35rem' }}>
          <span class="field-label">{t.nickname}</span>
          <div class="row">
            <span class="avatar-chip" aria-hidden="true">
              <PortraitAvatar avatarKey={profile.identity.avatar} seedIndex={0} size={44} />
            </span>
            <input
              class="input"
              style={{ flex: 1 }}
              maxLength={24}
              placeholder={t.nicknamePlaceholder}
              value={profile.identity.nickname}
              onInput={(e) =>
                setProfile((prev) => ({
                  ...prev,
                  identity: { ...prev.identity, nickname: (e.target as HTMLInputElement).value }
                }))
              }
            />
          </div>
        </label>
      </section>

      {/* Play Modes */}
      <section class="panel col">
        <button type="button" class="btn btn-primary btn-lg" onClick={startPracticeBots}>
          <IconBot size={18} /> {t.practiceBots}
        </button>
        <button type="button" class="btn btn-lg" onClick={() => void createOnlineTable()}>
          <IconGlobe size={18} /> {t.createOnline}
        </button>
        <div class="row">
          <input
            class="input"
            style={{ flex: 1 }}
            placeholder={t.roomCodePlaceholder}
            value={roomInput}
            onInput={(e) => setRoomInput((e.target as HTMLInputElement).value)}
          />
          <button type="button" class="btn" onClick={() => void joinOnlineTable()}>
            {t.join}
          </button>
        </div>
        <button type="button" class="btn btn-lg" onClick={() => setModal('offline')}>
          <IconWifi size={18} /> {t.offlineMode}
        </button>
      </section>

      {/* Secondary Utility Row */}
      <nav class="utility-row">
        <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('tutorial')}>
          <IconBook size={15} /> {t.tutorial}
        </button>
        <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('themes')}>
          <IconPalette size={15} /> {t.themes}
        </button>
        <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('profile')}>
          <IconUsers size={15} /> {t.friendsProfile}
        </button>
      </nav>

      <p class="privacy-footnote">{t.p2pNotice}</p>

      {/* Modals */}
      {modal === 'tutorial' && <TutorialModal lang={prefs.lang} onClose={() => setModal('none')} />}

      {modal === 'themes' && (
        <ThemesModal
          lang={prefs.lang}
          themes={allThemes}
          activeThemeId={activeTheme.id}
          fourColor={prefs.fourColor}
          onSelectTheme={(id) => setPrefs((p) => ({ ...p, themeId: id }))}
          onToggleFourColor={() => setPrefs((p) => ({ ...p, fourColor: !p.fourColor }))}
          onImportTheme={(theme) => {
            const next = [...customThemes.filter((x) => x.id !== theme.id), theme];
            setCustomThemes(next);
            try {
              localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
            setPrefs((p) => ({ ...p, themeId: theme.id }));
          }}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'profile' && (
        <ProfileModal
          lang={prefs.lang}
          profile={profile}
          onUpdateProfile={setProfile}
          onInviteFriend={lobby ? handleInviteFriend : undefined}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'offline' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">{t.offlineMode}</h3>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('none')}>
                <IconClose size={16} />
              </button>
            </div>
            <div class="muted">{t.offlineTip}</div>

            {isNativeLanAvailable() && (
              <div class="col">
                <button type="button" class="btn btn-primary" onClick={() => void startAndroidLanHost()}>
                  <IconWifi size={16} /> {t.offlineHostAndroid}
                </button>
                <button type="button" class="btn" onClick={() => void scanAndroidLanRooms()}>
                  {t.offlineScanAndroid}
                </button>
                {lanRooms.map((r) => (
                  <button
                    key={`${r.hostIp}:${r.port}`}
                    type="button"
                    class="btn btn-sm"
                    onClick={() => void joinAndroidLanRoom(r)}
                  >
                    Join {r.hostName} ({r.roomCode})
                  </button>
                ))}
              </div>
            )}

            <button type="button" class="btn btn-primary" onClick={startOfflineQrHost}>
              {t.offlineHostQr}
            </button>

            <div class="col">
              <strong>{t.offlineJoinQr}</strong>
              <textarea
                class="input"
                rows={3}
                placeholder="Paste host's T29-... Offer code here"
                value={offlineOfferInput}
                onInput={(e) => setOfflineOfferInput((e.target as HTMLTextAreaElement).value)}
              />
              <button type="button" class="btn btn-sm" onClick={() => void handleJoinOfflineQrOffer()}>
                Generate Answer Code
              </button>
              {offlineAnswerCode && (
                <div class="col">
                  {offlineAnswerQr && (
                    <div class="qr-box">
                      <img src={offlineAnswerQr} alt="Offline Answer QR" width={160} height={160} />
                    </div>
                  )}
                  <div class="row">
                    <input class="input" value={offlineAnswerCode} readOnly style={{ flex: 1 }} />
                    <button
                      type="button"
                      class="btn btn-sm"
                      onClick={() => void navigator.clipboard?.writeText(offlineAnswerCode)}
                    >
                      Copy
                    </button>
                  </div>
                </div>
              )}
              {offlineStatus && <div class="notice-bar">{offlineStatus}</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
