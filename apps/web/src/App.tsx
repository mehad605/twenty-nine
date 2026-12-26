import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import type { GameAction, GameEvent, GameRules, PlayerView, Seat } from '@twenty9/engine';
import type {
  LobbySnapshot,
  MatchCheckpoint,
  PendingSeatJoinRequest,
  PresetEmoteId,
  WireMessage
} from '@twenty9/protocol';
import {
  BUILTIN_THEMES,
  DEFAULT_THEME,
  applyThemeCssVars,
  type CardStyleId,
  type ThemeManifest
} from '@twenty9/themes';
import {
  CloudSyncManager,
  GuestTableController,
  HostTableController,
  LocalBotsTransport,
  NativeLanTransport,
  OfflineQrTransport,
  TrysteroTransport,
  VoiceManager,
  createFriendCode,
  generateRoomCode,
  isNativeLanAvailable,
  loadProfile,
  parseFriendCode,
  saveProfile,
  subscribeFriendChannel,
  type CloudActiveSession,
  type CloudRoomInvite,
  type CloudUser,
  type DiscoveredLanRoom,
  type FriendChannelHandle,
  type FriendHelloPayload,
  type FriendInvitePayload,
  type PresenceStatus,
  type SavedFriend,
  type StoredProfile,
  type TableControllerListener,
  type VoiceState
} from '@twenty9/net';
import { playBidTap, playCardToss, playTrickWin, playTrumpReveal, preloadCardSfx, triggerHaptic } from './audioFx.js';
import { processAvatarFile } from './avatarUpload.js';
import { STRINGS, type Lang } from './i18n.js';
import { LobbyView } from './components/LobbyView.js';
import {
  FriendsModal,
  ProfileModal,
  SettingsModal,
  ThemesModal,
  TutorialModal,
  type FriendStatusView
} from './components/Modals.js';
import { QrScannerModal, extractRoomCodeFromQr } from './components/QrScannerModal.js';
import { TableView } from './components/TableView.js';
import { HeroCardFan } from './components/CardView.js';
import { PortraitAvatar } from './components/Avatars.js';
import {
  IconBook,
  IconBot,
  IconClose,
  IconGlobe,
  IconInfo,
  IconPalette,
  IconQr,
  IconUsers,
  IconWifi
} from './components/Icons.js';

const CUSTOM_THEMES_KEY = 'twenty9.customThemes.v1';
const PREFS_KEY = 'twenty9.prefs.v1';

interface UserPrefs {
  lang: Lang;
  themeId: string;
  cardStyle: CardStyleId | null;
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
        themeId: typeof p.themeId === 'string' ? p.themeId : DEFAULT_THEME.id,
        cardStyle: typeof p.cardStyle === 'string' ? (p.cardStyle as CardStyleId) : null,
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
    themeId: DEFAULT_THEME.id,
    cardStyle: null,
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
  const [modal, setModal] = useState<'none' | 'tutorial' | 'themes' | 'profile' | 'friends' | 'settings' | 'lan' | 'join'>('none');
  const [showHomeAvatarMenu, setShowHomeAvatarMenu] = useState<boolean>(false);
  const [qrScanTarget, setQrScanTarget] = useState<'none' | 'room' | 'offline-offer'>('none');
  const [p2pPresence, setP2pPresence] = useState<Record<string, FriendStatusView>>({});
  const [cloudPresence, setCloudPresence] = useState<Record<string, FriendStatusView>>({});
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const [cloudFriendCode, setCloudFriendCode] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'failed'>('idle');
  const [homeQrUrl, setHomeQrUrl] = useState<string>('');
  const friendChannelsRef = useRef<Map<string, FriendChannelHandle>>(new Map());
  const cloudRef = useRef<CloudSyncManager | null>(null);
  const applyingRemoteSyncRef = useRef<boolean>(false);
  const profileSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const homeAvatarFileRef = useRef<HTMLInputElement | null>(null);
  const homeAvatarCamRef = useRef<HTMLInputElement | null>(null);
  const lastBackPressRef = useRef<number>(0);

  // Active session state
  const [lobby, setLobby] = useState<LobbySnapshot | null>(null);
  const lobbyRef = useRef(lobby);
  lobbyRef.current = lobby;
  const [view, setView] = useState<PlayerView | null>(null);
  const [latestEvents, setLatestEvents] = useState<readonly GameEvent[]>([]);
  const [eventSeq, setEventSeq] = useState<number>(0);
  const [turnDeadlineMs, setTurnDeadlineMs] = useState<number | null>(null);
  const [isHost, setIsHost] = useState<boolean>(false);
  const [activeEmotes, setActiveEmotes] = useState<Partial<Record<Seat, PresetEmoteId>>>({});
  const [hostLostCheckpoint, setHostLostCheckpoint] = useState<MatchCheckpoint | null>(null);
  const [hostLost, setHostLost] = useState<boolean>(false);
  const [midGamePrompt, setMidGamePrompt] = useState<Extract<WireMessage, { type: 'MID_GAME_JOIN_PROMPT' }> | null>(null);
  const [midGameSelectedSeat, setMidGameSelectedSeat] = useState<Seat | null>(null);
  const [midGameRequesting, setMidGameRequesting] = useState<boolean>(false);
  const [seatJoinRequest, setSeatJoinRequest] = useState<PendingSeatJoinRequest | null>(null);
  const [incomingInvite, setIncomingInvite] = useState<{
    id?: string;
    fromPlayerId: string;
    fromNickname: string;
    fromAvatar?: string;
    roomCode: string;
    roomName?: string;
    source: 'cloud' | 'p2p';
  } | null>(null);

  const friendPresence = useMemo<Record<string, FriendStatusView>>(
    () => ({ ...p2pPresence, ...cloudPresence }),
    [p2pPresence, cloudPresence]
  );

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
    () => allThemes.find((t) => t.id === prefs.themeId) ?? DEFAULT_THEME,
    [allThemes, prefs.themeId]
  );
  const activeCardStyle: CardStyleId =
    prefs.cardStyle ?? activeTheme.cardStyle ?? activeTheme.styleVariant ?? 'arcade-pop';
  const themeRef = useRef(activeTheme);
  themeRef.current = activeTheme;

  const t = STRINGS[prefs.lang];

  useEffect(() => {
    applyThemeCssVars(activeTheme, prefs.cardStyle);
  }, [activeTheme, prefs.cardStyle]);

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

  // Cloud Sync (Supabase Auth + Realtime Profiles, Friends, Presence, Invites & Cross-Device Game State)
  const applyRemoteSessionRef = useRef<(session: CloudActiveSession | null) => void>(() => {});
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    const supaUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SUPABASE_URL;
    const supaKey = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SUPABASE_ANON_KEY;
    const mgr = new CloudSyncManager(supaUrl, supaKey, {
      onAuthChange: (user) => {
        setCloudUser(user);
        if (!user) {
          setCloudFriendCode(null);
          setCloudPresence({});
          setSyncStatus('idle');
        } else {
          setSyncStatus('synced');
        }
      },
      onProfileSynced: (row) => {
        applyingRemoteSyncRef.current = true;
        setCloudFriendCode(row.friend_code);
        setProfile((prev) => ({
          ...prev,
          identity: {
            playerId: row.id,
            nickname: row.nickname || prev.identity.nickname,
            avatar: row.avatar || prev.identity.avatar
          }
        }));
        if (row.active_theme_id) {
          setPrefs((prev) => (prev.themeId === row.active_theme_id ? prev : { ...prev, themeId: row.active_theme_id }));
        }
        if (Array.isArray(row.custom_themes) && row.custom_themes.length > 0) {
          const themes = row.custom_themes as ThemeManifest[];
          setCustomThemes(themes);
          try {
            localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(themes));
          } catch {
            // ignore
          }
        }
        setTimeout(() => {
          applyingRemoteSyncRef.current = false;
        }, 300);
      },
      onFriendsSynced: (cloudFriends) => {
        setProfile((prev) => ({ ...prev, friends: cloudFriends }));
      },
      onPresenceChange: (presenceMap) => {
        const next: Record<string, FriendStatusView> = {};
        for (const [k, info] of Object.entries(presenceMap)) {
          next[k] = { online: true, status: info.status, roomCode: info.roomCode };
        }
        setCloudPresence(next);
      },
      onInviteReceived: (inv: CloudRoomInvite) => {
        setIncomingInvite({
          id: inv.id,
          fromPlayerId: inv.fromUserId,
          fromNickname: inv.fromNickname,
          fromAvatar: inv.fromAvatar,
          roomCode: inv.roomCode,
          roomName: inv.roomName,
          source: 'cloud'
        });
      },
      onRemoteSessionChange: (session) => {
        applyRemoteSessionRef.current(session);
      }
    });
    cloudRef.current = mgr;
    const win = window as unknown as { __twenty9HandleOAuthCallback?: (url: string) => void };
    win.__twenty9HandleOAuthCallback = (url: string) => {
      void mgr.handleOAuthCallbackUrl(url);
    };
    void mgr.init({
      nickname: profileRef.current.identity.nickname,
      avatar: profileRef.current.identity.avatar,
      activeThemeId: prefsRef.current.themeId
    });
    return () => {
      delete win.__twenty9HandleOAuthCallback;
      mgr.destroy();
      cloudRef.current = null;
    };
  }, []);

  // Debounced cloud sync whenever nickname, avatar, or theme changes while signed in
  useEffect(() => {
    if (!cloudUser || applyingRemoteSyncRef.current) return;
    setSyncStatus('syncing');
    if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    profileSyncTimerRef.current = setTimeout(() => {
      void (cloudRef.current
        ?.syncProfile({
          nickname: profile.identity.nickname,
          avatar: profile.identity.avatar,
          activeThemeId: prefs.themeId,
          customThemes
        })
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('failed')));
    }, 600);
    return () => {
      if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    };
  }, [cloudUser, profile.identity.nickname, profile.identity.avatar, prefs.themeId, customThemes]);

  // Track live Online / In Lobby / In Game presence across Cloud + P2P
  const currentPresenceStatus: PresenceStatus = view ? 'in_game' : lobby ? 'in_lobby' : 'online';
  const currentRoomCode = lobby && lobby.roomCode !== 'BOT-TABLE' ? lobby.roomCode : undefined;

  useEffect(() => {
    void cloudRef.current?.trackPresence(currentPresenceStatus, currentRoomCode);
    const hello: FriendHelloPayload = {
      playerId: profile.identity.playerId,
      nickname: profile.identity.nickname || 'Player',
      avatar: profile.identity.avatar,
      status: currentPresenceStatus,
      roomCode: currentRoomCode,
      updatedAt: Date.now()
    };
    for (const ch of friendChannelsRef.current.values()) {
      ch.announceProfile(hello);
    }
  }, [currentPresenceStatus, currentRoomCode, profile.identity.playerId, profile.identity.nickname, profile.identity.avatar]);

  // Sync active game state to Supabase whenever lobby or view changes (Phone <-> Web handoff)
  useEffect(() => {
    if (!cloudUser || !lobby || applyingRemoteSyncRef.current) return;
    if (sessionSyncTimerRef.current) clearTimeout(sessionSyncTimerRef.current);
    sessionSyncTimerRef.current = setTimeout(() => {
      if (lobby.roomCode === 'BOT-TABLE' && hostCtrlRef.current) {
        void cloudRef.current?.saveActiveSession({
          mode: 'bot',
          roomCode: 'BOT-TABLE',
          roomName: 'Practice vs Bots',
          seat: hostCtrlRef.current.getHostSeat(),
          role: 'host',
          matchSnapshot: hostCtrlRef.current.exportSnapshot()
        });
      } else if (lobby.roomCode !== 'OFFLINE-LAN') {
        const seatNow = isHost
          ? hostCtrlRef.current?.getHostSeat() ?? 0
          : guestCtrlRef.current?.getAssignedSeat() ?? 0;
        void cloudRef.current?.saveActiveSession({
          mode: 'online',
          roomCode: lobby.roomCode,
          roomName: lobby.roomCode,
          seat: seatNow,
          role: isHost ? 'host' : 'guest',
          matchSnapshot: null
        });
      }
    }, 450);
    return () => {
      if (sessionSyncTimerRef.current) clearTimeout(sessionSyncTimerRef.current);
    };
  }, [cloudUser, lobby, view, eventSeq, isHost]);

  // Handle #addfriend=XXXX-XXXX share links automatically
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash.startsWith('#addfriend=')) {
      const code = decodeURIComponent(window.location.hash.slice('#addfriend='.length));
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      const parsed = parseFriendCode(code);
      if (parsed) {
        setProfile((prev) => {
          if (prev.friends.some((f) => f.playerId === parsed.playerId || f.pairSecret === parsed.pairSecret)) return prev;
          return { ...prev, friends: [...prev.friends, parsed] };
        });
        setNotice(`Added ${parsed.nickname} to your friends!`);
      }
    }
  }, []);

  // P2P Serverless Presence & Profile Sync (works even for Guest players without an account!)
  const myOwnPairSecret = useMemo(() => {
    const code = (cloudFriendCode || createFriendCode(profile)).replace(/[^A-Z0-9]/g, '');
    return `t29-friend-${code}`;
  }, [cloudFriendCode, profile.sessionToken, profile.identity.playerId]);

  const friendSecretsKey = useMemo(
    () => [myOwnPairSecret, ...profile.friends.map((f) => f.pairSecret)].join('|'),
    [myOwnPairSecret, profile.friends]
  );

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.onLine) {
      setP2pPresence({});
      return;
    }
    const secrets = Array.from(new Set([myOwnPairSecret, ...profile.friends.map((f) => f.pairSecret)]));
    const cleanups: (() => void)[] = [];
    const channels = friendChannelsRef.current;
    channels.clear();
    let cancelled = false;
    const initialHello: FriendHelloPayload = {
      playerId: profileRef.current.identity.playerId,
      nickname: profileRef.current.identity.nickname || 'Player',
      avatar: profileRef.current.identity.avatar,
      status: currentPresenceStatus,
      roomCode: currentRoomCode,
      updatedAt: Date.now()
    };

    for (const secret of secrets) {
      void subscribeFriendChannel(
        secret,
        (inv) => {
          if (!cancelled && inv.fromPlayerId !== profileRef.current.identity.playerId) {
            setIncomingInvite({
              fromPlayerId: inv.fromPlayerId,
              fromNickname: inv.fromNickname,
              fromAvatar: inv.fromAvatar,
              roomCode: inv.roomCode,
              roomName: inv.roomName,
              source: 'p2p'
            });
          }
        },
        (presence) => {
          if (cancelled) return;
          if (secret !== myOwnPairSecret) {
            setP2pPresence((prev) => ({
              ...prev,
              [secret]: { online: presence.online, status: presence.status ?? 'online', roomCode: presence.roomCode }
            }));
          }
          // Auto-reflect friend's live nickname & avatar changes in P2P guest mode!
          if (presence.profile && secret !== myOwnPairSecret) {
            const live = presence.profile;
            setProfile((prev) => {
              let changed = false;
              const updated = prev.friends.map((f) => {
                if (f.pairSecret === secret && (f.nickname !== live.nickname || f.avatar !== live.avatar)) {
                  changed = true;
                  return { ...f, nickname: live.nickname, avatar: live.avatar };
                }
                return f;
              });
              return changed ? { ...prev, friends: updated } : prev;
            });
          }
        },
        initialHello
      )
        .then((ch) => {
          if (cancelled) {
            ch.leave();
          } else {
            channels.set(secret, ch);
            cleanups.push(() => {
              channels.delete(secret);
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
  }, [friendSecretsKey]);

  const cleanupSession = (clearCloud = false) => {
    if (clearCloud && cloudUser) {
      void cloudRef.current?.clearActiveSession();
    }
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
    setMidGamePrompt(null);
    setMidGameSelectedSeat(null);
    setMidGameRequesting(false);
    setSeatJoinRequest(null);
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
      setMidGamePrompt(null);
      setMidGameRequesting(false);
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
      }, 3400);
    },
    onNotice: (msg) => setNotice(msg),
    onHostLost: (cp) => {
      setHostLost(true);
      setHostLostCheckpoint(cp);
    },
    onBecomeHost: (cp) => {
      const code = trysteroRef.current?.roomCode ?? lobbyRef.current?.roomCode;
      if (code && code !== 'BOT-TABLE' && code !== 'OFFLINE-LAN') {
        void createOnlineTable(cp, code);
      } else {
        setHostLost(true);
        setHostLostCheckpoint(cp);
      }
    },
    onMidGameJoinPrompt: (prompt) => {
      setMidGamePrompt(prompt);
      setMidGameRequesting(false);
      setMidGameSelectedSeat(
        prompt.canAutoRejoinSeat ?? (prompt.availableSeats[0]?.seat ?? null)
      );
    },
    onSeatJoinRequest: (req) => {
      setSeatJoinRequest(req);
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
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const w = words[Math.floor(Math.random() * words.length)]!;
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
    return `${w}-${suffix}`;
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
    setCreatingTableMsg(`Connecting to ${room.roomCode}...`);
    try {
      const transport = await NativeLanTransport.joinHost(room);
      initVoice(null, null);
      const guest = new GuestTableController(transport, p.identity, p.sessionToken, makeListener());
      guestCtrlRef.current = guest;
      setIsHost(false);
      setModal('none');
      setCreatingTableMsg('');
      setNotice(`Connected to ${room.hostName}'s local table (${room.roomCode}).`);
    } catch (err) {
      setCreatingTableMsg('');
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

  const handleAddFriend = async (
    rawCode: string
  ): Promise<{ ok: true; friend: SavedFriend } | { ok: false; error: string }> => {
    if (cloudUser && cloudRef.current) {
      return await cloudRef.current.findAndAddFriendByCode(rawCode);
    }
    const parsed = parseFriendCode(rawCode);
    if (!parsed) {
      return { ok: false, error: 'Invalid friend code. Enter an 8-character code (e.g. ABCD-EFGH).' };
    }
    if (parsed.pairSecret === myOwnPairSecret) {
      return { ok: false, error: 'That is your own friend code!' };
    }
    if (profile.friends.some((f) => f.playerId === parsed.playerId || f.pairSecret === parsed.pairSecret)) {
      return { ok: false, error: 'Friend is already in your list.' };
    }
    setProfile((prev) => ({ ...prev, friends: [...prev.friends, parsed] }));
    return { ok: true, friend: parsed };
  };

  const handleRemoveFriend = (friend: SavedFriend) => {
    if (cloudUser && cloudRef.current) {
      void cloudRef.current.removeFriend(friend.playerId);
    }
    setProfile((prev) => ({
      ...prev,
      friends: prev.friends.filter((x) => x.playerId !== friend.playerId && x.pairSecret !== friend.pairSecret)
    }));
  };

  const handleInviteFriend = async (friend: SavedFriend) => {
    let targetRoomCode = lobby && lobby.roomCode !== 'BOT-TABLE' && lobby.roomCode !== 'OFFLINE-LAN' ? lobby.roomCode : null;
    if (!targetRoomCode) {
      setModal('none');
      await createOnlineTable();
      targetRoomCode = trysteroRef.current?.roomCode ?? null;
    }
    if (!targetRoomCode) {
      setNotice('Could not create an online table to invite your friend.');
      return;
    }

    // 1. Send via Supabase Realtime if signed in
    if (cloudUser && cloudRef.current) {
      const res = await cloudRef.current.sendRoomInvite(friend.playerId, targetRoomCode, targetRoomCode);
      if (res.ok) {
        setNotice(`Invite sent to ${friend.nickname} for room ${targetRoomCode}!`);
        return;
      }
    }

    // 2. Fallback: P2P friend channel
    const payload: FriendInvitePayload = {
      fromPlayerId: profile.identity.playerId,
      fromNickname: profile.identity.nickname || 'Player',
      fromAvatar: profile.identity.avatar,
      roomCode: targetRoomCode,
      roomName: targetRoomCode,
      sentAt: Date.now()
    };
    const existing = friendChannelsRef.current.get(friend.pairSecret);
    if (existing) {
      existing.sendInvite(payload);
      setNotice(`Invite sent to ${friend.nickname} for room ${targetRoomCode}!`);
      return;
    }
    try {
      const ch = await subscribeFriendChannel(friend.pairSecret, () => {});
      ch.sendInvite(payload);
      setTimeout(() => ch.leave(), 3000);
      setNotice(`Invite sent to ${friend.nickname} for room ${targetRoomCode}!`);
    } catch {
      setNotice('Could not send invite (check internet connection).');
    }
  };

  const handleAcceptInvite = () => {
    if (!incomingInvite) return;
    const inv = incomingInvite;
    setIncomingInvite(null);
    if (inv.source === 'cloud' && inv.id) {
      void cloudRef.current?.respondToInvite(inv.id, 'accepted');
    }
    setModal('none');
    void joinOnlineTable(inv.roomCode);
  };

  const handleRejectInvite = () => {
    if (!incomingInvite) return;
    const inv = incomingInvite;
    setIncomingInvite(null);
    if (inv.source === 'cloud' && inv.id) {
      void cloudRef.current?.respondToInvite(inv.id, 'rejected');
    }
  };

  // Wire remote cross-device session handoff (Phone <-> Web)
  applyRemoteSessionRef.current = (session: CloudActiveSession | null) => {
    if (!session) {
      // Other device intentionally left the bot game
      if (lobby?.roomCode === 'BOT-TABLE') {
        cleanupSession(false);
        setNotice('Game closed on your other device.');
      }
      return;
    }
    applyingRemoteSyncRef.current = true;
    try {
      if (session.mode === 'bot' && session.match_snapshot) {
        if (lobby?.roomCode === 'BOT-TABLE' && hostCtrlRef.current) {
          hostCtrlRef.current.restoreSnapshot(session.match_snapshot as { rules?: GameRules; match?: never; hostSeat?: Seat });
        } else if (!lobby) {
          const p = ensureIdentity();
          const transport = new LocalBotsTransport();
          initVoice(null, null);
          const host = new HostTableController(transport, p.identity, makeListener(), {}, null, 1050);
          hostCtrlRef.current = host;
          setIsHost(true);
          host.restoreSnapshot(session.match_snapshot as { rules?: GameRules; match?: never; hostSeat?: Seat });
          setNotice('Resumed your active game from your other device!');
        }
      } else if (session.mode === 'online' && session.room_code) {
        if (!lobby || lobby.roomCode !== session.room_code) {
          setNotice(`Synced from your other device · Rejoining ${session.room_code}...`);
          void joinOnlineTable(session.room_code);
        }
      }
    } finally {
      setTimeout(() => {
        applyingRemoteSyncRef.current = false;
      }, 400);
    }
  };

  useEffect(() => {
    if (lobby && (modal === 'lan' || modal === 'join')) {
      setModal('none');
    }
  }, [lobby, modal]);

  // Browser Back button navigation (history.pushState + popstate) so Back navigates in-app instead of exiting
  const navDepth =
    (lobby ? 1 : 0) + (view ? 1 : 0) + (modal !== 'none' || qrScanTarget !== 'none' ? 1 : 0);
  const prevNavDepthRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.pushState) return;
    if (navDepth > prevNavDepthRef.current) {
      window.history.pushState({ t29Depth: navDepth }, '');
    }
    prevNavDepthRef.current = navDepth;
  }, [navDepth]);

  useEffect(() => {
    const onPopState = () => {
      if (qrScanTarget !== 'none') {
        setQrScanTarget('none');
        return;
      }
      if (showHomeAvatarMenu) {
        setShowHomeAvatarMenu(false);
        return;
      }
      if (modal !== 'none') {
        setModal('none');
        return;
      }
      if (lobby || view) {
        cleanupSession(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [qrScanTarget, showHomeAvatarMenu, modal, lobby, view]);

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

  const inviteToastNode = incomingInvite ? (
    <div class="invite-toast" role="dialog" aria-label="Game invitation">
      <div class="row" style={{ gap: '0.65rem', alignItems: 'center' }}>
        <PortraitAvatar avatarKey={incomingInvite.fromAvatar || 'p2'} seedIndex={1} size={42} />
        <div class="col" style={{ gap: '0.1rem', minWidth: 0, flex: 1 }}>
          <strong style={{ fontSize: '0.94rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {incomingInvite.fromNickname}
          </strong>
          <span class="muted" style={{ fontSize: '0.8rem' }}>
            Invited you to table <strong>{incomingInvite.roomName || incomingInvite.roomCode}</strong>
          </span>
        </div>
      </div>
      <div class="lobby-action-grid cols-2">
        <button type="button" class="btn btn-sm" onClick={handleRejectInvite}>
          Decline
        </button>
        <button type="button" class="btn btn-primary btn-sm" onClick={handleAcceptInvite}>
          Accept &amp; Join
        </button>
      </div>
    </div>
  ) : null;

  const seatVoteCardNode = seatJoinRequest ? (() => {
    const myVote = seatJoinRequest.votes[profile.identity.playerId];
    const approvedCount = Object.values(seatJoinRequest.votes).filter((v) => v === 'approve').length;
    const totalNeeded = seatJoinRequest.requiredVoterIds.length;
    const handleVote = (approve: boolean) => {
      if (isHost) hostCtrlRef.current?.voteSeatJoinRequest(seatJoinRequest.requestId, approve);
      else guestCtrlRef.current?.voteSeatJoinRequest(seatJoinRequest.requestId, approve);
    };
    return (
      <div class="invite-toast" role="dialog" aria-label="Seat join approval">
        <div class="row" style={{ gap: '0.65rem', alignItems: 'center' }}>
          <PortraitAvatar avatarKey={seatJoinRequest.requesterAvatar || 'p2'} seedIndex={2} size={42} />
          <div class="col" style={{ gap: '0.1rem', minWidth: 0, flex: 1 }}>
            <strong style={{ fontSize: '0.94rem' }}>
              {seatJoinRequest.requesterNickname} wants to join
            </strong>
            <span class="muted" style={{ fontSize: '0.79rem' }}>
              Seat {seatJoinRequest.targetSeat + 1} (Team {seatJoinRequest.targetTeam === 0 ? 'A' : 'B'}) · Turn timer paused ({approvedCount}/{totalNeeded} approved)
            </span>
          </div>
        </div>
        {myVote ? (
          <div class="notice-bar" style={{ padding: '0.4rem 0.65rem', fontSize: '0.8rem' }}>
            Approved ✓ — waiting for other players...
          </div>
        ) : (
          <div class="lobby-action-grid cols-2">
            <button type="button" class="btn btn-sm" onClick={() => handleVote(false)}>
              Decline
            </button>
            <button type="button" class="btn btn-primary btn-sm" onClick={() => handleVote(true)}>
              Approve
            </button>
          </div>
        )}
      </div>
    );
  })() : null;

  const midGamePromptNode = midGamePrompt ? (
    <div class="modal-backdrop" style={{ zIndex: 75 }}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h3 class="modal-title">Game Already in Progress</h3>
          <button
            type="button"
            class="btn btn-sm btn-ghost"
            onClick={() => cleanupSession(false)}
          >
            <IconClose size={16} />
          </button>
        </div>

        {midGamePrompt.canAutoRejoinSeat !== null ? (
          <div class="col" style={{ gap: '0.75rem' }}>
            <p class="muted" style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.5 }}>
              Table <strong>{midGamePrompt.roomCode}</strong> is currently playing. Your original seat (
              <strong>Seat {midGamePrompt.canAutoRejoinSeat + 1}</strong>) is being played by a bot — would you like to rejoin?
            </p>
            <div class="lobby-action-grid cols-2">
              <button type="button" class="btn btn-sm" onClick={() => cleanupSession(false)}>
                Cancel
              </button>
              <button
                type="button"
                class="btn btn-primary btn-sm"
                onClick={() => {
                  setMidGameRequesting(true);
                  guestCtrlRef.current?.confirmMidGameJoin(midGamePrompt.canAutoRejoinSeat!);
                }}
              >
                Rejoin Seat
              </button>
            </div>
          </div>
        ) : (
          <div class="col" style={{ gap: '0.75rem' }}>
            <p class="muted" style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.5 }}>
              Table <strong>{midGamePrompt.roomCode}</strong> is already playing. Pick a bot-played seat to request — all seated players must approve before you join.
            </p>
            <div class="col" style={{ gap: '0.45rem' }}>
              {midGamePrompt.availableSeats.map((opt) => (
                <button
                  key={opt.seat}
                  type="button"
                  disabled={midGameRequesting}
                  class={`mode-option-card ${midGameSelectedSeat === opt.seat ? 'primary' : ''}`}
                  onClick={() => setMidGameSelectedSeat(opt.seat)}
                >
                  <div class="row-between" style={{ width: '100%' }}>
                    <strong>{opt.label}</strong>
                    <span class="hud-pill accent">
                      {opt.wasPlayerNickname ? `Bot covering ${opt.wasPlayerNickname}` : 'Bot Seat'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
            {midGameRequesting ? (
              <div class="notice-bar">
                <span class="loading-spinner" aria-hidden="true" />
                <span>Waiting for players at the table to approve your request...</span>
              </div>
            ) : (
              <div class="lobby-action-grid cols-2">
                <button type="button" class="btn btn-sm" onClick={() => cleanupSession(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  disabled={midGameSelectedSeat === null}
                  onClick={() => {
                    if (midGameSelectedSeat === null) return;
                    setMidGameRequesting(true);
                    guestCtrlRef.current?.confirmMidGameJoin(midGameSelectedSeat);
                  }}
                >
                  Request Seat
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  ) : null;

  if (lobby && view) {
    return (
      <>
        {inviteToastNode}
        {seatVoteCardNode}
        <TableView
          lang={prefs.lang}
          lobby={lobby}
          view={view}
          isHost={isHost}
          theme={activeTheme}
          cardStyle={activeCardStyle}
          fourColor={prefs.fourColor}
          soundOn={prefs.soundOn}
          vibrateOn={prefs.vibrateOn}
          turnDeadlineMs={turnDeadlineMs}
          activeEmotes={activeEmotes}
          latestEvents={latestEvents}
          eventSeq={eventSeq}
          voiceState={voiceState}
          hostLost={hostLost}
          votePaused={seatJoinRequest !== null}
          friends={profile.friends}
          friendPresence={friendPresence}
          onInviteFriend={(friend) => void handleInviteFriend(friend)}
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
          onLeave={() => cleanupSession(true)}
        />
      </>
    );
  }

  if (lobby) {
    return (
      <>
        {inviteToastNode}
        <LobbyView
          lang={prefs.lang}
          lobby={lobby}
          isHost={isHost}
          mySeat={mySeat}
          voiceState={voiceState}
          onToggleMic={() => void voiceRef.current?.toggleMic()}
          onToggleMasterMute={() => voiceRef.current?.toggleMasterMute()}
          onTogglePeerMute={(peerId) => voiceRef.current?.togglePeerMute(peerId)}
          friends={profile.friends}
          friendPresence={friendPresence}
          onInviteFriend={(friend) => void handleInviteFriend(friend)}
          onOpenFriends={() => setModal('friends')}
          offlineQrTransport={offlineQrRef.current}
          onUpdateRules={(partial: Partial<GameRules>) => hostCtrlRef.current?.updateRules(partial)}
          onToggleLock={() => hostCtrlRef.current?.setLocked(!lobby.locked)}
          onPickSeat={(seat) => {
            if (isHost) hostCtrlRef.current?.moveHostToSeat(seat);
            else guestCtrlRef.current?.pickSeat(seat);
          }}
          onKickSeat={(seat) => hostCtrlRef.current?.kickSeat(seat)}
          onStartMatch={() => hostCtrlRef.current?.startMatch()}
          onLeave={() => cleanupSession(true)}
        />
        {modal === 'friends' && (
          <FriendsModal
            profile={profile}
            friendPresence={friendPresence}
            inRoom
            onAddFriend={handleAddFriend}
            onRemoveFriend={handleRemoveFriend}
            onInviteFriend={(friend) => void handleInviteFriend(friend)}
            onClose={() => setModal('none')}
          />
        )}
      </>
    );
  }

  const onlineFriendCount = profile.friends.filter(
    (f) => Boolean((friendPresence[f.playerId] ?? friendPresence[f.pairSecret])?.online)
  ).length;
  const nativeLan = isNativeLanAvailable();

  const myHomeFriendCode = cloudFriendCode || createFriendCode(profile);
  useEffect(() => {
    void QRCode.toDataURL(myHomeFriendCode, { width: 108, margin: 1 }).then(setHomeQrUrl).catch(() => {});
  }, [myHomeFriendCode]);

  const syncLabel = !cloudUser
    ? 'Sign In / Sync'
    : syncStatus === 'syncing'
      ? 'Syncing…'
      : syncStatus === 'failed'
        ? 'Sync Failed'
        : 'Synced';

  const syncDotClass = !cloudUser
    ? ''
    : syncStatus === 'failed'
      ? 'offline'
      : syncStatus === 'syncing'
        ? 'in_game'
        : 'online';

  return (
    <div class="home-shell" onPointerDown={() => preloadCardSfx()}>
      <header class="top-app-bar">
        <div class="brand-lockup">
          <span class="brand-mark">29</span>
          <div class="brand-stack">
            <span class="brand-wordmark">Twenty-Nine</span>
            <span class="brand-sub">4-Player Trick Arena</span>
          </div>
        </div>
        <div class="top-bar-actions">
          <button
            type="button"
            class="top-pill-btn"
            title="Look & Feel (Themes & Card Styles)"
            onClick={() => setModal('themes')}
          >
            <IconPalette size={15} />
            <span class="hide-xs">Look &amp; Feel</span>
          </button>
          <button
            type="button"
            class="top-pill-btn"
            title="Help & Rules"
            onClick={() => setModal('tutorial')}
          >
            <IconBook size={15} />
            <span class="hide-xs">Help</span>
          </button>
          <button
            type="button"
            class="top-pill-btn"
            title="Settings"
            onClick={() => setModal('settings')}
          >
            <span>⚙</span>
            <span class="hide-xs">Settings</span>
          </button>
          <button
            type="button"
            class={`top-account-btn ${cloudUser ? (syncStatus === 'failed' ? 'is-failed' : 'is-synced') : ''}`}
            title={cloudUser ? `Signed in (${cloudUser.email ?? 'Account'})` : 'Sign In / My Profile'}
            onClick={() => setModal('profile')}
          >
            <PortraitAvatar avatarKey={profile.identity.avatar} seedIndex={0} size={30} />
            <span class="top-account-label">
              {cloudUser ? (
                <>
                  <span class={`online-dot ${syncDotClass}`} /> {syncLabel}
                </>
              ) : (
                'Sign In'
              )}
            </span>
          </button>
        </div>
      </header>

      {inviteToastNode}
      {midGamePromptNode}

      {notice && (
        <div class="notice-bar">
          <IconInfo size={15} />
          <span>{notice}</span>
        </div>
      )}

      {/* Full-Width Animated Arcade Hero Banner + Balanced 2-Column Workspace Below */}
      <div class="home-bento-v2">
        {/* Full-Width Animated Hero Banner */}
        <section class="home-hero-banner">
          <div class="home-hero-copy">
            <h1 class="home-hero-title">
              TWENTY-NINE <span class="hero-title-accent">29!</span>
            </h1>
            <p class="home-hero-tagline">
              Bid bold. Hide your trump. Steal the last trick.
            </p>
          </div>
          <HeroCardFan theme={activeTheme} cardStyle={activeCardStyle} fourColor={prefs.fourColor} />
        </section>

        {/* Bottom 2-Column Split: Profile & Live QR (Left) | Play Modes (Right) — Equal Height! */}
        <div class="home-lower-grid">
          {/* Left Column: Complete Profile Card with Full-Height Avatar & Centered Content */}
          <section class="panel col profile-hero-card">
            <div class="profile-compact-row">
              <button
                type="button"
                class="avatar-chip avatar-btn"
                title="Change Avatar, Photo or GIF"
                onClick={() => setModal('profile')}
              >
                <PortraitAvatar avatarKey={profile.identity.avatar} seedIndex={0} size={84} />
              </button>
              <div class="col" style={{ flex: 1, gap: '0.5rem', minWidth: 0 }}>
                <input
                  class="input profile-name-input"
                  maxLength={18}
                  aria-label="Player Name"
                  placeholder="Your name"
                  value={profile.identity.nickname}
                  onInput={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      identity: { ...prev.identity, nickname: (e.target as HTMLInputElement).value }
                    }))
                  }
                />
                <button
                  type="button"
                  class={`btn btn-sm profile-action-btn ${cloudUser ? (syncStatus === 'failed' ? 'sync-btn-failed' : 'sync-btn-ok') : 'btn-primary'}`}
                  onClick={() => setModal('profile')}
                >
                  {cloudUser && <span class={`online-dot ${syncDotClass}`} />}
                  {syncLabel}
                </button>
              </div>
            </div>

            {/* Inline Live Friend QR & Code right inside Profile */}
            <div class="home-qr-strip">
              {homeQrUrl && (
                <button
                  type="button"
                  class="home-qr-thumb"
                  title="Tap to open full Profile & QR"
                  onClick={() => setModal('profile')}
                >
                  <img src={homeQrUrl} alt="My Friend QR" width={88} height={88} />
                </button>
              )}
              <div class="col" style={{ flex: 1, gap: '0.45rem', minWidth: 0 }}>
                <div class="friend-code-pill tabular" style={{ fontSize: '0.96rem', textAlign: 'center' }}>
                  {myHomeFriendCode}
                </div>
                <div class="profile-action-pair">
                  <button
                    type="button"
                    class="btn btn-sm"
                    onClick={() => {
                      void navigator.clipboard?.writeText(myHomeFriendCode).then(() => {
                        setNotice('Friend code copied!');
                      });
                    }}
                  >
                    Copy Code
                  </button>
                  <button type="button" class="btn btn-sm" onClick={() => setModal('profile')}>
                    <IconQr size={14} /> Share
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: Play Modes Matching Left Profile Height Exactly */}
          <section class={`play-modes-grid ${nativeLan ? 'cols-4' : 'cols-3'}`}>
            <button type="button" class="play-tile tile-bots" onClick={startPracticeBots}>
              <span class="play-tile-icon"><IconBot size={20} /></span>
              <strong class="play-tile-title">Play vs Bots</strong>
              <span class="play-tile-sub">Instant 4-player match with smart AI</span>
            </button>

            <button
              type="button"
              class="play-tile tile-online"
              onClick={() => {
                setOfflineStatus('');
                void createOnlineTable();
              }}
            >
              <span class="play-tile-icon"><IconGlobe size={20} /></span>
              <strong class="play-tile-title">Host Online</strong>
              <span class="play-tile-sub">Create room for friends anywhere</span>
            </button>

            <button
              type="button"
              class="play-tile tile-join"
              onClick={() => {
                setOfflineStatus('');
                setModal('join');
              }}
            >
              <span class="play-tile-icon"><IconQr size={20} /></span>
              <strong class="play-tile-title">Join Online</strong>
              <span class="play-tile-sub">Enter room code or scan QR</span>
            </button>

            {nativeLan && (
              <button
                type="button"
                class="play-tile tile-lan"
                onClick={() => {
                  setOfflineStatus('');
                  setLanRooms([]);
                  setModal('lan');
                }}
              >
                <span class="play-tile-icon"><IconWifi size={20} /></span>
                <strong class="play-tile-title">Local Wi-Fi</strong>
                <span class="play-tile-sub">Host or join nearby — no internet</span>
              </button>
            )}
          </section>
        </div>

        {/* Full-Width Friends Bar Underneath (never breaks left/right symmetry) */}
        <section class="panel home-friends-bar">
          <div class="row" style={{ gap: '0.75rem', alignItems: 'center', minWidth: 0 }}>
            <span class="friends-icon-badge"><IconUsers size={20} /></span>
            <div class="col" style={{ gap: '2px', minWidth: 0 }}>
              <strong style={{ fontSize: '1rem', lineHeight: 1.15 }}>Friends</strong>
              <span class="muted" style={{ fontSize: '0.78rem' }}>
                {profile.friends.length === 0
                  ? 'Add friends by QR or code to see who’s online'
                  : `${profile.friends.length} saved · ${onlineFriendCount} online`}
              </span>
            </div>
          </div>
          <div class="row" style={{ gap: '0.5rem', alignItems: 'center' }}>
            {onlineFriendCount > 0 && (
              <span class="sync-badge online">
                <span class="online-dot online" /> {onlineFriendCount} online
              </span>
            )}
            <button type="button" class="btn btn-sm" onClick={() => setModal('friends')}>
              Open Friends
            </button>
          </div>
        </section>
      </div>

      {/* Modals */}
      {modal === 'tutorial' && <TutorialModal lang={prefs.lang} onClose={() => setModal('none')} />}

      {modal === 'themes' && (
        <ThemesModal
          lang={prefs.lang}
          themes={allThemes}
          activeThemeId={activeTheme.id}
          activeCardStyle={activeCardStyle}
          fourColor={prefs.fourColor}
          onSelectTheme={(id) => {
            const picked = allThemes.find((x) => x.id === id);
            setPrefs((p) => ({
              ...p,
              themeId: id,
              cardStyle: picked?.cardStyle ?? picked?.styleVariant ?? null
            }));
          }}
          onSelectCardStyle={(styleId) => setPrefs((p) => ({ ...p, cardStyle: styleId }))}
          onToggleFourColor={() => setPrefs((p) => ({ ...p, fourColor: !p.fourColor }))}
          onImportTheme={(theme) => {
            const next = [...customThemes.filter((x) => x.id !== theme.id), theme];
            setCustomThemes(next);
            try {
              localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
            setPrefs((p) => ({
              ...p,
              themeId: theme.id,
              cardStyle: theme.cardStyle ?? theme.styleVariant ?? null
            }));
          }}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'profile' && (
        <ProfileModal
          lang={prefs.lang}
          profile={profile}
          cloudUser={cloudUser}
          cloudConfigured={Boolean(cloudRef.current?.isConfigured)}
          cloudFriendCode={cloudFriendCode}
          onSignInGoogle={() => cloudRef.current?.signInWithGoogle() ?? Promise.resolve({ ok: false as const, error: 'Not configured' })}
          onSignInEmail={(em, pw) => cloudRef.current?.signInWithEmail(em, pw) ?? Promise.resolve({ ok: false as const, error: 'Not configured' })}
          onSignUpEmail={(em, pw, nick) => cloudRef.current?.signUpWithEmail(em, pw, nick) ?? Promise.resolve({ ok: false as const, error: 'Not configured' })}
          onSignOut={() => cloudRef.current?.signOut() ?? Promise.resolve()}
          onUpdateProfile={setProfile}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'friends' && (
        <FriendsModal
          profile={profile}
          friendPresence={friendPresence}
          inRoom={false}
          onAddFriend={handleAddFriend}
          onRemoveFriend={handleRemoveFriend}
          onInviteFriend={(friend) => void handleInviteFriend(friend)}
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

      {modal === 'lan' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">Local Wi-Fi (Same Room)</h3>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('none')}>
                <IconClose size={16} />
              </button>
            </div>

            <div class="col" style={{ gap: '0.75rem' }}>
              <button
                type="button"
                class="mode-option-card primary"
                onClick={() => void startAndroidLanHost()}
              >
                <div class="mode-option-head">
                  <IconWifi size={19} />
                  <strong>Host Local Table</strong>
                </div>
                <span class="mode-option-desc">
                  Create a table on this Wi-Fi or hotspot so friends nearby can join in 1 tap.
                </span>
              </button>

              <div class="offline-card col">
                <div class="mode-option-head">
                  <IconWifi size={17} />
                  <strong>Join Nearby Table</strong>
                </div>
                <span class="muted">Connect to the host&apos;s Wi-Fi or hotspot, then scan to join.</span>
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
            </div>

            {offlineStatus && <div class="notice-bar">{offlineStatus}</div>}
          </div>
        </div>
      )}

      {modal === 'join' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">Join Online Table</h3>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('none')}>
                <IconClose size={16} />
              </button>
            </div>

            <div class="col" style={{ gap: '0.75rem' }}>
              <div class="offline-card col">
                <div class="mode-option-head">
                  <IconGlobe size={17} />
                  <strong>Room Code or QR</strong>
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
