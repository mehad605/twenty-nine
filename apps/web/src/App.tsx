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
  parseFriendCode,
  saveProfile,
  subscribeFriendChannel,
  type DiscoveredLanRoom,
  type FriendChannelHandle,
  type FriendInvitePayload,
  type StoredProfile,
  type TableControllerListener,
  type VoiceState
} from '@twenty9/net';
import { playBidTap, playCardToss, playTrickWin, playTrumpReveal, triggerHaptic } from './audioFx.js';
import { processAvatarFile } from './avatarUpload.js';
import { STRINGS, type Lang } from './i18n.js';
import { LobbyView } from './components/LobbyView.js';
import { FriendsModal, ProfileModal, SettingsModal, ThemesModal, TutorialModal } from './components/Modals.js';
import { QrScannerModal, extractRoomCodeFromQr } from './components/QrScannerModal.js';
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
  const [creatingTableMsg, setCreatingTableMsg] = useState<string>('');
  const [modal, setModal] = useState<'none' | 'tutorial' | 'themes' | 'profile' | 'friends' | 'settings' | 'host' | 'join'>('none');
  const [showHomeAvatarMenu, setShowHomeAvatarMenu] = useState<boolean>(false);
  const [qrScanTarget, setQrScanTarget] = useState<'none' | 'room' | 'offline-offer'>('none');
  const [onlineFriends, setOnlineFriends] = useState<Record<string, boolean>>({});
  const friendChannelsRef = useRef<Map<string, FriendChannelHandle>>(new Map());
  const homeAvatarFileRef = useRef<HTMLInputElement | null>(null);
  const homeAvatarCamRef = useRef<HTMLInputElement | null>(null);
  const lastBackPressRef = useRef<number>(0);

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
    lowBandwidthMode: true,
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

  // Handle #addfriend=XXXX-XXXX share links automatically
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash.startsWith('#addfriend=')) {
      const code = decodeURIComponent(window.location.hash.slice('#addfriend='.length));
      const parsed = parseFriendCode(code);
      if (parsed) {
        setProfile((prev) => {
          if (prev.friends.some((f) => f.playerId === parsed.playerId)) return prev;
          return { ...prev, friends: [...prev.friends, parsed] };
        });
        setNotice(`Added ${parsed.nickname} to your friends!`);
      }
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    if (profile.friends.length === 0 || typeof navigator === 'undefined' || !navigator.onLine) {
      setOnlineFriends({});
      return;
    }
    const cleanups: (() => void)[] = [];
    const channels = friendChannelsRef.current;
    channels.clear();
    let cancelled = false;
    for (const f of profile.friends) {
      void subscribeFriendChannel(
        f.pairSecret,
        (inv) => {
          if (!cancelled && inv.fromPlayerId !== profile.identity.playerId) {
            setIncomingInvite(inv);
          }
        },
        (presence) => {
          if (!cancelled) {
            setOnlineFriends((prev) => ({ ...prev, [f.pairSecret]: presence.online }));
          }
        }
      )
        .then((ch) => {
          if (cancelled) {
            ch.leave();
          } else {
            channels.set(f.pairSecret, ch);
            cleanups.push(() => {
              channels.delete(f.pairSecret);
              ch.leave();
            });
          }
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
    setNotice('');
    setCreatingTableMsg('');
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

  const generateFunTableName = (): string => {
    const words = ['ROYAL', 'LUCKY', 'GOLD', 'KING', 'TRUMP', 'CROWN', 'ACE', 'JACK', 'CLUB', 'SPADE'];
    const w = words[Math.floor(Math.random() * words.length)]!;
    const num = Math.floor(10 + Math.random() * 89);
    return `${w}-${num}`;
  };

  const createOnlineTable = async (
    restoredCheckpoint?: MatchCheckpoint | null,
    roomCodeOverride?: string
  ) => {
    cleanupSession();
    const p = ensureIdentity();
    const code = roomCodeOverride || generateFunTableName();
    setCreatingTableMsg(restoredCheckpoint ? `Taking over ${code}...` : `Creating ${code}...`);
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
      setCreatingTableMsg('');
    } catch (err) {
      setCreatingTableMsg('');
      setNotice(
        `Online connection failed: ${err instanceof Error ? err.message : String(err)}. Check your internet connection.`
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
    const matchingLan = lanRooms.find((r) => r.roomCode.toUpperCase() === code.toUpperCase());
    if (matchingLan) {
      await joinAndroidLanRoom(matchingLan);
      return;
    }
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
    setOfflineStatus('');
    const p = ensureIdentity();
    const code = generateFunTableName();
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

  const handleHomeAvatarFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const res = await processAvatarFile(file);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    setProfile((prev) => ({
      ...prev,
      identity: { ...prev.identity, avatar: res.dataUrl }
    }));
    setNotice(file.type === 'image/gif' ? 'Animated GIF profile picture set!' : 'Profile picture updated!');
  };

  const handleInviteFriend = async (pairSecret: string) => {
    let targetRoomCode = lobby && lobby.roomCode !== 'BOT-TABLE' ? lobby.roomCode : null;
    if (!targetRoomCode) {
      await createOnlineTable();
      targetRoomCode = trysteroRef.current?.roomCode ?? null;
    }
    if (!targetRoomCode) {
      setNotice('Could not create an online table to invite your friend.');
      return;
    }
    const payload: FriendInvitePayload = {
      fromPlayerId: profile.identity.playerId,
      fromNickname: profile.identity.nickname || 'Player',
      roomCode: targetRoomCode,
      sentAt: Date.now()
    };
    const existing = friendChannelsRef.current.get(pairSecret);
    if (existing) {
      existing.sendInvite(payload);
      setNotice(`Invite sent for room ${targetRoomCode}!`);
      return;
    }
    try {
      const ch = await subscribeFriendChannel(pairSecret, () => {});
      ch.sendInvite(payload);
      setTimeout(() => ch.leave(), 3000);
      setNotice(`Invite sent for room ${targetRoomCode}!`);
    } catch {
      setNotice('Could not send invite (check internet connection).');
    }
  };

  useEffect(() => {
    if (lobby && (modal === 'host' || modal === 'join')) {
      setModal('none');
    }
  }, [lobby, modal]);

  // Android hardware back button handler (called by MainActivity.java)
  useEffect(() => {
    const win = window as unknown as { __twenty9HandleBack?: () => boolean };
    win.__twenty9HandleBack = () => {
      if (qrScanTarget !== 'none') {
        setQrScanTarget('none');
        return true;
      }
      if (showHomeAvatarMenu) {
        setShowHomeAvatarMenu(false);
        return true;
      }
      if (modal !== 'none') {
        setModal('none');
        return true;
      }
      if (lobby || view) {
        cleanupSession();
        return true;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        return false; // allow Android to exit app on double-back
      }
      lastBackPressRef.current = now;
      setNotice('Press back again to exit');
      setTimeout(() => {
        setNotice((prev) => (prev === 'Press back again to exit' ? '' : prev));
      }, 2000);
      return true;
    };
    return () => {
      delete win.__twenty9HandleBack;
    };
  }, [qrScanTarget, showHomeAvatarMenu, modal, lobby, view]);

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
        onReadyNextHand={() => {
          if (isHost) hostCtrlRef.current?.markHostReady();
          else guestCtrlRef.current?.sendReadyNextHand();
        }}
        onTakeOverHost={() => void createOnlineTable(hostLostCheckpoint, lobby.roomCode)}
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
        friends={profile.friends}
        onlineFriends={onlineFriends}
        onInviteFriend={(secret) => void handleInviteFriend(secret)}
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
      <header class="top-app-bar">
        <div class="brand-lockup">
          <span class="brand-mark">29</span>
          <span class="brand-wordmark">Twenty-Nine</span>
        </div>
        <div class="top-bar-actions">
          <button
            type="button"
            class="lang-pill"
            title="Settings"
            onClick={() => setModal('settings')}
          >
            ⚙ Settings
          </button>
          <button
            type="button"
            class="top-profile-btn"
            title="My Profile"
            onClick={() => setModal('profile')}
          >
            <PortraitAvatar avatarKey={profile.identity.avatar} seedIndex={0} size={36} />
          </button>
        </div>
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

      <div class="home-grid">
        {/* Identity & Profile Card (tap avatar to reveal Photo/GIF/Capture options) */}
        <section class="panel col profile-hero-card">
          <div class="row" style={{ gap: '0.75rem', alignItems: 'center' }}>
            <button
              type="button"
              class="avatar-chip avatar-btn"
              title="Tap to change photo or GIF"
              onClick={() => setShowHomeAvatarMenu((v) => !v)}
            >
              <PortraitAvatar avatarKey={profile.identity.avatar} seedIndex={0} size={56} />
            </button>
            <div class="col" style={{ flex: 1, gap: '0.35rem' }}>
              <span class="field-label">{t.nickname}</span>
              <input
                class="input"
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
          </div>
          <input
            ref={homeAvatarFileRef}
            type="file"
            accept="image/*,image/gif"
            hidden
            onChange={(e) => {
              setShowHomeAvatarMenu(false);
              void handleHomeAvatarFile(e);
            }}
          />
          <input
            ref={homeAvatarCamRef}
            type="file"
            accept="image/*"
            capture="user"
            hidden
            onChange={(e) => {
              setShowHomeAvatarMenu(false);
              void handleHomeAvatarFile(e);
            }}
          />
          {showHomeAvatarMenu && (
            <div class="avatar-popover-sheet row" style={{ justifyContent: 'space-between' }}>
              <button type="button" class="btn btn-sm btn-primary" onClick={() => homeAvatarFileRef.current?.click()}>
                Photo / GIF
              </button>
              <button type="button" class="btn btn-sm" onClick={() => homeAvatarCamRef.current?.click()}>
                Capture
              </button>
              <button
                type="button"
                class="btn btn-sm btn-ghost"
                onClick={() => {
                  setShowHomeAvatarMenu(false);
                  setModal('profile');
                }}
              >
                All Options
              </button>
            </div>
          )}
        </section>

        {/* Play Modes: Clean 3-action layout (Solo / Host / Join) */}
        <section class="panel col" style={{ gap: '0.7rem' }}>
          <button type="button" class="btn btn-primary btn-lg" onClick={startPracticeBots}>
            <IconBot size={18} /> {t.practiceBots}
          </button>
          <div class="play-split-grid">
            <button
              type="button"
              class="play-tile"
              onClick={() => {
                setOfflineStatus('');
                setModal('host');
              }}
            >
              <span class="play-tile-icon"><IconGlobe size={20} /></span>
              <strong class="play-tile-title">Host Table</strong>
              <span class="play-tile-sub">Online or Local Wi-Fi</span>
            </button>
            <button
              type="button"
              class="play-tile"
              onClick={() => {
                setOfflineStatus('');
                setModal('join');
              }}
            >
              <span class="play-tile-icon"><IconWifi size={20} /></span>
              <strong class="play-tile-title">Join Table</strong>
              <span class="play-tile-sub">Code, QR, or Nearby</span>
            </button>
          </div>
        </section>
      </div>

      {/* Secondary Utility Row */}
      <nav class="utility-row">
        <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('tutorial')}>
          <IconBook size={15} /> {t.tutorial}
        </button>
        <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('themes')}>
          <IconPalette size={15} /> {t.themes}
        </button>
        <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('friends')}>
          <IconUsers size={15} /> Friends
          {Object.values(onlineFriends).filter(Boolean).length > 0 && (
            <span class="hud-pill accent" style={{ padding: '0.1rem 0.45rem', fontSize: '0.7rem' }}>
              {Object.values(onlineFriends).filter(Boolean).length}
            </span>
          )}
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
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'friends' && (
        <FriendsModal
          profile={profile}
          onlineFriends={onlineFriends}
          onUpdateProfile={setProfile}
          onInviteFriend={(secret) => void handleInviteFriend(secret)}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'settings' && (
        <SettingsModal
          lang={prefs.lang}
          profile={profile}
          onToggleLang={() => setPrefs((p) => ({ ...p, lang: p.lang === 'en' ? 'bn' : 'en' }))}
          onUpdateProfile={setProfile}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'host' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">Host a Table</h3>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('none')}>
                <IconClose size={16} />
              </button>
            </div>

            <div class="col" style={{ gap: '0.7rem' }}>
              <button
                type="button"
                class="mode-option-card primary"
                onClick={() => {
                  setModal('none');
                  void createOnlineTable();
                }}
              >
                <div class="mode-option-head">
                  <IconGlobe size={19} />
                  <strong>Online Table (Anywhere)</strong>
                </div>
                <span class="mode-option-desc">
                  Anyone in the world can join using your room code, link, QR, or friend invite.
                </span>
              </button>

              {isNativeLanAvailable() ? (
                <button
                  type="button"
                  class="mode-option-card"
                  onClick={() => void startAndroidLanHost()}
                >
                  <div class="mode-option-head">
                    <IconWifi size={19} />
                    <strong>Local Wi-Fi Table (Same Room)</strong>
                  </div>
                  <span class="mode-option-desc">
                    No internet needed—friends on the same Wi-Fi or hotspot can find and join in 1 tap.
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  class="mode-option-card"
                  onClick={startOfflineQrHost}
                >
                  <div class="mode-option-head">
                    <IconWifi size={19} />
                    <strong>Local Wi-Fi Table (Same Room)</strong>
                  </div>
                  <span class="mode-option-desc">
                    No internet needed—friends on the same Wi-Fi scan your QR code to join.
                  </span>
                </button>
              )}
            </div>

            {offlineStatus && <div class="notice-bar">{offlineStatus}</div>}
          </div>
        </div>
      )}

      {modal === 'join' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">Join a Table</h3>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('none')}>
                <IconClose size={16} />
              </button>
            </div>

            <div class="col" style={{ gap: '0.75rem' }}>
              {/* Online: Room Code or QR */}
              <div class="offline-card col">
                <div class="mode-option-head">
                  <IconGlobe size={17} />
                  <strong>Online Table (Code or QR)</strong>
                </div>
                <div class="row">
                  <input
                    class="input"
                    style={{ flex: 1 }}
                    placeholder={t.roomCodePlaceholder}
                    value={roomInput}
                    onInput={(e) => setRoomInput((e.target as HTMLInputElement).value)}
                  />
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    onClick={() => {
                      setModal('none');
                      void joinOnlineTable();
                    }}
                  >
                    {t.join}
                  </button>
                </div>
                <button
                  type="button"
                  class="btn btn-sm"
                  onClick={() => {
                    setModal('none');
                    setQrScanTarget('room');
                  }}
                >
                  Scan Room QR (Camera or Picture)
                </button>
              </div>

              {/* Local Wi-Fi: Auto-scan nearby on Android, QR on Web */}
              {isNativeLanAvailable() ? (
                <div class="offline-card col">
                  <div class="mode-option-head">
                    <IconWifi size={17} />
                    <strong>Local Wi-Fi (Same Room)</strong>
                  </div>
                  <span class="muted">Connect to the host's Wi-Fi or hotspot, then scan to join in 1 tap.</span>
                  <button type="button" class="btn btn-primary btn-sm" onClick={() => void scanAndroidLanRooms()}>
                    Scan Nearby Tables
                  </button>
                  {lanRooms.length > 0 && (
                    <div class="col" style={{ gap: '0.4rem' }}>
                      {lanRooms.map((r) => (
                        <button
                          key={`${r.hostIp}:${r.port}`}
                          type="button"
                          class="btn btn-sm"
                          style={{ justifyContent: 'space-between' }}
                          onClick={() => void joinAndroidLanRoom(r)}
                        >
                          <span>{r.hostName}</span>
                          <span class="hud-pill accent">Join {r.roomCode}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div class="offline-card col">
                  <div class="mode-option-head">
                    <IconWifi size={17} />
                    <strong>Local Wi-Fi (Same Room)</strong>
                  </div>
                  <span class="muted">
                    Browsers can't auto-scan Wi-Fi—scan the host's QR or enter their T29-... code below.
                  </span>
                  <button type="button" class="btn btn-primary btn-sm" onClick={() => setQrScanTarget('offline-offer')}>
                    Scan Host QR
                  </button>
                  <div class="row">
                    <input
                      class="input"
                      style={{ flex: 1 }}
                      placeholder="Enter host's T29-... code"
                      value={offlineOfferInput}
                      onInput={(e) => setOfflineOfferInput((e.target as HTMLInputElement).value)}
                    />
                    <button type="button" class="btn btn-sm" onClick={() => void handleJoinOfflineQrOffer()}>
                      Connect
                    </button>
                  </div>
                  {offlineAnswerCode && (
                    <div class="col" style={{ marginTop: '0.35rem' }}>
                      <span class="field-label">Show this Reply QR or code to the Host:</span>
                      {offlineAnswerQr && (
                        <div class="qr-box">
                          <img src={offlineAnswerQr} alt="Reply QR" width={156} height={156} />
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
                </div>
              )}
            </div>

            {offlineStatus && <div class="notice-bar">{offlineStatus}</div>}
          </div>
        </div>
      )}

      {creatingTableMsg && (
        <div class="modal-backdrop" style={{ zIndex: 80 }}>
          <div class="loading-pill-card">
            <span class="loading-spinner" aria-hidden="true" />
            <strong>{creatingTableMsg}</strong>
          </div>
        </div>
      )}

      {qrScanTarget !== 'none' && (
        <QrScannerModal
          title={qrScanTarget === 'room' ? 'Scan Room Invite QR' : 'Scan Offline Offer QR'}
          onScan={(decoded) => {
            const target = qrScanTarget;
            setQrScanTarget('none');
            if (target === 'room') {
              const code = extractRoomCodeFromQr(decoded);
              setRoomInput(code);
              void joinOnlineTable(code);
            } else {
              setOfflineOfferInput(decoded);
            }
          }}
          onClose={() => setQrScanTarget('none')}
        />
      )}
    </div>
  );
}
