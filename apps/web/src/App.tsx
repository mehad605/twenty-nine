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
  type CloudFriendRequest,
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
  NotificationsModal,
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
  IconBell,
  IconBook,
  IconBot,
  IconClose,
  IconGlobe,
  IconInfo,
  IconPalette,
  IconQr,
  IconRadar,
  IconUsers,
  IconWifi
} from './components/Icons.js';

const CUSTOM_THEMES_KEY = 'twenty9.customThemes.v1';
const PREFS_KEY = 'twenty9.prefs.v1';
const SAVED_RULES_KEY = 'twenty9.savedRules.v1';

interface UserPrefs {
  lang: Lang;
  themeId: string;
  cardStyle: CardStyleId | null;
  fourColor: boolean;
  soundOn: boolean;
  soundUserSet?: boolean;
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
        // Sound SFX defaults to OFF until the player explicitly toggles it on
        soundOn: p.soundUserSet ? Boolean(p.soundOn) : false,
        soundUserSet: Boolean(p.soundUserSet),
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
    soundOn: false,
    soundUserSet: false,
    vibrateOn: true
  };
}

function loadSavedRules(): Partial<GameRules> {
  try {
    const raw = localStorage.getItem(SAVED_RULES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameRules>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  return {};
}

function saveSavedRules(partial: Partial<GameRules>): void {
  try {
    const next = { ...loadSavedRules(), ...partial };
    localStorage.setItem(SAVED_RULES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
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
  const [modal, setModal] = useState<'none' | 'tutorial' | 'themes' | 'profile' | 'friends' | 'notifications' | 'settings' | 'lan' | 'join'>('none');
  const [friendRequests, setFriendRequests] = useState<CloudFriendRequest[]>([]);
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
  const [homeFriendSearch, setHomeFriendSearch] = useState('');
  const [showHomeFriendSearch, setShowHomeFriendSearch] = useState(false);
  const [homeInvitedIds, setHomeInvitedIds] = useState<Record<string, boolean>>({});
  const [openFriendMenuId, setOpenFriendMenuId] = useState<string | null>(null);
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
  const joinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
      onFriendRequestsChange: (requests) => {
        setFriendRequests(requests);
      },
      onPresenceChange: (presenceMap) => {
        const next: Record<string, FriendStatusView> = {};
        for (const [k, info] of Object.entries(presenceMap)) {
          next[k] = { online: true, status: info.status, roomCode: info.roomCode };
        }
        setCloudPresence(next);
      },
      onInviteReceived: (inv: CloudRoomInvite) => {
        if (lobbyRef.current && lobbyRef.current.roomCode.toUpperCase() === inv.roomCode.toUpperCase()) {
          return;
        }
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

  // Handle #addfriend=XXXX-XXXX share links automatically (always respects mutual friend requests when signed in)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash.startsWith('#addfriend=')) {
      const code = decodeURIComponent(window.location.hash.slice('#addfriend='.length));
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      if (cloudUser && cloudRef.current) {
        void cloudRef.current.findAndAddFriendByCode(code).then((res) => {
          if (!res.ok) {
            setNotice(res.error);
          } else {
            setNotice(
              res.status === 'pending'
                ? `Friend request sent to ${res.friend.nickname}!`
                : `You and ${res.friend.nickname} are now friends!`
            );
          }
        });
        return;
      }
      const parsed = parseFriendCode(code);
      if (parsed) {
        setProfile((prev) => {
          if (prev.friends.some((f) => f.playerId === parsed.playerId || f.pairSecret === parsed.pairSecret)) return prev;
          return { ...prev, friends: [...prev.friends, parsed] };
        });
        setNotice(`Added ${parsed.nickname} to your friends!`);
      }
    }
  }, [cloudUser]);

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
          if (
            !cancelled &&
            inv.fromPlayerId !== profileRef.current.identity.playerId &&
            (!lobbyRef.current || lobbyRef.current.roomCode.toUpperCase() !== inv.roomCode.toUpperCase())
          ) {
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

  const clearJoinTimeout = () => {
    if (joinTimeoutRef.current) {
      clearTimeout(joinTimeoutRef.current);
      joinTimeoutRef.current = null;
    }
  };

  const cleanupSession = (clearCloud = false) => {
    clearJoinTimeout();
    if (clearCloud) {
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
      clearJoinTimeout();
      setLobby(nextLobby);
      setCreatingTableMsg('');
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
    onBecomeHost: (cp, _reason, lastLobby) => {
      const existingTransport = trysteroRef.current;
      const code = existingTransport?.roomCode ?? lobbyRef.current?.roomCode ?? lastLobby?.roomCode;
      // Fast synchronous in-place promotion on the existing live transport (0ms handover, no disconnect or flash!)
      if (existingTransport && code && code !== 'BOT-TABLE' && code !== 'OFFLINE-LAN') {
        guestCtrlRef.current?.detach();
        guestCtrlRef.current = null;
        const p = ensureIdentity();
        const host = new HostTableController(
          existingTransport,
          p.identity,
          makeListener(),
          loadSavedRules(),
          cp,
          1250,
          lastLobby ?? lobbyRef.current
        );
        hostCtrlRef.current = host;
        setIsHost(true);
        setHostLost(false);
        setHostLostCheckpoint(null);
        if (cp) {
          host.startMatch();
        }
        return;
      }
      if (code && code !== 'BOT-TABLE' && code !== 'OFFLINE-LAN') {
        void createOnlineTable(cp, code, lastLobby ?? lobbyRef.current);
      } else {
        setHostLost(true);
        setHostLostCheckpoint(cp);
      }
    },
    onMidGameJoinPrompt: (prompt) => {
      clearJoinTimeout();
      setCreatingTableMsg('');
      setMidGamePrompt(prompt);
      setMidGameRequesting(false);
      setMidGameSelectedSeat(
        prompt.canAutoRejoinSeat ?? (prompt.availableSeats[0]?.seat ?? null)
      );
    },
    onSeatJoinRequest: (req) => {
      setSeatJoinRequest(req);
    },
    onJoinRejected: (detail) => {
      // Only abort if still attempting initial join — never kick an already-seated player on a stray rejection!
      if (!lobbyRef.current) {
        cleanupSession(true);
      }
      setNotice(detail);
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
    // Graceful 1250ms bot pace so every card toss, bid, and trick sweep is easy to follow
    const host = new HostTableController(transport, p.identity, makeListener(), loadSavedRules(), null, 1250);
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
    roomCodeOverride?: string,
    restoredLobby?: LobbySnapshot | null
  ) => {
    cleanupSession();
    const p = ensureIdentity();
    const code = roomCodeOverride || generateFunTableName();
    setCreatingTableMsg(restoredCheckpoint || restoredLobby ? `Taking over ${code}...` : `Creating ${code}...`);
    try {
      const transport = await TrysteroTransport.connect(code, { turn: p.customTurn });
      trysteroRef.current = transport;
      initVoice(transport, null);
      const host = new HostTableController(
        transport,
        p.identity,
        makeListener(),
        loadSavedRules(),
        restoredCheckpoint,
        1250,
        restoredLobby
      );
      hostCtrlRef.current = host;
      setIsHost(true);
      setCreatingTableMsg('');
      // When taking over an active match, immediately deal the next hand so players stay in-game seamlessly
      if (restoredCheckpoint) {
        host.startMatch();
      }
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
    setCreatingTableMsg(`Joining ${code}...`);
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
      setCreatingTableMsg(`Connected to ${code} · Waiting for host...`);
      setNotice(`Connected to signaling (${transport.getDiagnostics().activeStrategy}). Waiting for host...`);
      clearJoinTimeout();
      joinTimeoutRef.current = setTimeout(() => {
        joinTimeoutRef.current = null;
        if (!lobbyRef.current) {
          cleanupSession(true);
          setNotice(`Could not reach host for ${code}. The table may have closed.`);
        }
      }, 12_000);
    } catch (err) {
      setCreatingTableMsg('');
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
    const host = new HostTableController(transport, p.identity, makeListener(), loadSavedRules(), null, 1250);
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
      const host = new HostTableController(transport, p.identity, makeListener(), loadSavedRules(), null, 1250);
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
  ): Promise<{ ok: true; friend: SavedFriend; status?: 'pending' | 'accepted' } | { ok: false; error: string }> => {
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
    if (
      lobbyRef.current?.seats.some(
        (s) => !s.isBot && s.connected && s.playerId === friend.playerId
      )
    ) {
      setNotice(`${friend.nickname} is already in this room.`);
      return;
    }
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
    if (lobbyRef.current && lobbyRef.current.roomCode.toUpperCase() === inv.roomCode.toUpperCase()) {
      setModal('none');
      setNotice(`You are already in table ${inv.roomCode}.`);
      return;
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
          const host = new HostTableController(transport, p.identity, makeListener(), {}, null, 1250);
          hostCtrlRef.current = host;
          setIsHost(true);
          host.restoreSnapshot(session.match_snapshot as { rules?: GameRules; match?: never; hostSeat?: Seat });
          setNotice('Resumed your active game from your other device!');
        }
      } else if (session.mode === 'online' && session.room_code) {
        // Never yank a player out of an active online table via remote cloud sync — only auto-join when idle on Home
        if (!lobbyRef.current) {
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
      if (creatingTableMsg) {
        cleanupSession(true);
        return;
      }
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
      if (view) {
        const now = Date.now();
        if (now - lastBackPressRef.current < 2500) {
          cleanupSession(true);
          return;
        }
        lastBackPressRef.current = now;
        window.history.pushState({ t29Depth: navDepth }, '');
        setNotice('Press back again to leave table');
        setTimeout(() => {
          setNotice((prev) => (prev === 'Press back again to leave table' ? '' : prev));
        }, 2500);
        return;
      }
      if (lobby) {
        cleanupSession(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [creatingTableMsg, qrScanTarget, showHomeAvatarMenu, modal, lobby, view, navDepth]);

  // Close open friend three-dot menu on outside click or Escape
  useEffect(() => {
    if (!openFriendMenuId) return;
    const onDocClick = () => setOpenFriendMenuId(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenFriendMenuId(null);
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openFriendMenuId]);

  // Android hardware back button handler (called by MainActivity.java)
  useEffect(() => {
    const win = window as unknown as { __twenty9HandleBack?: () => boolean };
    win.__twenty9HandleBack = () => {
      if (creatingTableMsg) {
        cleanupSession(true);
        return true;
      }
      if (qrScanTarget !== 'none') {
        setQrScanTarget('none');
        return true;
      }
      if (showHomeAvatarMenu) {
        setShowHomeAvatarMenu(false);
        return true;
      }
      if (openFriendMenuId) {
        setOpenFriendMenuId(null);
        return true;
      }
      if (modal !== 'none') {
        setModal('none');
        return true;
      }
      if (view) {
        const now = Date.now();
        if (now - lastBackPressRef.current < 2500) {
          cleanupSession(true);
          return true;
        }
        lastBackPressRef.current = now;
        setNotice('Press back again to leave table');
        setTimeout(() => {
          setNotice((prev) => (prev === 'Press back again to leave table' ? '' : prev));
        }, 2500);
        return true;
      }
      if (lobby) {
        cleanupSession(true);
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
  }, [creatingTableMsg, qrScanTarget, showHomeAvatarMenu, openFriendMenuId, modal, lobby, view]);

  const mySeat: Seat =
    lobby?.seats.find((s) => s.playerId === profile.identity.playerId)?.seat ??
    (isHost
      ? hostCtrlRef.current?.getHostSeat() ?? 0
      : guestCtrlRef.current?.getAssignedSeat() ?? 0);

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
          onToggleSound={() => setPrefs((p) => ({ ...p, soundOn: !p.soundOn, soundUserSet: true }))}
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
          onUpdateRules={(partial: Partial<GameRules>) => {
            saveSavedRules(partial);
            hostCtrlRef.current?.updateRules(partial);
          }}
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
            seatedPlayerIds={lobby.seats
              .filter((s) => !s.isBot && s.connected && s.playerId)
              .map((s) => s.playerId as string)}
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

  const unreadNotificationsCount = friendRequests.length + (incomingInvite ? 1 : 0);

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
            class={`top-pill-btn top-notif-btn ${unreadNotificationsCount > 0 ? 'has-unread' : ''}`}
            title={unreadNotificationsCount > 0 ? `${unreadNotificationsCount} pending notification(s)` : 'Notifications'}
            aria-label={unreadNotificationsCount > 0 ? `Notifications (${unreadNotificationsCount} unread)` : 'Notifications'}
            onClick={() => setModal('notifications')}
          >
            <IconBell size={15} />
            {unreadNotificationsCount > 0 && (
              <span class="notif-count-badge">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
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

          {/* Right Column: Play Modes with Bespoke Geometric Artwork (Web & Android) */}
          <section class={`play-modes-grid ${nativeLan ? 'cols-5' : 'cols-3'}`}>
            <button type="button" class="play-tile tile-bots" onClick={startPracticeBots}>
              {/* Left flank: Fanned Spade & Diamond cards */}
              <svg class="play-tile-art art-bots-left" viewBox="0 0 92 100" aria-hidden="true">
                <g transform="rotate(-16 34 52)">
                  <rect x="6" y="16" width="44" height="64" rx="8" fill="currentColor" opacity="0.14" />
                  <path d="M28 38 L35 48 L28 58 L21 48 Z" fill="currentColor" opacity="0.24" />
                </g>
                <g transform="rotate(-3 52 50)">
                  <rect x="26" y="14" width="46" height="66" rx="8" fill="currentColor" opacity="0.1" stroke="currentColor" stroke-width="2.4" stroke-opacity="0.28" />
                  {/* Crisp Spade suit pip */}
                  <path d="M49 33 C49 33 38 43 38 50 C38 54.5 41.5 57 45 56 C46.8 55.5 48 54.3 49 53 C50 54.3 51.2 55.5 53 56 C56.5 57 60 54.5 60 50 C60 43 49 33 49 33 Z M46.5 55 L44 62 L54 62 L51.5 55 Z" fill="currentColor" opacity="0.32" />
                </g>
              </svg>
              {/* Right flank: Fanned Heart & Club cards */}
              <svg class="play-tile-art art-bots-right" viewBox="0 0 92 100" aria-hidden="true">
                <g transform="rotate(16 58 52)">
                  <rect x="42" y="16" width="44" height="64" rx="8" fill="currentColor" opacity="0.14" />
                  {/* Crisp Club suit pip */}
                  <circle cx="64" cy="41" r="5" fill="currentColor" opacity="0.24" />
                  <circle cx="58.5" cy="49" r="5" fill="currentColor" opacity="0.24" />
                  <circle cx="69.5" cy="49" r="5" fill="currentColor" opacity="0.24" />
                  <path d="M62 52 L60 59 L68 59 L66 52 Z" fill="currentColor" opacity="0.24" />
                </g>
                <g transform="rotate(3 40 50)">
                  <rect x="20" y="14" width="46" height="66" rx="8" fill="currentColor" opacity="0.1" stroke="currentColor" stroke-width="2.4" stroke-opacity="0.28" />
                  {/* Crisp Heart suit pip */}
                  <path d="M43 59 C43 59 32 51 32 43.5 C32 39.2 35.3 36 39 36 C41.3 36 42.6 37.3 43 38.8 C43.4 37.3 44.7 36 47 36 C50.7 36 54 39.2 54 43.5 C54 51 43 59 43 59 Z" fill="currentColor" opacity="0.32" />
                </g>
              </svg>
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
              {/* Top-right: Crisp globe meridian & orbital signal rings */}
              <svg class="play-tile-art art-corner" viewBox="0 0 88 88" aria-hidden="true">
                <circle cx="56" cy="30" r="24" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.22" />
                <ellipse cx="56" cy="30" rx="11" ry="24" fill="none" stroke="currentColor" stroke-width="2" opacity="0.2" />
                <line x1="32" y1="30" x2="80" y2="30" stroke="currentColor" stroke-width="2" opacity="0.2" />
                <path d="M37 20 Q56 26 75 20 M37 40 Q56 34 75 40" fill="none" stroke="currentColor" stroke-width="1.8" opacity="0.18" />
                <circle cx="28" cy="48" r="3.5" fill="currentColor" opacity="0.24" />
                <circle cx="78" cy="54" r="2.5" fill="currentColor" opacity="0.2" />
              </svg>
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
              {/* Top-right: Authentic QR finder matrix + corner reticle */}
              <svg class="play-tile-art art-corner" viewBox="0 0 88 88" aria-hidden="true">
                <path d="M30 22 V12 H40 M70 12 H80 V22 M80 52 V62 H70 M40 62 H30 V52" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.22" />
                <rect x="37" y="19" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.6" opacity="0.24" />
                <rect x="41.5" y="23.5" width="5" height="5" rx="1" fill="currentColor" opacity="0.26" />
                <rect x="59" y="19" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.6" opacity="0.24" />
                <rect x="63.5" y="23.5" width="5" height="5" rx="1" fill="currentColor" opacity="0.26" />
                <rect x="37" y="41" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.6" opacity="0.24" />
                <rect x="41.5" y="45.5" width="5" height="5" rx="1" fill="currentColor" opacity="0.26" />
                <rect x="59" y="41" width="6" height="6" rx="1.2" fill="currentColor" opacity="0.2" />
                <rect x="67" y="49" width="6" height="6" rx="1.2" fill="currentColor" opacity="0.2" />
              </svg>
              <span class="play-tile-icon"><IconQr size={20} /></span>
              <strong class="play-tile-title">Join Online</strong>
              <span class="play-tile-sub">Enter room code or scan QR</span>
            </button>

            {nativeLan && (
              <>
                <button
                  type="button"
                  class="play-tile tile-lan-host"
                  onClick={() => {
                    setOfflineStatus('');
                    void startAndroidLanHost();
                  }}
                >
                  {/* Top-right: Concentric Wi-Fi broadcast waves */}
                  <svg class="play-tile-art art-corner" viewBox="0 0 88 88" aria-hidden="true">
                    <path d="M32 34 A30 30 0 0 1 80 34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.2" />
                    <path d="M40 42 A20 20 0 0 1 72 42" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.24" />
                    <path d="M48 50 A10 10 0 0 1 64 50" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.28" />
                    <circle cx="56" cy="58" r="4.5" fill="currentColor" opacity="0.32" />
                  </svg>
                  <span class="play-tile-icon"><IconWifi size={20} /></span>
                  <strong class="play-tile-title">Host Local</strong>
                  <span class="play-tile-sub">Start Wi-Fi or hotspot table</span>
                </button>

                <button
                  type="button"
                  class="play-tile tile-lan-join"
                  onClick={() => {
                    setOfflineStatus('');
                    setLanRooms([]);
                    setModal('lan');
                    void scanAndroidLanRooms();
                  }}
                >
                  {/* Top-right: Radar sweep rings + ping blips */}
                  <svg class="play-tile-art art-corner" viewBox="0 0 88 88" aria-hidden="true">
                    <circle cx="56" cy="34" r="24" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.2" />
                    <circle cx="56" cy="34" r="15" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.24" />
                    <circle cx="56" cy="34" r="6" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.28" />
                    <path d="M56 34 L73 17 A24 24 0 0 1 80 34 Z" fill="currentColor" opacity="0.14" />
                    <line x1="56" y1="34" x2="73" y2="17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity="0.32" />
                    <circle cx="67" cy="28" r="3" fill="currentColor" opacity="0.34" />
                    <circle cx="45" cy="42" r="2.5" fill="currentColor" opacity="0.26" />
                  </svg>
                  <span class="play-tile-icon"><IconRadar size={20} /></span>
                  <strong class="play-tile-title">Join Local</strong>
                  <span class="play-tile-sub">Scan nearby Wi-Fi tables</span>
                </button>
              </>
            )}
          </section>
        </div>

        {/* Full-Width Live Inline Friends Card (Both Web & Android: color legend, searchable & scrollable list, single + Add button) */}
        <section class="panel home-friends-bar">
          {/* Subtle geometric connected-players constellation artwork */}
          <svg class="friends-card-art" viewBox="0 0 120 76" aria-hidden="true">
            <line x1="26" y1="54" x2="62" y2="24" stroke="currentColor" stroke-width="2.2" opacity="0.16" />
            <line x1="62" y1="24" x2="98" y2="48" stroke="currentColor" stroke-width="2.2" opacity="0.16" />
            <line x1="26" y1="54" x2="98" y2="48" stroke="currentColor" stroke-width="1.8" opacity="0.12" />
            <circle cx="26" cy="54" r="9" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.2" />
            <circle cx="26" cy="54" r="3.5" fill="currentColor" opacity="0.22" />
            <circle cx="62" cy="24" r="11" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.22" />
            <circle cx="62" cy="24" r="4.5" fill="currentColor" opacity="0.24" />
            <circle cx="98" cy="48" r="8" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.2" />
            <circle cx="98" cy="48" r="3.5" fill="currentColor" opacity="0.22" />
          </svg>
          <div class="home-friends-head">
            <div class="row" style={{ gap: '0.55rem', alignItems: 'center', minWidth: 0 }}>
              <span class="friends-icon-badge"><IconUsers size={19} /></span>
              <div class="row" style={{ gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
                <strong style={{ fontSize: '0.98rem', lineHeight: 1.15 }}>Friends</strong>
                {profile.friends.length > 0 && (
                  <span class="muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
                    ({profile.friends.length})
                  </span>
                )}
              </div>
              <button
                type="button"
                class={`friends-search-toggle ${showHomeFriendSearch ? 'is-active' : ''}`}
                aria-label="Search friends"
                aria-expanded={showHomeFriendSearch}
                title="Search friends"
                onClick={() => {
                  setShowHomeFriendSearch((v) => {
                    if (v) setHomeFriendSearch('');
                    return !v;
                  });
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </div>
            <button type="button" class="btn btn-sm btn-primary" onClick={() => setModal('friends')}>
              + Add
            </button>
          </div>

          <div class="friends-legend-bar" aria-label="Friend status legend">
            <span class="friends-legend-item">
              <span class="online-dot online" /> Active
            </span>
            <span class="friends-legend-item">
              <span class="online-dot busy" /> In Game
            </span>
            <span class="friends-legend-item">
              <span class="online-dot offline" /> Offline
            </span>
          </div>

          {showHomeFriendSearch && (
            <div class="friends-search-bar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                class="friends-search-input"
                aria-label="Search friends"
                placeholder={profile.friends.length > 0 ? `Search ${profile.friends.length} friends...` : 'Search friends...'}
                autoFocus
                value={homeFriendSearch}
                onInput={(e) => setHomeFriendSearch((e.target as HTMLInputElement).value)}
              />
              {homeFriendSearch && (
                <button
                  type="button"
                  class="friends-search-clear"
                  aria-label="Clear friend search"
                  onClick={() => setHomeFriendSearch('')}
                >
                  ✕
                </button>
              )}
            </div>
          )}

          {profile.friends.length > 0 && (() => {
            const q = homeFriendSearch.trim().toLowerCase();
            const getStatus = (f: SavedFriend) => friendPresence[f.playerId] ?? friendPresence[f.pairSecret];
            // Online & In Game are treated as the same online tier (alphabetical), followed by Offline (alphabetical)
            const statusRank = (f: SavedFriend): number => (getStatus(f)?.online ? 0 : 1);
            const filtered = profile.friends
              .filter((f) => !q || f.nickname.toLowerCase().includes(q) || f.playerId.toLowerCase().includes(q))
              .sort((a, b) => statusRank(a) - statusRank(b) || a.nickname.localeCompare(b.nickname, undefined, { sensitivity: 'base' }));

            return (
              <div class="col" style={{ gap: '0.5rem', width: '100%' }}>

                {filtered.length === 0 ? (
                  <span class="muted" style={{ fontSize: '0.78rem', textAlign: 'center', padding: '0.5rem 0' }}>
                    No friends match &ldquo;{homeFriendSearch.trim()}&rdquo;.
                  </span>
                ) : (
                  <div class="home-friends-list">
                    {filtered.map((f, idx) => {
                      const info = getStatus(f);
                      const isOnline = Boolean(info?.online);
                      const isInGame = isOnline && (info?.status === 'in_game' || info?.status === 'in_lobby');
                      const stateKey = !isOnline ? 'offline' : isInGame ? 'busy' : 'online';
                      const stateLabel = !isOnline
                        ? 'Offline'
                        : info?.status === 'in_game'
                          ? 'In Game'
                          : info?.status === 'in_lobby'
                            ? 'In Lobby'
                            : 'Active';
                      const invited = Boolean(homeInvitedIds[f.playerId]);
                      return (
                        <div key={f.playerId} class={`home-friend-row is-${stateKey}`}>
                          <div class="row" style={{ gap: '0.55rem', alignItems: 'center', minWidth: 0 }}>
                            <div class="friend-avatar-wrap">
                              <PortraitAvatar avatarKey={f.avatar} seedIndex={idx + 1} size={34} />
                              <span class={`online-dot ${stateKey} friend-status-pin`} />
                            </div>
                            <div class="col" style={{ gap: '2px', minWidth: 0 }}>
                              <strong class="friend-name">{f.nickname}</strong>
                              <span class={`friend-status-pill is-${stateKey}`}>
                                <span class={`online-dot ${stateKey}`} />
                                {stateLabel}
                              </span>
                            </div>
                          </div>
                          <div class="row" style={{ gap: '0.3rem', flexShrink: 0, alignItems: 'center' }}>
                            {isOnline && !isInGame && (
                              <button
                                type="button"
                                class={`btn btn-sm ${invited ? '' : 'btn-primary'}`}
                                disabled={invited}
                                onClick={() => {
                                  setHomeInvitedIds((prev) => ({ ...prev, [f.playerId]: true }));
                                  void handleInviteFriend(f);
                                  setTimeout(() => {
                                    setHomeInvitedIds((prev) => ({ ...prev, [f.playerId]: false }));
                                  }, 4000);
                                }}
                              >
                                {invited ? 'Invited ✓' : 'Play'}
                              </button>
                            )}
                            <div
                              class="friend-menu-wrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                class={`btn btn-ghost btn-sm friend-menu-trigger ${openFriendMenuId === f.playerId ? 'is-open' : ''}`}
                                aria-label={`More options for ${f.nickname}`}
                                aria-haspopup="menu"
                                aria-expanded={openFriendMenuId === f.playerId}
                                title="Friend options"
                                onClick={() =>
                                  setOpenFriendMenuId((prev) => (prev === f.playerId ? null : f.playerId))
                                }
                              >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                  <circle cx="12" cy="5" r="2.2" />
                                  <circle cx="12" cy="12" r="2.2" />
                                  <circle cx="12" cy="19" r="2.2" />
                                </svg>
                              </button>
                              {openFriendMenuId === f.playerId && (
                                <div
                                  class={`friend-row-menu ${idx === filtered.length - 1 && filtered.length > 1 ? 'is-up' : ''}`}
                                  role="menu"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    class="friend-row-menu-item is-danger"
                                    onClick={() => {
                                      setOpenFriendMenuId(null);
                                      handleRemoveFriend(f);
                                    }}
                                  >
                                    Unfriend
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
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

      {modal === 'notifications' && (
        <NotificationsModal
          cloudUser={cloudUser}
          friendRequests={friendRequests}
          incomingInvite={incomingInvite}
          onRespondFriendRequest={async (fromUserId, decision) => {
            if (!cloudRef.current) return;
            const res = await cloudRef.current.respondToFriendRequest(fromUserId, decision);
            if (!res.ok) {
              setNotice(res.error);
            }
          }}
          onAcceptInvite={() => {
            if (!incomingInvite) return;
            const inv = incomingInvite;
            setIncomingInvite(null);
            if (inv.source === 'cloud' && inv.id) {
              void cloudRef.current?.respondToInvite(inv.id, 'accepted');
            }
            if (lobbyRef.current && lobbyRef.current.roomCode.toUpperCase() === inv.roomCode.toUpperCase()) {
              setNotice(`You are already in table ${inv.roomCode}.`);
              return;
            }
            setRoomInput(inv.roomCode);
            void joinOnlineTable(inv.roomCode);
          }}
          onDeclineInvite={() => {
            if (!incomingInvite) return;
            if (incomingInvite.source === 'cloud' && incomingInvite.id) {
              void cloudRef.current?.respondToInvite(incomingInvite.id, 'rejected');
            }
            setIncomingInvite(null);
          }}
          onOpenProfile={() => setModal('profile')}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'settings' && (
        <SettingsModal
          lang={prefs.lang}
          soundOn={prefs.soundOn}
          profile={profile}
          onToggleLang={() => setPrefs((p) => ({ ...p, lang: p.lang === 'en' ? 'bn' : 'en' }))}
          onToggleSound={() =>
            setPrefs((p) => {
              const nextOn = !p.soundOn;
              if (nextOn) {
                preloadCardSfx();
                playBidTap(true);
              }
              return { ...p, soundOn: nextOn, soundUserSet: true };
            })
          }
          onUpdateProfile={setProfile}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'lan' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <div class="row" style={{ gap: '0.5rem', alignItems: 'center' }}>
                <IconWifi size={18} />
                <h3 class="modal-title">Join Local Table</h3>
              </div>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setModal('none')}>
                <IconClose size={16} />
              </button>
            </div>

            <div class="col" style={{ gap: '0.7rem' }}>
              <div class="offline-card col" style={{ gap: '0.55rem' }}>
                <div class="row-between">
                  <strong style={{ fontSize: '0.9rem' }}>Nearby Wi-Fi Tables</strong>
                  <button type="button" class="btn btn-sm" onClick={() => void scanAndroidLanRooms()}>
                    Rescan
                  </button>
                </div>

                {lanRooms.length > 0 ? (
                  <div class="col" style={{ gap: '0.42rem' }}>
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
                ) : (
                  <span class="muted" style={{ fontSize: '0.8rem', lineHeight: 1.4 }}>
                    {offlineStatus || 'Connect to the host’s Wi-Fi or hotspot — nearby tables appear here automatically.'}
                  </span>
                )}
              </div>

              {/* Fallback when mDNS discovery is blocked or host isn't listed */}
              <div class="offline-card col" style={{ gap: '0.5rem' }}>
                <strong style={{ fontSize: '0.84rem' }}>Table not showing up?</strong>
                <div class="join-code-row">
                  <input
                    class="input"
                    style={{ flex: 1 }}
                    placeholder={t.roomCodePlaceholder}
                    value={roomInput}
                    onInput={(e) => setRoomInput((e.target as HTMLInputElement).value)}
                  />
                  <button
                    type="button"
                    class="btn btn-primary join-submit-btn"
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
                  style={{ width: '100%' }}
                  onClick={() => {
                    setModal('none');
                    setQrScanTarget('room');
                  }}
                >
                  <IconQr size={14} /> Scan Room QR
                </button>
              </div>
            </div>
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
                <div class="join-code-row">
                  <input
                    class="input"
                    style={{ flex: 1 }}
                    placeholder={t.roomCodePlaceholder}
                    value={roomInput}
                    onInput={(e) => setRoomInput((e.target as HTMLInputElement).value)}
                  />
                  <button
                    type="button"
                    class="btn btn-primary join-submit-btn"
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
            <button
              type="button"
              class="btn btn-sm loading-cancel-btn"
              onClick={() => cleanupSession(true)}
            >
              Cancel
            </button>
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
