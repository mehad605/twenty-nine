import { render, type JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useGameController, type LabLang } from '@lab/shared/useGameController';
import type { Card, Seat, Suit, Team } from '@twenty9/engine';

const SUIT_SYMBOL: Record<Suit, string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣'
};

const SUIT_NAME: Record<LabLang, Record<Suit, string>> = {
  en: { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' },
  bn: { S: 'ইসকাপন', H: 'হরতন', D: 'রুইতন', C: 'চিড়িতন' }
};

const HERO_CARDS: readonly Card[] = [
  { id: 'JS', suit: 'S', rank: 'J' },
  { id: '9H', suit: 'H', rank: '9' },
  { id: 'AD', suit: 'D', rank: 'A' },
  { id: '10C', suit: 'C', rank: '10' }
];

const AVATAR_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const;

const EMOTES = ['🔥 Nice!', '👏 Well played!', '😎 Easy!', '😱 No way!', '🤝 Partner!', '⚡ Go!'];

const COPY = {
  en: {
    brandSub: 'Party Card Arena',
    heroBadge: '4-Player Trick Magic',
    heroTitleTop: 'TWENTY-NINE',
    heroTitleBot: '29 POP!',
    heroDesc: 'Fast bids, sneaky hidden trump, doubled stakes & big K+Q pair bursts. Ready to play?',
    playNow: 'Play vs Bots',
    howToPlay: 'Rules',
    settings: 'Settings',
    modeBots: 'Solo Bots',
    modeBotsDesc: 'Instant arcade table',
    modeOnline: 'Host Online',
    modeOnlineDesc: 'Invite via room code',
    modeLan: 'Local Wi-Fi',
    modeLanDesc: 'Zero-data room play',
    modeJoin: 'Join Room',
    joinPlaceholder: 'CODE e.g. DHK-29A',
    joinGo: 'GO',
    profileTitle: 'Your Sticker Profile',
    nicknameLabel: 'Nickname',
    friendsTitle: 'Squad Friends',
    backHome: 'Home',
    copyCode: 'Copy',
    copied: 'Copied!',
    locked: 'Locked',
    unlocked: 'Open',
    teamA: 'Team A',
    teamB: 'Team B',
    moveHere: 'Sit Here',
    youTag: 'YOU',
    hostTag: 'HOST',
    botTag: 'BOT',
    rulesTitle: 'House Rules',
    startMatch: 'START MATCH!',
    hand: 'Hand',
    bid: 'Bid',
    target: 'Tgt',
    trumpHidden: 'Trump ?',
    yourBid: 'Your Bid:',
    pass: 'PASS',
    chooseTrump: 'Pick Hidden Trump:',
    seventhCard: '7th Card',
    double: 'DOUBLE ×2',
    redouble: 'REDOUBLE ×4',
    singleHand: 'SINGLE HAND',
    keepPlaying: 'NO / PLAY',
    revealTrump: 'REVEAL TRUMP',
    declarePair: 'PAIR K+Q',
    waitingFor: 'Waiting for',
    lastTrick: 'Last Trick',
    eventLog: 'Log',
    emotes: 'Emotes',
    contractMade: 'CONTRACT MADE!',
    contractFailed: 'DEFENDERS WIN!',
    redeal: 'REDEAL!',
    nextHand: 'NEXT HAND',
    matchOver: 'MATCH WINNER!',
    rematch: 'REMATCH',
    close: 'Close',
    langLabel: 'Language',
    soundLabel: 'Sound FX',
    vibrateLabel: 'Vibration',
    fourColorLabel: '4-Color Suits',
    pts: 'PTS',
    defPts: 'Def Pts',
    bidPts: 'Bid Pts',
    delta: 'Delta',
    online: 'Online',
    in_game: 'In Game',
    offline: 'Offline'
  },
  bn: {
    brandSub: 'পার্টি কার্ড এরিনা',
    heroBadge: '৪ জনের তাসের খেলা',
    heroTitleTop: 'টোয়েন্টি-নাইন',
    heroTitleBot: '২৯ পপ!',
    heroDesc: 'ঝটপট বিড, লুকানো ট্রাম্প, ডাবল বাজি আর K+Q পেয়ারের আনন্দ! খেলতে তৈরি?',
    playNow: 'বটের সাথে খেলো',
    howToPlay: 'নিয়ম',
    settings: 'সেটিংস',
    modeBots: 'বট টেবিল',
    modeBotsDesc: 'সাথে সাথে শুরু',
    modeOnline: 'অনলাইন হোস্ট',
    modeOnlineDesc: 'রুম কোডে আমন্ত্রণ',
    modeLan: 'লোকাল ওয়াই-ফাই',
    modeLanDesc: 'ইন্টারনেট ছাড়া খেলো',
    modeJoin: 'রুমে যোগ দাও',
    joinPlaceholder: 'কোড যেমন DHK-29A',
    joinGo: 'যাও',
    profileTitle: 'তোমার স্টিকার প্রোফাইল',
    nicknameLabel: 'ডাকনাম',
    friendsTitle: 'বন্ধু স্কোয়াড',
    backHome: 'হোম',
    copyCode: 'কপি',
    copied: 'কপি হয়েছে!',
    locked: 'লক করা',
    unlocked: 'খোলা',
    teamA: 'টিম A',
    teamB: 'টিম B',
    moveHere: 'এখানে বসো',
    youTag: 'তুমি',
    hostTag: 'হোস্ট',
    botTag: 'বট',
    rulesTitle: 'খেলার নিয়ম',
    startMatch: 'ম্যাচ শুরু করো!',
    hand: 'হাত',
    bid: 'বিড',
    target: 'লক্ষ্য',
    trumpHidden: 'ট্রাম্প ?',
    yourBid: 'তোমার বিড:',
    pass: 'পাস',
    chooseTrump: 'গোপন ট্রাম্প বাছো:',
    seventhCard: '৭ম তাস',
    double: 'ডাবল ×২',
    redouble: 'রিডাবল ×৪',
    singleHand: 'সিঙ্গেল হ্যান্ড',
    keepPlaying: 'না / খেলো',
    revealTrump: 'ট্রাম্প দেখাও',
    declarePair: 'পেয়ার K+Q',
    waitingFor: 'অপেক্ষায়:',
    lastTrick: 'শেষ চাল',
    eventLog: 'লগ',
    emotes: 'ইমোট',
    contractMade: 'বিডার জয়ী!',
    contractFailed: 'ডিফেন্ডার জয়ী!',
    redeal: 'রিডিল!',
    nextHand: 'পরের হাত',
    matchOver: 'ম্যাচ বিজয়ী!',
    rematch: 'আবার খেলো',
    close: 'বন্ধ',
    langLabel: 'ভাষা',
    soundLabel: 'সাউন্ড',
    vibrateLabel: 'ভাইব্রেশন',
    fourColorLabel: '৪-রঙের স্যুট',
    pts: 'পয়েন্ট',
    defPts: 'বিপক্ষ',
    bidPts: 'বিডার',
    delta: 'স্কোর',
    online: 'অনলাইন',
    in_game: 'খেলছে',
    offline: 'অফলাইন'
  }
} as const;

/* ---------- Sticker Mascot SVG Avatars ---------- */

function StickerAvatar({ avatarKey, size = 48 }: { avatarKey: string; size?: number }) {
  const configs: Record<string, { bg: string; renderFace: () => JSX.Element }> = {
    p1: {
      bg: '#FFB703',
      renderFace: () => (
        <g>
          <circle cx="15" cy="14" r="7" fill="#FF6B2C" stroke="#15192B" stroke-width="3" />
          <circle cx="49" cy="14" r="7" fill="#FF6B2C" stroke="#15192B" stroke-width="3" />
          <circle cx="32" cy="34" r="19" fill="#FF8C42" stroke="#15192B" stroke-width="3" />
          <circle cx="25" cy="31" r="3.5" fill="#15192B" />
          <circle cx="39" cy="31" r="3.5" fill="#15192B" />
          <circle cx="26.2" cy="29.8" r="1.2" fill="#FFF" />
          <circle cx="40.2" cy="29.8" r="1.2" fill="#FFF" />
          <path d="M26 40 Q32 46 38 40" fill="none" stroke="#15192B" stroke-width="3" stroke-linecap="round" />
          <polygon points="32,34 29,37 35,37" fill="#15192B" />
        </g>
      )
    },
    p2: {
      bg: '#3BE39E',
      renderFace: () => (
        <g>
          <rect x="14" y="20" width="36" height="27" rx="12" fill="#FFF7E8" stroke="#15192B" stroke-width="3" />
          <rect x="20" y="13" width="24" height="10" rx="5" fill="#FF3E7F" stroke="#15192B" stroke-width="3" />
          <circle cx="25" cy="32" r="3.5" fill="#15192B" />
          <circle cx="39" cy="32" r="3.5" fill="#15192B" />
          <path d="M27 39 Q32 43 37 39" fill="none" stroke="#15192B" stroke-width="3" stroke-linecap="round" />
          <circle cx="19" cy="37" r="3" fill="#FF8FB1" />
          <circle cx="45" cy="37" r="3" fill="#FF8FB1" />
        </g>
      )
    },
    p3: {
      bg: '#7C4DFF',
      renderFace: () => (
        <g>
          <circle cx="32" cy="35" r="18" fill="#FFD13B" stroke="#15192B" stroke-width="3" />
          <rect x="16" y="26" width="14" height="10" rx="4" fill="#15192B" />
          <rect x="34" y="26" width="14" height="10" rx="4" fill="#15192B" />
          <line x1="30" y1="30" x2="34" y2="30" stroke="#15192B" stroke-width="3" />
          <line x1="19" y1="28" x2="23" y2="33" stroke="#FFF" stroke-width="1.8" stroke-linecap="round" />
          <line x1="37" y1="28" x2="41" y2="33" stroke="#FFF" stroke-width="1.8" stroke-linecap="round" />
          <path d="M25 42 Q32 47 39 41" fill="none" stroke="#15192B" stroke-width="3" stroke-linecap="round" />
        </g>
      )
    },
    p4: {
      bg: '#FF3E7F',
      renderFace: () => (
        <g>
          <polygon points="32,8 37,20 50,21 40,30 43,43 32,36 21,43 24,30 14,21 27,20" fill="#FFD13B" stroke="#15192B" stroke-width="2.5" stroke-linejoin="round" />
          <circle cx="27" cy="27" r="2.8" fill="#15192B" />
          <circle cx="37" cy="27" r="2.8" fill="#15192B" />
          <path d="M28 33 Q32 37 36 33" fill="none" stroke="#15192B" stroke-width="2.6" stroke-linecap="round" />
        </g>
      )
    },
    p5: {
      bg: '#38BDF8',
      renderFace: () => (
        <g>
          <ellipse cx="32" cy="36" rx="18" ry="15" fill="#FFF7E8" stroke="#15192B" stroke-width="3" />
          <polygon points="18,22 24,12 32,20 40,12 46,22" fill="#FF6B2C" stroke="#15192B" stroke-width="2.6" stroke-linejoin="round" />
          <circle cx="25" cy="34" r="3.2" fill="#15192B" />
          <circle cx="39" cy="34" r="3.2" fill="#15192B" />
          <path d="M28 41 Q32 45 36 41" fill="none" stroke="#15192B" stroke-width="2.8" stroke-linecap="round" />
        </g>
      )
    },
    p6: {
      bg: '#FFF7E8',
      renderFace: () => (
        <g>
          <circle cx="32" cy="33" r="19" fill="#FF6B2C" stroke="#15192B" stroke-width="3" />
          <polygon points="32,16 39,28 32,39 25,28" fill="#FFD13B" stroke="#15192B" stroke-width="2.4" />
          <circle cx="27" cy="30" r="2.6" fill="#15192B" />
          <circle cx="37" cy="30" r="2.6" fill="#15192B" />
          <path d="M26 42 Q32 46 38 42" fill="none" stroke="#15192B" stroke-width="2.8" stroke-linecap="round" />
        </g>
      )
    }
  };

  const entry = configs[avatarKey] ?? configs.p1!;
  return (
    <div class="ap-avatar" style={{ width: `${size}px`, height: `${size}px`, background: entry.bg }}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        {entry.renderFace()}
      </svg>
    </div>
  );
}

/* ---------- Crisp Icons ---------- */

function IconBot() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <rect x="4" y="8" width="16" height="12" rx="4" />
      <path d="M12 8V4" />
      <circle cx="12" cy="3" r="1.5" fill="currentColor" />
      <circle cx="9" cy="14" r="1.4" fill="currentColor" />
      <circle cx="15" cy="14" r="1.4" fill="currentColor" />
    </svg>
  );
}

function IconGlobe() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a13 13 0 0 1 0 18a13 13 0 0 1 0-18" />
    </svg>
  );
}

function IconWifi() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 12.5a11 11 0 0 1 14 0" />
      <path d="M8.5 16a6 6 0 0 1 7 0" />
      <path d="M2 9a15 15 0 0 1 20 0" />
      <circle cx="12" cy="19.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

function IconTicket() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4z" />
      <path d="M12 7v10" />
    </svg>
  );
}

/* ---------- Playing Card ---------- */

function PlayingCard({
  card,
  points,
  size = 'hand',
  playable = false,
  dimmed = false,
  isSeventhHidden = false,
  onClick
}: {
  card: Card;
  points: number;
  size?: 'sm' | 'md' | 'lg' | 'hand';
  playable?: boolean;
  dimmed?: boolean;
  isSeventhHidden?: boolean;
  onClick?: () => void;
}) {
  const sym = SUIT_SYMBOL[card.suit];
  const isCourt = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  const cls = [
    'ap-card',
    `suit-${card.suit}`,
    `size-${size}`,
    playable ? 'is-playable' : '',
    dimmed ? 'is-dimmed' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      class={cls}
      onClick={onClick}
      disabled={!onClick}
      aria-label={`${card.rank} of ${SUIT_NAME.en[card.suit]}`}
    >
      {isSeventhHidden && <span class="ap-card-seventh-badge">7TH</span>}
      {points > 0 && <span class="ap-card-pts-badge">+{points}</span>}

      <div class="ap-card-corner top">
        <span class="ap-card-rank">{card.rank}</span>
        <span class="ap-card-pip-sm">{sym}</span>
      </div>

      <div class="ap-card-center">
        <span class="ap-card-pip-lg">{sym}</span>
        {isCourt && size !== 'sm' && <span class="ap-card-court-tag">{card.rank}</span>}
      </div>

      <div class="ap-card-corner bottom">
        <span class="ap-card-rank">{card.rank}</span>
        <span class="ap-card-pip-sm">{sym}</span>
      </div>
    </button>
  );
}

/* ---------- Toggle Switch ---------- */

function Toggle({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      class={`ap-toggle ${checked ? 'on' : ''}`}
      onClick={onToggle}
      role="switch"
      aria-checked={checked}
      aria-label={label}
    >
      <span class="ap-toggle-knob" />
    </button>
  );
}

/* ---------- Confetti Burst (Match Winner) ---------- */

function ConfettiBurst() {
  const colors = ['#FF6B2C', '#FFD13B', '#18C27C', '#FF3E7F', '#7C4DFF', '#FFF7E8'];
  return (
    <div class="ap-confetti" aria-hidden="true">
      {Array.from({ length: 24 }).map((_, i) => (
        <span
          key={i}
          class="ap-confetti-bit"
          style={{
            left: `${(i * 4.3 + 2) % 98}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 8) * 0.22}s`,
            animationDuration: `${2.1 + (i % 5) * 0.35}s`
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Main App ---------- */

export function VariantApp() {
  const ctrl = useGameController('Rafi');
  const t = COPY[ctrl.lang];

  const [joinInput, setJoinInput] = useState('');
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showLastTrick, setShowLastTrick] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showEmotes, setShowEmotes] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [trumpBurstSuit, setTrumpBurstSuit] = useState<Suit | null>(null);

  const prevRevealedRef = useRef<boolean>(false);
  const burstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2000);
  };

  // Detect trump reveal transition to fire celebratory center burst
  const hand = ctrl.view?.hand ?? null;
  useEffect(() => {
    const isRev = Boolean(hand?.trumpRevealed);
    const suit = hand?.visibleTrumpSuit ?? null;
    if (isRev && !prevRevealedRef.current && suit) {
      setTrumpBurstSuit(suit);
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
      burstTimerRef.current = setTimeout(() => {
        setTrumpBurstSuit(null);
        burstTimerRef.current = null;
      }, 1550);
    }
    prevRevealedRef.current = isRev;
  }, [hand?.trumpRevealed, hand?.visibleTrumpSuit, hand?.handNumber]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    };
  }, []);

  const handleCopyCode = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(ctrl.roomCode).catch(() => undefined);
    }
    setCopied(true);
    showToast(`${t.copied} ${ctrl.roomCode}`);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleJoinSubmit = (e: Event) => {
    e.preventDefault();
    ctrl.joinLobby(joinInput);
    setJoinInput('');
  };

  const seatPosOf = (seat: Seat): 'south' | 'west' | 'north' | 'east' => {
    if (seat === ctrl.mySeat) return 'south';
    if (seat === ctrl.partnerSeat) return 'north';
    if (seat === ctrl.leftSeat) return 'west';
    return 'east';
  };

  const rootCls = [
    'ap-root',
    ctrl.fourColor ? 'four-color' : '',
    ctrl.lang === 'bn' ? 'lang-bn' : ''
  ]
    .filter(Boolean)
    .join(' ');

  /* ---------------- HOME SCREEN ---------------- */
  const renderHome = () => (
    <div class="ap-home">
      <header class="ap-home-topbar">
        <div class="ap-logo">
          <div class="ap-logo-badge">
            <span class="ap-logo-num">29</span>
          </div>
          <div class="ap-logo-text">
            <span class="ap-logo-title">Arcade Pop</span>
            <span class="ap-logo-sub">{t.brandSub}</span>
          </div>
        </div>

        <div class="ap-topbar-actions">
          <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={() => setShowRulesModal(true)}>
            ? {t.howToPlay}
          </button>
          <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={ctrl.toggleLang}>
            {ctrl.lang === 'en' ? 'বাংলা' : 'EN'}
          </button>
          <button type="button" class="ap-btn ap-btn-sm ap-btn-lemon" onClick={() => setShowSettingsModal(true)}>
            ⚙ {t.settings}
          </button>
        </div>
      </header>

      <main class="ap-bento">
        {/* Hero Card Stack Tile */}
        <section class="ap-hero">
          <div class="ap-hero-copy">
            <span class="ap-pill-tag">⚡ {t.heroBadge}</span>
            <h1>
              {t.heroTitleTop} <br />
              <span>{t.heroTitleBot}</span>
            </h1>
            <p>{t.heroDesc}</p>
            <button type="button" class="ap-btn ap-btn-primary ap-hero-cta" onClick={ctrl.startBotsMatch}>
              ▶ {t.playNow}
            </button>
          </div>

          <div class="ap-hero-stack" aria-hidden="true">
            {HERO_CARDS.map((card, i) => (
              <div class={`ap-hero-card-slot c${i + 1}`} key={card.id}>
                <PlayingCard card={card} points={ctrl.pointsOf(card)} size="lg" />
              </div>
            ))}
            <span class="ap-hero-sticker">J=3 • 9=2 • A=1</span>
          </div>
        </section>

        {/* One-Tap Mode Tiles */}
        <section class="ap-modes">
          <button type="button" class="ap-mode-tile tile-bots" onClick={ctrl.startBotsMatch}>
            <span class="ap-mode-icon"><IconBot /></span>
            <div>
              <div class="ap-mode-title">{t.modeBots}</div>
              <div class="ap-mode-desc">{t.modeBotsDesc}</div>
            </div>
          </button>

          <button type="button" class="ap-mode-tile tile-online" onClick={() => ctrl.createLobby('online')}>
            <span class="ap-mode-icon"><IconGlobe /></span>
            <div>
              <div class="ap-mode-title">{t.modeOnline}</div>
              <div class="ap-mode-desc">{t.modeOnlineDesc}</div>
            </div>
          </button>

          <button type="button" class="ap-mode-tile tile-lan" onClick={() => ctrl.createLobby('lan')}>
            <span class="ap-mode-icon"><IconWifi /></span>
            <div>
              <div class="ap-mode-title">{t.modeLan}</div>
              <div class="ap-mode-desc">{t.modeLanDesc}</div>
            </div>
          </button>

          <div class="ap-mode-tile tile-join">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span class="ap-mode-icon"><IconTicket /></span>
              <div class="ap-mode-title">{t.modeJoin}</div>
            </div>
            <form class="ap-join-form" onSubmit={handleJoinSubmit}>
              <input
                type="text"
                class="ap-input"
                placeholder={t.joinPlaceholder}
                value={joinInput}
                onInput={(e) => setJoinInput((e.currentTarget as HTMLInputElement).value)}
              />
              <button type="submit" class="ap-btn ap-btn-sm ap-btn-primary">
                {t.joinGo}
              </button>
            </form>
          </div>
        </section>

        {/* Profile Sticker Strip */}
        <section class="ap-sticker-panel ap-profile-tile">
          <div class="ap-section-head">
            <h2 class="ap-section-title">★ {t.profileTitle}</h2>
            <span class="ap-mini-badge you">{ctrl.nickname || 'Player'}</span>
          </div>

          <div class="ap-profile-row">
            <StickerAvatar avatarKey={ctrl.avatarKey} size={58} />
            <div class="ap-profile-input-wrap">
              <label class="ap-label" for="ap-nick-input">{t.nicknameLabel}</label>
              <input
                id="ap-nick-input"
                type="text"
                class="ap-input"
                maxLength={18}
                value={ctrl.nickname}
                onInput={(e) => ctrl.setNickname((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
          </div>

          <div class="ap-avatar-strip">
            {AVATAR_KEYS.map((key) => {
              const active = ctrl.avatarKey === key;
              return (
                <button
                  type="button"
                  key={key}
                  class={`ap-avatar-pick ${active ? 'active' : ''}`}
                  onClick={() => ctrl.setAvatarKey(key)}
                  aria-label={`Choose avatar ${key}`}
                >
                  <StickerAvatar avatarKey={key} size={46} />
                  {active && <span class="ap-check">✓</span>}
                </button>
              );
            })}
          </div>
        </section>

        {/* Friends Squad Tile */}
        <section class="ap-sticker-panel ap-friends-tile">
          <div class="ap-section-head">
            <h2 class="ap-section-title">👥 {t.friendsTitle}</h2>
            <span class="ap-rating-pill">{ctrl.friends.filter((f) => f.status === 'online').length} {t.online}</span>
          </div>

          <div class="ap-friends-list">
            {ctrl.friends.map((fr) => (
              <div class="ap-friend-row" key={fr.id}>
                <div class="ap-friend-info">
                  <span class={`ap-status-dot ${fr.status}`} />
                  <span class="ap-friend-name">{fr.name}</span>
                </div>
                <div class="ap-friend-meta">
                  <span class="ap-rating-pill">★ {fr.rating}</span>
                  {fr.status === 'online' ? (
                    <button
                      type="button"
                      class="ap-btn ap-btn-sm ap-btn-mint"
                      onClick={() => {
                        showToast(`Invited ${fr.name}!`);
                        ctrl.createLobby('online');
                      }}
                    >
                      Invite
                    </button>
                  ) : (
                    <span class="ap-mini-badge">{t[fr.status]}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );

  /* ---------------- LOBBY SCREEN ---------------- */
  const renderLobby = () => {
    const team0Seats = ctrl.seats.filter((s) => ctrl.teamOfSeat(s.seat) === 0);
    const team1Seats = ctrl.seats.filter((s) => ctrl.teamOfSeat(s.seat) === 1);

    const renderTeamBox = (team: Team, list: typeof ctrl.seats) => (
      <div class="ap-team-box">
        <div class={`ap-team-banner team-${team}`}>
          <span>{team === 0 ? t.teamA : t.teamB}</span>
          <span>Seats {team === 0 ? '1 & 3' : '2 & 4'}</span>
        </div>
        <div class="ap-team-seats">
          {list.map((sp) => {
            const isMe = sp.seat === ctrl.mySeat;
            return (
              <button
                type="button"
                key={sp.seat}
                class={`ap-seat-card ${isMe ? 'is-me' : ''}`}
                onClick={() => !isMe && ctrl.moveToSeat(sp.seat)}
              >
                <StickerAvatar avatarKey={sp.avatarKey} size={56} />
                <div class="ap-seat-card-name">{sp.name}</div>
                <div class="ap-seat-badges">
                  {isMe && <span class="ap-mini-badge you">{t.youTag}</span>}
                  {sp.isHost && <span class="ap-mini-badge host">{t.hostTag}</span>}
                  {sp.isBot && <span class="ap-mini-badge bot">{t.botTag}</span>}
                  {!isMe && <span class="ap-mini-badge">{t.moveHere}</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );

    return (
      <div class="ap-lobby">
        <header class="ap-lobby-bar">
          <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={ctrl.leaveToHome}>
            ← {t.backHome}
          </button>

          <div class="ap-room-ticket">
            <span class="ap-mode-chip">{ctrl.mode === 'lan' ? 'WI-FI' : 'ONLINE'}</span>
            <span class="ap-room-code">{ctrl.roomCode}</span>
            <button type="button" class="ap-btn ap-btn-sm ap-btn-lemon" onClick={handleCopyCode}>
              {copied ? t.copied : t.copyCode}
            </button>
          </div>

          <button
            type="button"
            class={`ap-btn ap-btn-sm ${ctrl.locked ? 'ap-btn-berry' : 'ap-btn-cream'}`}
            onClick={() => ctrl.setLocked(!ctrl.locked)}
          >
            {ctrl.locked ? `🔒 ${t.locked}` : `🔓 ${t.unlocked}`}
          </button>
        </header>

        <div class="ap-lobby-grid">
          <div class="ap-teams-wrap">
            {renderTeamBox(0, team0Seats)}
            {renderTeamBox(1, team1Seats)}
          </div>

          <aside class="ap-sticker-panel ap-rules-card">
            <h2 class="ap-section-title">⚙ {t.rulesTitle}</h2>

            <div class="ap-rule-row">
              <span class="ap-rule-label">Min Bid</span>
              <div class="ap-seg">
                {([15, 16] as const).map((n) => (
                  <button
                    type="button"
                    key={n}
                    class={ctrl.rules.minBid === n ? 'active' : ''}
                    onClick={() => ctrl.updateRules({ minBid: n })}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">Direction</span>
              <div class="ap-seg">
                {(['CCW', 'CW'] as const).map((dir) => (
                  <button
                    type="button"
                    key={dir}
                    class={ctrl.rules.direction === dir ? 'active' : ''}
                    onClick={() => ctrl.updateRules({ direction: dir })}
                  >
                    {dir}
                  </button>
                ))}
              </div>
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">Turn Timer</span>
              <div class="ap-seg">
                {([0, 20, 30, 45] as const).map((sec) => (
                  <button
                    type="button"
                    key={sec}
                    class={ctrl.rules.turnTimerSeconds === sec ? 'active' : ''}
                    onClick={() => ctrl.updateRules({ turnTimerSeconds: sec })}
                  >
                    {sec === 0 ? 'Off' : `${sec}s`}
                  </button>
                ))}
              </div>
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">Target Score</span>
              <div class="ap-seg">
                {[4, 6, 8].map((sc) => (
                  <button
                    type="button"
                    key={sc}
                    class={ctrl.rules.matchTargetScore === sc ? 'active' : ''}
                    onClick={() => ctrl.updateRules({ matchTargetScore: sc })}
                  >
                    ±{sc}
                  </button>
                ))}
              </div>
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">7th-Card Trump</span>
              <Toggle
                checked={ctrl.rules.allowSeventhCardTrump}
                onToggle={() => ctrl.updateRules({ allowSeventhCardTrump: !ctrl.rules.allowSeventhCardTrump })}
                label="Toggle 7th card trump"
              />
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">Single Hand</span>
              <Toggle
                checked={ctrl.rules.allowSingleHand}
                onToggle={() => ctrl.updateRules({ allowSingleHand: !ctrl.rules.allowSingleHand })}
                label="Toggle single hand"
              />
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">Double / Redouble</span>
              <Toggle
                checked={ctrl.rules.allowDoubleRedouble}
                onToggle={() => ctrl.updateRules({ allowDoubleRedouble: !ctrl.rules.allowDoubleRedouble })}
                label="Toggle double and redouble"
              />
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">Last Trick +1</span>
              <Toggle
                checked={ctrl.rules.lastTrickBonus}
                onToggle={() => ctrl.updateRules({ lastTrickBonus: !ctrl.rules.lastTrickBonus })}
                label="Toggle last trick bonus"
              />
            </div>
          </aside>
        </div>

        <div class="ap-lobby-footer">
          <button type="button" class="ap-btn ap-btn-primary ap-lobby-start" onClick={ctrl.startMatchFromLobby}>
            🚀 {t.startMatch}
          </button>
        </div>
      </div>
    );
  };

  /* ---------------- TABLE SCREEN ---------------- */
  const renderTable = () => {
    const view = ctrl.view;
    const h = view?.hand;
    if (!view || !h) return null;

    const myTeam = view.team;
    const trumpVisible = h.visibleTrumpSuit;
    const isTrumpRevealed = h.trumpRevealed;
    const trickPts = h.currentTrick.plays.reduce((acc, p) => acc + ctrl.pointsOf(p.card), 0);
    const timerUrgent = ctrl.rules.turnTimerSeconds > 0 && ctrl.turnSecondsLeft <= 7;

    const seatsInOrder: Seat[] = [ctrl.partnerSeat, ctrl.leftSeat, ctrl.rightSeat, ctrl.mySeat];

    const renderSeatPod = (seat: Seat) => {
      const pos = seatPosOf(seat);
      const sp = ctrl.seats.find((x) => x.seat === seat);
      const team = ctrl.teamOfSeat(seat);
      const isTurn = h.turnSeat === seat && h.phase !== 'HAND_OVER' && h.phase !== 'MATCH_OVER';
      const isDealer = h.dealer === seat;
      const isHighest = h.highestBidder === seat && h.highestBid !== null;
      const hasPassed = h.passedBidders.includes(seat) && h.phase === 'BIDDING';
      const speech = ctrl.activeSpeech[seat];

      return (
        <div key={seat} class={`ap-seat-pod pos-${pos} ${isTurn ? 'is-turn' : ''}`}>
          {speech && <div class="ap-speech">{speech}</div>}

          <div class="ap-seat-ring">
            <StickerAvatar avatarKey={sp?.avatarKey ?? 'p1'} size={pos === 'south' ? 42 : 46} />
            {isDealer && <span class="ap-dealer-dot" title="Dealer">D</span>}
          </div>

          <div class={`ap-seat-tag team-${team}`}>
            <span>{pos === 'south' ? t.youTag : (sp?.name.replace(' (Bot)', '') ?? ctrl.seatLabel(seat))}</span>
            <span class="ap-count-pill">{h.cardCounts[seat]}</span>
          </div>

          <div class="ap-seat-meta">
            {isHighest && <span class="ap-bid-pill">Bid {h.highestBid}</span>}
            {hasPassed && <span class="ap-bid-pill pass">Pass</span>}
            {h.singleHandSeat === seat && <span class="ap-bid-pill">Solo!</span>}
            {h.pairDeclaredBySeat === seat && <span class="ap-bid-pill">K+Q</span>}
          </div>
        </div>
      );
    };

    const renderActionDock = () => {
      if (h.phase === 'HAND_OVER' || h.phase === 'MATCH_OVER') return null;

      // Bidding controls
      if (h.phase === 'BIDDING' && (ctrl.canBidAmounts.length > 0 || ctrl.canPassBid)) {
        return (
          <div class="ap-dock-panel">
            <span class="ap-dock-label">
              {h.highestBid ? `${t.bid}: ${h.highestBid}` : t.yourBid}
            </span>
            {ctrl.canBidAmounts.map((amt) => (
              <button type="button" key={amt} class="ap-bid-chip" onClick={() => ctrl.placeBid(amt)}>
                {amt}
              </button>
            ))}
            {ctrl.canPassBid && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={ctrl.passBid}>
                {t.pass}
              </button>
            )}
          </div>
        );
      }

      // Choose Trump controls
      if (h.phase === 'CHOOSE_TRUMP' && (ctrl.canChooseTrump || ctrl.canSeventhCard)) {
        return (
          <div class="ap-dock-panel">
            <span class="ap-dock-label">{t.chooseTrump}</span>
            {ctrl.canChooseTrump &&
              (['S', 'H', 'D', 'C'] as Suit[]).map((s) => (
                <button
                  type="button"
                  key={s}
                  class={`ap-suit-btn suit-${s}`}
                  onClick={() => ctrl.chooseTrump(s)}
                >
                  <span>{SUIT_SYMBOL[s]}</span>
                  <span>{SUIT_NAME[ctrl.lang][s]}</span>
                </button>
              ))}
            {ctrl.canSeventhCard && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-violet" onClick={ctrl.chooseSeventhCardTrump}>
                ✨ {t.seventhCard}
              </button>
            )}
          </div>
        );
      }

      // Double / Redouble / Single Hand controls
      if (h.phase === 'DOUBLE_REDOUBLE' && (ctrl.canDouble || ctrl.canPassDouble || ctrl.canRedouble || ctrl.canPassRedouble || ctrl.canSingleHand)) {
        return (
          <div class="ap-dock-panel">
            {ctrl.canDouble && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-berry" onClick={() => ctrl.dispatch({ type: 'DOUBLE' })}>
                🔥 {t.double}
              </button>
            )}
            {ctrl.canRedouble && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-violet" onClick={() => ctrl.dispatch({ type: 'REDOUBLE' })}>
                ⚡ {t.redouble}
              </button>
            )}
            {ctrl.canSingleHand && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-lemon" onClick={() => ctrl.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                ★ {t.singleHand}
              </button>
            )}
            {ctrl.canPassDouble && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={() => ctrl.dispatch({ type: 'PASS_DOUBLE' })}>
                {t.keepPlaying}
              </button>
            )}
            {ctrl.canPassRedouble && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={() => ctrl.dispatch({ type: 'PASS_REDOUBLE' })}>
                {t.keepPlaying}
              </button>
            )}
          </div>
        );
      }

      // In-play special actions
      if (h.phase === 'PLAYING' && (ctrl.canRevealTrump || ctrl.canDeclarePair)) {
        return (
          <div class="ap-dock-panel">
            {ctrl.canRevealTrump && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-violet" onClick={ctrl.revealTrump}>
                👁 {t.revealTrump}
              </button>
            )}
            {ctrl.canDeclarePair && (
              <button type="button" class="ap-btn ap-btn-sm ap-btn-lemon" onClick={ctrl.declarePair}>
                👑 {t.declarePair}
              </button>
            )}
          </div>
        );
      }

      // Subtle turn status pill
      return (
        <div class="ap-dock-panel" style={{ opacity: 0.92 }}>
          <span class="ap-dock-label">
            {ctrl.isMyTurn
              ? `⚡ ${h.phase === 'PLAYING' ? 'Tap a green-glow card!' : h.phase}`
              : `⏳ ${t.waitingFor} ${ctrl.seatLabel(h.turnSeat).replace(' (Bot)', '')}…`}
          </span>
        </div>
      );
    };

    const outcome = h.outcome;
    const myWonHand =
      outcome?.type === 'SCORED'
        ? (outcome.biddingTeam === myTeam ? outcome.madeContract : !outcome.madeContract)
        : null;

    return (
      <div class="ap-table-screen">
        {/* Top HUD Bar */}
        <header class="ap-hud">
          <div class="ap-hud-left">
            <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={ctrl.leaveToHome} aria-label="Leave table">
              ←
            </button>
            <span class="ap-hand-pill">{t.hand} #{h.handNumber}</span>
          </div>

          <div class="ap-scoreboard">
            <div class="ap-score-chip team-0">
              <span class="ap-score-dot team-0" />
              <span>A: {view.teamScores[0] > 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}</span>
              <span class="ap-score-pts">({h.teamCardPoints[0]}p)</span>
            </div>

            <div class="ap-contract-chip">
              <span>{t.bid} {h.highestBid ?? '-'}</span>
              {h.doubleLevel > 1 && <span>×{h.doubleLevel}</span>}
              {h.effectiveTarget !== null && h.effectiveTarget !== h.highestBid && (
                <span>• {t.target} {h.effectiveTarget}</span>
              )}
            </div>

            <div class="ap-score-chip team-1">
              <span class="ap-score-dot team-1" />
              <span>B: {view.teamScores[1] > 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}</span>
              <span class="ap-score-pts">({h.teamCardPoints[1]}p)</span>
            </div>
          </div>

          <div class="ap-hud-right">
            <div class={`ap-trump-badge ${isTrumpRevealed ? 'revealed' : trumpVisible ? '' : 'hidden-trump'}`}>
              {trumpVisible ? (
                <>
                  <span
                    style={{
                      color:
                        trumpVisible === 'H' || trumpVisible === 'D'
                          ? (ctrl.fourColor && trumpVisible === 'D' ? '#F06D06' : '#E63946')
                          : (ctrl.fourColor && trumpVisible === 'C' ? '#0D9459' : '#15192B')
                    }}
                  >
                    {SUIT_SYMBOL[trumpVisible]}
                  </span>
                  <span>{isTrumpRevealed ? 'OPEN' : h.isSeventhCardTrump ? '7TH' : 'LOCK'}</span>
                </>
              ) : (
                <span>{t.trumpHidden}</span>
              )}
            </div>

            {ctrl.rules.turnTimerSeconds > 0 && (
              <span class={`ap-timer-pill ${timerUrgent ? 'urgent' : ''}`}>{ctrl.turnSecondsLeft}s</span>
            )}

            <button
              type="button"
              class="ap-btn ap-btn-sm ap-btn-icon sm ap-btn-cream"
              onClick={() => setShowLastTrick(true)}
              title={t.lastTrick}
              aria-label={t.lastTrick}
            >
              ↺
            </button>
            <button
              type="button"
              class="ap-btn ap-btn-sm ap-btn-icon sm ap-btn-cream"
              onClick={() => setShowLog(true)}
              title={t.eventLog}
              aria-label={t.eventLog}
            >
              ≡
            </button>
            <button
              type="button"
              class="ap-btn ap-btn-sm ap-btn-icon sm ap-btn-lemon"
              onClick={() => setShowEmotes(true)}
              title={t.emotes}
              aria-label={t.emotes}
            >
              ☺
            </button>
          </div>
        </header>

        {/* Stadium Table */}
        <section class="ap-stadium-wrap">
          <div class="ap-stadium">
            {seatsInOrder.map(renderSeatPod)}

            <div class="ap-trick-arena">
              {h.currentTrick.plays.length === 0 ? (
                <>
                  <span class="ap-arena-watermark">29</span>
                  <span class="ap-arena-hint">
                    Trick {Math.min(h.completedTricks.length + 1, 8)} / 8
                  </span>
                </>
              ) : (
                h.currentTrick.plays.map((play) => (
                  <div key={`${play.seat}-${play.card.id}`} class={`ap-trick-slot pos-${seatPosOf(play.seat)}`}>
                    <PlayingCard card={play.card} points={ctrl.pointsOf(play.card)} size="md" />
                  </div>
                ))
              )}

              {trickPts > 0 && (
                <span class="ap-trick-pts-sticker">+{trickPts} {t.pts}</span>
              )}
            </div>

            {trumpBurstSuit && (
              <div class="ap-trump-burst">
                <div class="ap-trump-burst-card">
                  <span
                    class="ap-trump-burst-suit"
                    style={{
                      color:
                        trumpBurstSuit === 'H' || trumpBurstSuit === 'D'
                          ? (ctrl.fourColor && trumpBurstSuit === 'D' ? '#F06D06' : '#E63946')
                          : (ctrl.fourColor && trumpBurstSuit === 'C' ? '#0D9459' : '#15192B')
                    }}
                  >
                    {SUIT_SYMBOL[trumpBurstSuit]}
                  </span>
                  <span class="ap-trump-burst-label">
                    {SUIT_NAME[ctrl.lang][trumpBurstSuit]} TRUMP!
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Contextual Action Dock */}
        <div class="ap-action-dock">{renderActionDock()}</div>

        {/* Player Hand Fan */}
        <div class="ap-hand-tray">
          <div class="ap-hand-fan">
            {ctrl.sortedHand.map((card) => {
              const canPlay = ctrl.legalPlayableIds.has(card.id);
              const isPlayingPhase = h.phase === 'PLAYING' && ctrl.isMyTurn;
              const isSeventhHidden = !isTrumpRevealed && h.myHiddenSeventhCardId === card.id;
              return (
                <div class="ap-hand-card-wrap" key={card.id}>
                  <PlayingCard
                    card={card}
                    points={ctrl.pointsOf(card)}
                    size="hand"
                    playable={canPlay}
                    dimmed={isPlayingPhase && !canPlay}
                    isSeventhHidden={isSeventhHidden}
                    onClick={canPlay ? () => ctrl.playCard(card.id) : undefined}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Hand Over Modal */}
        {h.phase === 'HAND_OVER' && outcome && (
          <div class="ap-modal-backdrop">
            <div class="ap-modal">
              <div class={`ap-result-banner ${outcome.type === 'SCORED' ? (myWonHand ? 'win' : 'loss') : ''}`}>
                <div class="ap-result-title">
                  {outcome.type === 'REDEAL'
                    ? `🔄 ${t.redeal}`
                    : outcome.madeContract
                      ? `🎉 ${t.contractMade}`
                      : `💥 ${t.contractFailed}`}
                </div>
                <div style={{ fontWeight: 800, marginTop: '4px', fontSize: '0.9rem' }}>
                  {outcome.type === 'REDEAL'
                    ? outcome.reason.replace(/_/g, ' ')
                    : `${outcome.biddingTeam === 0 ? t.teamA : t.teamB} vs Target ${outcome.effectiveTarget}`}
                </div>
              </div>

              {outcome.type === 'SCORED' && (
                <div class="ap-result-stats">
                  <div class="ap-stat-box">
                    <div class="ap-stat-val">{outcome.bidderPoints}</div>
                    <div class="ap-stat-lbl">{t.bidPts}</div>
                  </div>
                  <div class="ap-stat-box">
                    <div class="ap-stat-val">{outcome.defenderPoints}</div>
                    <div class="ap-stat-lbl">{t.defPts}</div>
                  </div>
                  <div class="ap-stat-box">
                    <div class="ap-stat-val">
                      {outcome.gamePointsDelta > 0 ? `+${outcome.gamePointsDelta}` : outcome.gamePointsDelta}
                    </div>
                    <div class="ap-stat-lbl">{t.delta}</div>
                  </div>
                </div>
              )}

              <div class="ap-result-stats" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div class="ap-stat-box" style={{ background: 'var(--mint-soft)' }}>
                  <div class="ap-stat-val">{view.teamScores[0] > 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}</div>
                  <div class="ap-stat-lbl">{t.teamA}</div>
                </div>
                <div class="ap-stat-box" style={{ background: 'var(--berry-soft)' }}>
                  <div class="ap-stat-val">{view.teamScores[1] > 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}</div>
                  <div class="ap-stat-lbl">{t.teamB}</div>
                </div>
              </div>

              <button type="button" class="ap-btn ap-btn-primary" onClick={ctrl.nextHand}>
                ▶ {t.nextHand}
              </button>
            </div>
          </div>
        )}

        {/* Match Over Trophy Modal */}
        {h.phase === 'MATCH_OVER' && (
          <>
            <ConfettiBurst />
            <div class="ap-modal-backdrop">
              <div class="ap-modal">
                <div class="ap-result-banner win">
                  <div style={{ fontSize: '2.6rem', lineHeight: 1 }}>🏆</div>
                  <div class="ap-result-title">{t.matchOver}</div>
                  <div style={{ fontWeight: 900, marginTop: '4px' }}>
                    {view.winnerTeam === 0 ? t.teamA : t.teamB}!
                  </div>
                </div>

                <div class="ap-result-stats" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div class="ap-stat-box" style={{ background: 'var(--mint-soft)' }}>
                    <div class="ap-stat-val">{view.teamScores[0] > 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}</div>
                    <div class="ap-stat-lbl">{t.teamA}</div>
                  </div>
                  <div class="ap-stat-box" style={{ background: 'var(--berry-soft)' }}>
                    <div class="ap-stat-val">{view.teamScores[1] > 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}</div>
                    <div class="ap-stat-lbl">{t.teamB}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" class="ap-btn ap-btn-cream" style={{ flex: 1 }} onClick={ctrl.leaveToHome}>
                    {t.backHome}
                  </button>
                  <button type="button" class="ap-btn ap-btn-primary" style={{ flex: 1.4 }} onClick={ctrl.rematch}>
                    🔁 {t.rematch}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div class={rootCls}>
      {ctrl.screen === 'home' && renderHome()}
      {ctrl.screen === 'lobby' && renderLobby()}
      {ctrl.screen === 'table' && renderTable()}

      {/* How to Play Modal */}
      {showRulesModal && (
        <div class="ap-modal-backdrop" onClick={() => setShowRulesModal(false)}>
          <div class="ap-modal" onClick={(e) => e.stopPropagation()}>
            <div class="ap-modal-head">
              <h2>📖 {t.howToPlay}</h2>
              <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={() => setShowRulesModal(false)}>✕</button>
            </div>
            <div class="ap-points-grid">
              {[
                ['J', '3 pts'],
                ['9', '2 pts'],
                ['A', '1 pt'],
                ['10', '1 pt'],
                ['K', '0 pts'],
                ['Q', '0 pts'],
                ['8', '0 pts'],
                ['7', '0 pts']
              ].map(([r, p]) => (
                <div class="ap-pt-box" key={r}>
                  <strong>{r}</strong>
                  <span>{p}</span>
                </div>
              ))}
            </div>
            <p class="ap-rules-note">
              <strong>1. Bid & Trump:</strong> Bid {ctrl.rules.minBid}–{ctrl.maxBid} on your first 4 cards. Highest bidder secretly locks the trump suit (or 7th card!).<br />
              <strong>2. Double & Pair:</strong> Defenders may Double (×2), bidder may Redouble (×4). Holding Trump K+Q after trump reveal scores a Pair bonus (adjusts target by 4!).<br />
              <strong>3. Win Tricks:</strong> Follow lead suit if you can. If void, ask to Reveal Trump and cut! Reach ±{ctrl.rules.matchTargetScore} game points to claim the trophy.
            </p>
            <button type="button" class="ap-btn ap-btn-primary" onClick={() => setShowRulesModal(false)}>
              Got it!
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
        <div class="ap-modal-backdrop" onClick={() => setShowSettingsModal(false)}>
          <div class="ap-modal" onClick={(e) => e.stopPropagation()}>
            <div class="ap-modal-head">
              <h2>⚙ {t.settings}</h2>
              <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={() => setShowSettingsModal(false)}>✕</button>
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">{t.langLabel}</span>
              <div class="ap-seg">
                <button type="button" class={ctrl.lang === 'en' ? 'active' : ''} onClick={() => ctrl.lang !== 'en' && ctrl.toggleLang()}>EN</button>
                <button type="button" class={ctrl.lang === 'bn' ? 'active' : ''} onClick={() => ctrl.lang !== 'bn' && ctrl.toggleLang()}>বাংলা</button>
              </div>
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">{t.soundLabel}</span>
              <Toggle checked={ctrl.soundOn} onToggle={ctrl.toggleSound} label={t.soundLabel} />
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">{t.vibrateLabel}</span>
              <Toggle checked={ctrl.vibrateOn} onToggle={ctrl.toggleVibrate} label={t.vibrateLabel} />
            </div>

            <div class="ap-rule-row">
              <span class="ap-rule-label">{t.fourColorLabel}</span>
              <Toggle checked={ctrl.fourColor} onToggle={ctrl.toggleFourColor} label={t.fourColorLabel} />
            </div>

            <button type="button" class="ap-btn ap-btn-lemon" onClick={() => setShowSettingsModal(false)}>
              {t.close}
            </button>
          </div>
        </div>
      )}

      {/* Last Trick Modal */}
      {showLastTrick && hand && (
        <div class="ap-modal-backdrop" onClick={() => setShowLastTrick(false)}>
          <div class="ap-modal" onClick={(e) => e.stopPropagation()}>
            <div class="ap-modal-head">
              <h2>↺ {t.lastTrick}</h2>
              <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={() => setShowLastTrick(false)}>✕</button>
            </div>
            {hand.lastCompletedTrick ? (
              <>
                <div class="ap-rules-note" style={{ textAlign: 'center' }}>
                  Winner: <strong>{ctrl.seatLabel(hand.lastCompletedTrick.winner ?? 0)}</strong> (+{hand.lastCompletedTrick.points} {t.pts})
                </div>
                <div class="ap-last-trick-grid">
                  {hand.lastCompletedTrick.plays.map((p) => (
                    <div class="ap-lt-item" key={p.seat}>
                      <PlayingCard card={p.card} points={ctrl.pointsOf(p.card)} size="sm" />
                      <span>{ctrl.seatLabel(p.seat).replace(' (Bot)', '')}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p class="ap-rules-note">No trick completed yet in this hand.</p>
            )}
          </div>
        </div>
      )}

      {/* Event Log Modal */}
      {showLog && (
        <div class="ap-modal-backdrop" onClick={() => setShowLog(false)}>
          <div class="ap-modal" onClick={(e) => e.stopPropagation()}>
            <div class="ap-modal-head">
              <h2>≡ {t.eventLog}</h2>
              <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={() => setShowLog(false)}>✕</button>
            </div>
            <div class="ap-log-list">
              {ctrl.eventLog.length === 0 ? (
                <div class="ap-log-item">Waiting for first play…</div>
              ) : (
                ctrl.eventLog.map((line, i) => (
                  <div class="ap-log-item" key={`${i}-${line}`}>{line}</div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Emotes Popover */}
      {showEmotes && (
        <div class="ap-modal-backdrop" onClick={() => setShowEmotes(false)}>
          <div class="ap-modal" onClick={(e) => e.stopPropagation()}>
            <div class="ap-modal-head">
              <h2>☺ {t.emotes}</h2>
              <button type="button" class="ap-btn ap-btn-sm ap-btn-cream" onClick={() => setShowEmotes(false)}>✕</button>
            </div>
            <div class="ap-emote-grid">
              {EMOTES.map((em) => (
                <button
                  type="button"
                  key={em}
                  class="ap-btn ap-btn-cream"
                  onClick={() => {
                    ctrl.sendEmote(em);
                    setShowEmotes(false);
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {toast && <div class="ap-toast">{toast}</div>}
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
