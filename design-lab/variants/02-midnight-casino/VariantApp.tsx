import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useGameController } from '@lab/shared/useGameController';
import type { Card, GameRules, Seat, Suit } from '@twenty9/engine';

const SUIT_SYMBOL: Record<Suit, string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣'
};

const SUIT_NAME: Record<'en' | 'bn', Record<Suit, string>> = {
  en: { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' },
  bn: { S: 'ইস্কাপন', H: 'হরতন', D: 'রুইতন', C: 'চিড়িতন' }
};

const AVATARS = [
  { key: 'p1', glyph: '♠', label: 'Emerald' },
  { key: 'p2', glyph: '♥', label: 'Ruby' },
  { key: 'p3', glyph: '♦', label: 'Gold' },
  { key: 'p4', glyph: '♣', label: 'Sapphire' },
  { key: 'p5', glyph: '♛', label: 'Amethyst' },
  { key: 'p6', glyph: '♚', label: 'Obsidian' }
];

const EMOTES = ['Well played!', 'Bold bid!', 'Cheers!', 'Good game', 'Nice trick', 'Oops!'];

const CREST_CARDS: readonly Card[] = [
  { id: 'JS', suit: 'S', rank: 'J' },
  { id: '9H', suit: 'H', rank: '9' },
  { id: 'AD', suit: 'D', rank: 'A' }
];

const COPY = {
  en: {
    eyebrow: 'Private Cardroom • South Asia',
    subtitle: 'High-stakes partnership trick-taking under emerald baize',
    nickname: 'Salon Name',
    practiceBots: 'Practice vs Bots',
    hostOnline: 'Host Online',
    hostLan: 'Local Wi-Fi',
    join: 'Join',
    joinPlaceholder: 'Enter room code (e.g. DHK-29A-74K)',
    friends: 'Friends',
    rules: 'Rules',
    settings: 'Settings',
    salonLobby: 'Private Salon Lobby',
    roomCode: 'Room Code',
    copy: 'Copy',
    copied: 'Room code copied',
    locked: 'Locked',
    open: 'Open',
    startMatch: 'Start Match',
    leave: 'Leave',
    houseRules: 'House Rules',
    pickSeat: 'Click any seat to switch sides',
    teamA: 'Team A',
    teamB: 'Team B',
    target: 'Target',
    bid: 'Bid',
    trump: 'Trump',
    hidden: 'Hidden',
    seventhCard: '7th Card',
    pass: 'Pass',
    placeBid: 'Place Your Bid',
    chooseTrump: 'Set Secret Trump',
    chooseTrumpSub: 'Only you see this suit until revealed',
    useSeventh: 'Use 7th Card as Trump',
    doubleStage: 'Double / Redouble',
    doubleBtn: 'Double ×2',
    redoubleBtn: 'Redouble ×4',
    singleHand: 'Single Hand',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare Pair (K+Q)',
    lastTrick: 'Last Trick',
    eventLog: 'Event Log',
    emotes: 'Emotes',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    handOver: 'Hand Complete',
    matchOver: 'Match Complete',
    redeal: 'Redeal',
    contractMade: 'Contract Made',
    contractFailed: 'Contract Failed',
    bidders: 'Bidding Team',
    defenders: 'Defenders',
    close: 'Close',
    sound: 'Table Sound',
    vibrate: 'Haptics',
    fourColor: '4-Color Suits',
    language: 'Language',
    yourTurn: 'Your Turn',
    waitingBid: 'Awaiting bids…',
    waitingTrump: 'Setting secret trump…',
    waitingDouble: 'Awaiting double decision…',
    leadPlay: 'Lead a card to begin the trick',
    points: 'pts',
    noTricks: 'No completed tricks yet.',
    emptyLog: 'The ledger is clear.',
    howToPlay: 'Rules & Card Values',
    host: 'Host',
    bot: 'Bot',
    you: 'You'
  },
  bn: {
    eyebrow: 'প্রাইভেট কার্ডরুম • দক্ষিণ এশিয়া',
    subtitle: 'পান্না মখমলের টেবিলে চারজনের জুটির ২৯ খেলা',
    nickname: 'খেলোয়াড়ের নাম',
    practiceBots: 'বটের সাথে অনুশীলন',
    hostOnline: 'অনলাইন টেবিল',
    hostLan: 'লোকাল ওয়াই-ফাই',
    join: 'যোগ দিন',
    joinPlaceholder: 'রুম কোড লিখুন',
    friends: 'বন্ধুরা',
    rules: 'নিয়মাবলী',
    settings: 'সেটিংস',
    salonLobby: 'সেলুন লবি',
    roomCode: 'রুম কোড',
    copy: 'কপি',
    copied: 'রুম কোড কপি হয়েছে',
    locked: 'লকড',
    open: 'খোলা',
    startMatch: 'খেলা শুরু',
    leave: 'বের হন',
    houseRules: 'টেবিলের নিয়ম',
    pickSeat: 'আসন বদলাতে যেকোনো আসনে ক্লিক করুন',
    teamA: 'দল এ',
    teamB: 'দল বি',
    target: 'লক্ষ্য',
    bid: 'ডাক',
    trump: 'রং',
    hidden: 'গোপন',
    seventhCard: '৭ম কার্ড',
    pass: 'পাস',
    placeBid: 'আপনার ডাক দিন',
    chooseTrump: 'গোপন রং বেছে নিন',
    chooseTrumpSub: 'প্রকাশ না হওয়া পর্যন্ত শুধু আপনি দেখবেন',
    useSeventh: '৭ম কার্ডকে রং করুন',
    doubleStage: 'ডাবল / রিডাবল',
    doubleBtn: 'ডাবল ×২',
    redoubleBtn: 'রিডাবল ×৪',
    singleHand: 'সিঙ্গেল হ্যান্ড',
    revealTrump: 'রং দেখুন',
    declarePair: 'পেয়ার (K+Q)',
    lastTrick: 'শেষ চাল',
    eventLog: 'খেলার ইতিহাস',
    emotes: 'ইমোট',
    nextHand: 'পরের হাত',
    rematch: 'আবার খেলুন',
    handOver: 'হাত শেষ',
    matchOver: 'ম্যাচ শেষ',
    redeal: 'পুনরায় বাঁটা',
    contractMade: 'ডাক পূর্ণ হয়েছে',
    contractFailed: 'ডাক ব্যর্থ',
    bidders: 'ডাককারী দল',
    defenders: 'বিপক্ষ দল',
    close: 'বন্ধ করুন',
    sound: 'শব্দ',
    vibrate: 'ভাইব্রেশন',
    fourColor: '৪ রঙের কার্ড',
    language: 'ভাষা',
    yourTurn: 'আপনার চাল',
    waitingBid: 'ডাক চলছে…',
    waitingTrump: 'গোপন রং সেট হচ্ছে…',
    waitingDouble: 'ডাবলের সিদ্ধান্ত…',
    leadPlay: 'চাল শুরু করতে কার্ড খেলুন',
    points: 'পয়েন্ট',
    noTricks: 'এখনো কোনো চাল শেষ হয়নি।',
    emptyLog: 'কোনো ঘটনা নেই।',
    howToPlay: 'নিয়ম ও কার্ডের মান',
    host: 'হোস্ট',
    bot: 'বট',
    you: 'আপনি'
  }
} as const;

/* ============================================================================
   SVG ICONS (crisp hairline geometric stroke icons)
   ============================================================================ */

function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const
  };
  switch (name) {
    case 'copy':
      return (
        <svg {...common}>
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case 'unlock':
      return (
        <svg {...common}>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'history':
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l4 2" />
        </svg>
      );
    case 'list':
      return (
        <svg {...common}>
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <line x1="3" y1="6" x2="3.01" y2="6" />
          <line x1="3" y1="12" x2="3.01" y2="12" />
          <line x1="3" y1="18" x2="3.01" y2="18" />
        </svg>
      );
    case 'smile':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>
      );
    case 'exit':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    case 'wifi':
      return (
        <svg {...common}>
          <path d="M5 12.55a11 11 0 0 1 14.08 0" />
          <path d="M1.42 9a16 16 0 0 1 21.16 0" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <line x1="12" y1="20" x2="12.01" y2="20" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path d="M2 18l2-11 5 4 3-6 3 6 5-4 2 11z" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...common}>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    default:
      return null;
  }
}

/* ============================================================================
   CARD & AVATAR PRIMITIVES
   ============================================================================ */

function avatarGlyph(key: string): string {
  return AVATARS.find((a) => a.key === key)?.glyph ?? '♠';
}

function PlayingCard({
  card,
  fourColor,
  points,
  isHiddenSeventh = false,
  className = ''
}: {
  card: Card;
  fourColor: boolean;
  points?: number;
  isHiddenSeventh?: boolean;
  className?: string;
}) {
  const isCourt = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  const sym = SUIT_SYMBOL[card.suit];
  return (
    <div
      class={`salon-card suit-${card.suit}${fourColor ? ' four-color' : ''}${className ? ` ${className}` : ''}`}
      aria-label={`${card.rank} of ${card.suit}`}
    >
      <div class="sc-corner top">
        <span class="sc-rank">{card.rank}</span>
        <span class="sc-suit-sm">{sym}</span>
      </div>
      <div class="sc-center">
        {isCourt ? (
          <div class="sc-court-frame">
            <span class="sc-court-letter">{card.rank}</span>
            <span class="sc-court-suit">{sym}</span>
          </div>
        ) : (
          <span class="sc-pip-lg">{sym}</span>
        )}
      </div>
      <div class="sc-corner bottom">
        <span class="sc-rank">{card.rank}</span>
        <span class="sc-suit-sm">{sym}</span>
      </div>
      {typeof points === 'number' && points > 0 && <span class="sc-points-tag">+{points}</span>}
      {isHiddenSeventh && (
        <span class="sc-seal" title="Hidden 7th-card trump">
          7
        </span>
      )}
    </div>
  );
}

/* Compute evenly distributed brass dealer pips around an oval bezel */
const RAIL_PIPS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2;
  const rx = 50 + 49.4 * Math.cos(angle);
  const ry = 50 + 49.4 * Math.sin(angle);
  return { left: `${rx.toFixed(2)}%`, top: `${ry.toFixed(2)}%` };
});

/* Format redeal reason cleanly */
function formatRedealReason(reason: string): string {
  switch (reason) {
    case 'ZERO_POINT_INITIAL_HAND':
      return 'Zero-point initial hand';
    case 'ALL_PASS':
      return 'All players passed';
    case 'FOUR_JACKS':
      return 'Four Jacks dealt';
    case 'BIDDER_NO_TRUMP':
      return 'Bidder holds no trump';
    case 'SEVENTH_CARD_NO_OTHER_TRUMP_POINT':
      return '7th card had no other trump';
    default:
      return reason.replace(/_/g, ' ');
  }
}

/* ============================================================================
   MAIN APP COMPONENT
   ============================================================================ */

export function VariantApp() {
  const gc = useGameController('Sabah');
  const t = COPY[gc.lang];

  const [joinInput, setJoinInput] = useState('');
  const [modal, setModal] = useState<'none' | 'friends' | 'rules' | 'settings' | 'lastTrick'>('none');
  const [showLog, setShowLog] = useState(false);
  const [showEmotes, setShowEmotes] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [winFlash, setWinFlash] = useState<{ label: string; key: number } | null>(null);
  const prevTrickCountRef = useRef<number>(0);

  const hand = gc.view?.hand ?? null;
  const teamScores = gc.view?.teamScores ?? ([0, 0] as const);

  // Trigger brief toast notification
  const fireToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2000);
  };

  // Trigger gold card-win sweep when a new trick completes
  useEffect(() => {
    const count = hand?.completedTricks.length ?? 0;
    if (gc.screen !== 'table' || !hand) {
      prevTrickCountRef.current = 0;
      return;
    }
    if (count > prevTrickCountRef.current && hand.lastCompletedTrick) {
      const tr = hand.lastCompletedTrick;
      if (tr.winner !== null) {
        setWinFlash({
          label: `${gc.seatLabel(tr.winner)} +${tr.points} ${t.points}`,
          key: Date.now()
        });
        setTimeout(() => {
          setWinFlash((cur) => (cur && Date.now() - cur.key >= 1050 ? null : cur));
        }, 1200);
      }
    }
    prevTrickCountRef.current = count;
  }, [hand?.completedTricks.length, gc.screen]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(gc.roomCode);
      fireToast(t.copied);
    } catch {
      fireToast(gc.roomCode);
    }
  };

  const handleJoinSubmit = (e: Event) => {
    e.preventDefault();
    gc.joinLobby(joinInput);
  };

  // Highest bid summary per seat for badges
  const lastBidBySeat = useMemo(() => {
    const map: Partial<Record<Seat, number | 'PASS'>> = {};
    if (!hand) return map;
    for (const entry of hand.bidHistory) {
      map[entry.seat] = entry.bid;
    }
    return map;
  }, [hand?.bidHistory]);

  // Compass seat mapping on Table
  const tablePositions: { seat: Seat; pos: 'top' | 'left' | 'right' | 'bottom' }[] = [
    { seat: gc.partnerSeat, pos: 'top' },
    { seat: gc.leftSeat, pos: 'left' },
    { seat: gc.rightSeat, pos: 'right' },
    { seat: gc.mySeat, pos: 'bottom' }
  ];

  // Map a seat to trick slot class
  const slotOfSeat = (seat: Seat): string => {
    if (seat === gc.partnerSeat) return 'slot-top';
    if (seat === gc.leftSeat) return 'slot-left';
    if (seat === gc.rightSeat) return 'slot-right';
    return 'slot-bottom';
  };

  const trumpSuit = hand?.visibleTrumpSuit ?? null;
  const trumpIsRed = trumpSuit === 'H' || trumpSuit === 'D';
  const trumpGlyphClass =
    trumpSuit === 'D' && gc.fourColor
      ? 'diamond-4c'
      : trumpSuit === 'C' && gc.fourColor
        ? 'club-4c'
        : trumpIsRed
          ? 'red'
          : '';

  const updateRule = <K extends keyof GameRules>(key: K, value: GameRules[K]) => {
    gc.updateRules({ [key]: value });
  };

  return (
    <div class="salon-root">
      <div class="salon-spotlight" />
      <div class="salon-dust" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      {/* ====================================================================
          HOME — Theatrical Salon Foyer
          ==================================================================== */}
      {gc.screen === 'home' && (
        <main class="home-screen">
          <header class="home-topbar">
            <div class="home-brand-mini">
              <span class="home-brand-dot" />
              <span>Velvet Salon</span>
            </div>
            <div class="home-top-actions">
              <button class="home-lang-chip" onClick={gc.toggleLang} aria-label="Toggle language">
                {gc.lang === 'en' ? 'বাংলা' : 'EN'}
              </button>
              <button class="btn-icon" onClick={() => setModal('settings')} aria-label={t.settings} title={t.settings}>
                <Icon name="settings" size={16} />
              </button>
            </div>
          </header>

          <section class="home-center">
            <div class="foyer-halo-stage">
              <div class="foyer-halo-ring" />
              <div class="foyer-crest-cards">
                <PlayingCard card={CREST_CARDS[0]!} fourColor={gc.fourColor} className="foyer-crest-card left" />
                <PlayingCard card={CREST_CARDS[1]!} fourColor={gc.fourColor} className="foyer-crest-card mid" />
                <PlayingCard card={CREST_CARDS[2]!} fourColor={gc.fourColor} className="foyer-crest-card right" />
              </div>
            </div>

            <div class="home-eyebrow">{t.eyebrow}</div>
            <h1 class="home-title">Twenty-Nine</h1>
            <p class="home-subtitle">{t.subtitle}</p>

            <div class="home-dock">
              <div class="identity-bar">
                <div class={`avatar-medallion av-${gc.avatarKey}`}>{avatarGlyph(gc.avatarKey)}</div>
                <div class="identity-input-wrap">
                  <label class="identity-label" for="salon-nickname">
                    {t.nickname}
                  </label>
                  <input
                    id="salon-nickname"
                    class="identity-input"
                    value={gc.nickname}
                    maxLength={18}
                    onInput={(e) => gc.setNickname((e.target as HTMLInputElement).value)}
                    placeholder="Your name"
                  />
                </div>
                <div class="avatar-row-inline" role="radiogroup" aria-label="Choose avatar crest">
                  {AVATARS.map((av) => (
                    <button
                      key={av.key}
                      type="button"
                      class={`avatar-dot av-${av.key}${gc.avatarKey === av.key ? ' active' : ''}`}
                      style={{
                        background:
                          av.key === 'p1'
                            ? '#185742'
                            : av.key === 'p2'
                              ? '#6c1f2c'
                              : av.key === 'p3'
                                ? '#7a581c'
                                : av.key === 'p4'
                                  ? '#1a4263'
                                  : av.key === 'p5'
                                    ? '#4e2961'
                                    : '#364348'
                      }}
                      onClick={() => gc.setAvatarKey(av.key)}
                      title={av.label}
                      aria-label={av.label}
                    >
                      {av.glyph}
                    </button>
                  ))}
                </div>
              </div>

              <button class="btn-gold home-cta-primary" onClick={gc.startBotsMatch}>
                <span>♠</span>
                <span>{t.practiceBots}</span>
              </button>

              <div class="home-cta-row">
                <button class="btn-glass" onClick={() => gc.createLobby('online')}>
                  <Icon name="globe" size={15} />
                  <span>{t.hostOnline}</span>
                </button>
                <button class="btn-glass" onClick={() => gc.createLobby('lan')}>
                  <Icon name="wifi" size={15} />
                  <span>{t.hostLan}</span>
                </button>
              </div>

              <form class="join-bar" onSubmit={handleJoinSubmit}>
                <input
                  class="join-input"
                  value={joinInput}
                  onInput={(e) => setJoinInput((e.target as HTMLInputElement).value)}
                  placeholder={t.joinPlaceholder}
                  aria-label={t.roomCode}
                />
                <button type="submit" class="btn-gold btn-sm">
                  {t.join}
                </button>
              </form>
            </div>
          </section>

          <footer class="home-footer-strip">
            <button class="home-footer-pill" onClick={() => setModal('friends')}>
              <span class="online-pip" />
              <Icon name="users" size={14} />
              <span>{t.friends}</span>
            </button>
            <button class="home-footer-pill" onClick={() => setModal('rules')}>
              <Icon name="book" size={14} />
              <span>{t.rules}</span>
            </button>
            <button class="home-footer-pill" onClick={() => setModal('settings')}>
              <Icon name="settings" size={14} />
              <span>{t.settings}</span>
            </button>
          </footer>
        </main>
      )}

      {/* ====================================================================
          LOBBY — Oval Felt Table + Illuminated Seat Rings + Side Rule Sheet
          ==================================================================== */}
      {gc.screen === 'lobby' && (
        <main class="lobby-screen">
          <header class="lobby-topbar">
            <div class="lobby-title-block">
              <button class="btn-icon" onClick={gc.leaveToHome} aria-label={t.leave} title={t.leave}>
                <Icon name="exit" size={16} />
              </button>
              <div>
                <h1 class="lobby-heading">{t.salonLobby}</h1>
              </div>
              <span class="mode-badge">
                <Icon name={gc.mode === 'lan' ? 'wifi' : 'globe'} size={12} />
                <span>{gc.mode === 'lan' ? t.hostLan : t.hostOnline}</span>
              </span>
            </div>
            <div class="home-top-actions">
              <button class="home-lang-chip" onClick={gc.toggleLang}>
                {gc.lang === 'en' ? 'বাংলা' : 'EN'}
              </button>
              <button class="btn-icon" onClick={() => setModal('rules')} title={t.rules}>
                <Icon name="book" size={15} />
              </button>
            </div>
          </header>

          <div class="lobby-layout">
            <div class="lobby-oval-stage">
              <div class="lobby-felt-oval">
                <div class="rail-pips" aria-hidden="true">
                  {RAIL_PIPS.map((p, idx) => (
                    <span key={idx} class="rail-pip" style={{ left: p.left, top: p.top }} />
                  ))}
                </div>

                {/* 4 Illuminated Seat Rings */}
                {tablePositions.map(({ seat, pos }) => {
                  const prof = gc.seats.find((s) => s.seat === seat)!;
                  const team = gc.teamOfSeat(seat);
                  const isMe = seat === gc.mySeat;
                  return (
                    <button
                      key={seat}
                      class={`lobby-seat-node pos-${pos} team-${team}${isMe ? ' is-me' : ''}`}
                      onClick={() => gc.moveToSeat(seat)}
                      title={t.pickSeat}
                    >
                      <div class="seat-avatar-wrap">
                        <div class={`avatar-medallion av-${prof.avatarKey}`}>{avatarGlyph(prof.avatarKey)}</div>
                        {prof.isHost && (
                          <span class="dealer-coin" title={t.host}>
                            <Icon name="crown" size={10} />
                          </span>
                        )}
                      </div>
                      <span class="ls-name">{prof.name}</span>
                      <span class={`ls-meta team-${team}`}>
                        <span class={`team-dot ${team === 0 ? 'a' : 'b'}`} />
                        {team === 0 ? t.teamA : t.teamB}
                        {isMe ? ` • ${t.you}` : prof.isBot ? ` • ${t.bot}` : ''}
                      </span>
                    </button>
                  );
                })}

                {/* Center Room Code Plaque */}
                <div class="lobby-center-plaque">
                  <span class="room-code-label">{t.roomCode}</span>
                  <div class="room-code-display">
                    <span class="room-code-value tabular">{gc.roomCode}</span>
                    <button class="btn-icon" onClick={handleCopyCode} title={t.copy} aria-label={t.copy}>
                      <Icon name="copy" size={14} />
                    </button>
                  </div>
                  <div class="team-legend">
                    <span>
                      <i class="team-dot a" />
                      {t.teamA} (S1 &amp; S3)
                    </span>
                    <span>
                      <i class="team-dot b" />
                      {t.teamB} (S2 &amp; S4)
                    </span>
                  </div>
                  <div class="lobby-center-controls">
                    <button class="btn-glass btn-sm" onClick={() => gc.setLocked(!gc.locked)}>
                      <Icon name={gc.locked ? 'lock' : 'unlock'} size={13} />
                      <span>{gc.locked ? t.locked : t.open}</span>
                    </button>
                    <button class="btn-gold btn-sm" onClick={gc.startMatchFromLobby}>
                      {t.startMatch}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sleek Side Rule Sheet */}
            <aside class="rule-sheet">
              <div class="rule-sheet-header">
                <h2 class="rule-sheet-title">{t.houseRules}</h2>
                <span style={{ fontSize: '11px', color: 'var(--ink-dim)' }}>{t.pickSeat}</span>
              </div>

              <div class="rule-row">
                <span>Min Bid</span>
                <div class="rule-seg">
                  <button class={gc.rules.minBid === 15 ? 'active' : ''} onClick={() => updateRule('minBid', 15)}>
                    15
                  </button>
                  <button class={gc.rules.minBid === 16 ? 'active' : ''} onClick={() => updateRule('minBid', 16)}>
                    16
                  </button>
                </div>
              </div>

              <div class="rule-row">
                <span>Direction</span>
                <div class="rule-seg">
                  <button class={gc.rules.direction === 'CCW' ? 'active' : ''} onClick={() => updateRule('direction', 'CCW')}>
                    CCW
                  </button>
                  <button class={gc.rules.direction === 'CW' ? 'active' : ''} onClick={() => updateRule('direction', 'CW')}>
                    CW
                  </button>
                </div>
              </div>

              <div class="rule-row">
                <span>Turn Timer</span>
                <div class="rule-seg">
                  {([0, 20, 30, 45] as const).map((sec) => (
                    <button
                      key={sec}
                      class={gc.rules.turnTimerSeconds === sec ? 'active' : ''}
                      onClick={() => updateRule('turnTimerSeconds', sec)}
                    >
                      {sec === 0 ? '∞' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>

              <div class="rule-row">
                <span>Match Target</span>
                <div class="rule-seg">
                  {[4, 6, 8].map((pts) => (
                    <button
                      key={pts}
                      class={gc.rules.matchTargetScore === pts ? 'active' : ''}
                      onClick={() => updateRule('matchTargetScore', pts)}
                    >
                      ±{pts}
                    </button>
                  ))}
                </div>
              </div>

              <RuleToggle
                label="7th Card Trump"
                checked={gc.rules.allowSeventhCardTrump}
                onToggle={() => updateRule('allowSeventhCardTrump', !gc.rules.allowSeventhCardTrump)}
              />
              <RuleToggle
                label="Single Hand"
                checked={gc.rules.allowSingleHand}
                onToggle={() => updateRule('allowSingleHand', !gc.rules.allowSingleHand)}
              />
              <RuleToggle
                label="Double & Redouble"
                checked={gc.rules.allowDoubleRedouble}
                onToggle={() => updateRule('allowDoubleRedouble', !gc.rules.allowDoubleRedouble)}
              />
              <RuleToggle
                label="Auto-Double 21+"
                checked={gc.rules.autoDoubleHighBid}
                onToggle={() => updateRule('autoDoubleHighBid', !gc.rules.autoDoubleHighBid)}
              />
              <RuleToggle
                label="Last Trick +1 Bonus"
                checked={gc.rules.lastTrickBonus}
                onToggle={() => updateRule('lastTrickBonus', !gc.rules.lastTrickBonus)}
              />
              <RuleToggle
                label="Must Reveal When Void"
                checked={gc.rules.mustRevealWhenVoid}
                onToggle={() => updateRule('mustRevealWhenVoid', !gc.rules.mustRevealWhenVoid)}
              />
              <RuleToggle
                label="Must Overtrump"
                checked={gc.rules.mustOvertrump}
                onToggle={() => updateRule('mustOvertrump', !gc.rules.mustOvertrump)}
              />

              <button class="btn-gold" style={{ marginTop: '6px', width: '100%' }} onClick={gc.startMatchFromLobby}>
                {t.startMatch}
              </button>
            </aside>
          </div>
        </main>
      )}

      {/* ====================================================================
          TABLE — Grand Curved Salon Baize & Brass-Pipped Rail
          ==================================================================== */}
      {gc.screen === 'table' && hand && (
        <main class="table-screen">
          {/* Smoked Glass Top HUD */}
          <header class="table-hud">
            <div class="hud-left">
              <button class="btn-icon" onClick={gc.leaveToHome} title={t.leave} aria-label={t.leave}>
                <Icon name="exit" size={15} />
              </button>
              <div class="hud-scoreboard">
                <div class="score-team">
                  <span class="score-team-tag t0">{t.teamA}</span>
                  <span class="score-game-val tabular">{teamScores[0]}</span>
                  <span class="score-pts-val tabular">({hand.teamCardPoints[0]})</span>
                </div>
                <span class="hud-divider" />
                <div class="score-team">
                  <span class="score-team-tag t1">{t.teamB}</span>
                  <span class="score-game-val tabular">{teamScores[1]}</span>
                  <span class="score-pts-val tabular">({hand.teamCardPoints[1]})</span>
                </div>
              </div>
              {hand.highestBid !== null && (
                <div class="contract-pill tabular">
                  <span>
                    {t.target}: {hand.effectiveTarget ?? hand.highestBid}
                  </span>
                  {hand.doubleLevel > 1 && <span class="mult-chip">×{hand.doubleLevel}</span>}
                </div>
              )}
            </div>

            <div class="hud-right">
              <div class={`trump-badge${trumpSuit ? ' revealed' : ''}`} title={t.trump}>
                <span>{t.trump}:</span>
                {trumpSuit ? (
                  <span class={`trump-glyph ${trumpGlyphClass}`}>{SUIT_SYMBOL[trumpSuit]}</span>
                ) : hand.isSeventhCardTrump ? (
                  <span style={{ color: 'var(--gold-hi)' }}>{t.seventhCard}</span>
                ) : (
                  <span style={{ color: 'var(--ink-dim)' }}>{t.hidden}</span>
                )}
              </div>

              {gc.rules.turnTimerSeconds > 0 && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
                <div class={`timer-pill tabular${gc.turnSecondsLeft <= 7 ? ' urgent' : ''}`}>
                  <span>{gc.turnSecondsLeft}s</span>
                </div>
              )}

              <button class="btn-icon" onClick={() => setModal('lastTrick')} title={t.lastTrick} aria-label={t.lastTrick}>
                <Icon name="history" size={15} />
              </button>
              <button class="btn-icon" onClick={() => setShowLog(true)} title={t.eventLog} aria-label={t.eventLog}>
                <Icon name="list" size={15} />
              </button>
              <button
                class="btn-icon"
                onClick={() => setShowEmotes((v) => !v)}
                title={t.emotes}
                aria-label={t.emotes}
              >
                <Icon name="smile" size={15} />
              </button>
              <button class="btn-icon" onClick={() => setModal('settings')} title={t.settings} aria-label={t.settings}>
                <Icon name="settings" size={15} />
              </button>
            </div>
          </header>

          {/* Grand Oval Salon Table Stage */}
          <section class="table-stage">
            <div class="salon-oval-table">
              {/* Studded brass dealer pips */}
              <div class="rail-pips" aria-hidden="true">
                {RAIL_PIPS.map((p, idx) => (
                  <span key={idx} class="rail-pip" style={{ left: p.left, top: p.top }} />
                ))}
              </div>

              {/* Subtle inlaid crest watermark */}
              <div class="table-watermark" aria-hidden="true">
                <div class="table-watermark-num">29</div>
                <div class="table-watermark-sub">Velvet Salon</div>
              </div>

              {/* 4 Compass Seat Stations */}
              {tablePositions.map(({ seat, pos }) => {
                const prof = gc.seats.find((s) => s.seat === seat)!;
                const isTurn =
                  hand.turnSeat === seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER';
                const isDealer = hand.dealer === seat;
                const lastBid = lastBidBySeat[seat];
                const isBidder = hand.highestBidder === seat && hand.highestBid !== null;
                const count = hand.cardCounts[seat];
                const speech = gc.activeSpeech[seat];

                return (
                  <div key={seat} class={`seat-station pos-${pos}${isTurn ? ' active-turn' : ''}`}>
                    <div class="seat-avatar-wrap">
                      <div class={`avatar-medallion av-${prof.avatarKey}`}>{avatarGlyph(prof.avatarKey)}</div>
                      {isDealer && (
                        <span class="dealer-coin" title="Dealer">
                          D
                        </span>
                      )}
                    </div>
                    <div class="seat-info">
                      <div class="seat-name-line">
                        <span class="seat-name">{prof.name}</span>
                        {pos === 'top' && seat !== gc.mySeat && count > 0 && (
                          <div class="mini-fan" aria-label={`${count} cards`}>
                            {Array.from({ length: Math.min(count, 4) }).map((_, i) => (
                              <span key={i} class="salon-card-back" />
                            ))}
                          </div>
                        )}
                      </div>
                      <div class="seat-sub-line">
                        <span class={`team-dot ${gc.teamOfSeat(seat) === 0 ? 'a' : 'b'}`} style={{ marginRight: 0 }} />
                        {hand.phase === 'BIDDING' && lastBid !== undefined ? (
                          <span class={`seat-bid-chip${lastBid === 'PASS' ? ' pass' : ''}`}>
                            {lastBid === 'PASS' ? t.pass : `${t.bid} ${lastBid}`}
                          </span>
                        ) : isBidder ? (
                          <span class="seat-bid-chip tabular">{hand.highestBid}</span>
                        ) : seat === gc.mySeat && isTurn ? (
                          <span style={{ color: 'var(--gold-hi)', fontWeight: 700 }}>{t.yourTurn}</span>
                        ) : (
                          <span class="tabular">{count} cards</span>
                        )}
                      </div>
                    </div>
                    {speech && <div class="speech-bubble">{speech}</div>}
                  </div>
                );
              })}

              {/* Center Trick Arena */}
              <div class="trick-arena">
                {winFlash && (
                  <>
                    <div key={`sw-${winFlash.key}`} class="trick-win-sweep" />
                    <div key={`bn-${winFlash.key}`} class="trick-win-banner">
                      {winFlash.label}
                    </div>
                  </>
                )}

                {hand.phase === 'PLAYING' && hand.currentTrick.plays.length > 0 && (
                  <>
                    {hand.currentTrick.plays.map((play) => (
                      <div key={`${play.seat}-${play.card.id}`} class={`trick-slot ${slotOfSeat(play.seat)}`}>
                        <PlayingCard
                          card={play.card}
                          fourColor={gc.fourColor}
                          points={gc.pointsOf(play.card)}
                          className="trick-card-enter"
                        />
                      </div>
                    ))}
                    {hand.currentTrick.points > 0 && (
                      <div class="trick-pts-pill tabular">
                        +{hand.currentTrick.points} {t.points}
                      </div>
                    )}
                  </>
                )}

                {hand.phase === 'WAITING_DEAL' && (
                  <button class="btn-gold btn-sm" onClick={gc.nextHand}>
                    {t.startMatch}
                  </button>
                )}
                {hand.phase === 'PLAYING' && hand.currentTrick.plays.length === 0 && !winFlash && (
                  <div class="arena-phase-prompt">
                    {gc.isMyTurn ? t.leadPlay : `${gc.seatLabel(hand.turnSeat)}…`}
                  </div>
                )}

                {hand.phase === 'BIDDING' && !gc.isMyTurn && (
                  <div class="arena-phase-prompt">{t.waitingBid}</div>
                )}
                {hand.phase === 'CHOOSE_TRUMP' && !gc.canChooseTrump && (
                  <div class="arena-phase-prompt">{t.waitingTrump}</div>
                )}
                {hand.phase === 'DOUBLE_REDOUBLE' &&
                  !gc.canDouble &&
                  !gc.canPassDouble &&
                  !gc.canRedouble &&
                  !gc.canPassRedouble &&
                  !gc.canSingleHand && <div class="arena-phase-prompt">{t.waitingDouble}</div>}
              </div>

              {/* ============================================================
                  SMOKED-GLASS FLOATING CONSOLE (Bidding / Trump / Double / Outcome)
                  ============================================================ */}
              {hand.phase === 'BIDDING' && (gc.canBidAmounts.length > 0 || gc.canPassBid) && (
                <div class="auction-console">
                  <h2 class="console-title">{t.placeBid}</h2>
                  <p class="console-sub tabular">
                    {hand.highestBid !== null
                      ? `High bid: ${hand.highestBid} (${hand.highestBidder !== null ? gc.seatLabel(hand.highestBidder) : ''})`
                      : `Min ${gc.rules.minBid} • Max ${gc.maxBid}`}
                  </p>
                  <div class="bid-grid">
                    {gc.canBidAmounts.map((amt) => (
                      <button key={amt} class="bid-btn tabular" onClick={() => gc.placeBid(amt)}>
                        {amt}
                      </button>
                    ))}
                  </div>
                  <div class="bid-actions-row">
                    <span style={{ fontSize: '11px', color: 'var(--ink-dim)' }}>Hand #{hand.handNumber}</span>
                    {gc.canPassBid && (
                      <button class="btn-danger-ghost" onClick={gc.passBid}>
                        {t.pass}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {hand.phase === 'CHOOSE_TRUMP' && gc.canChooseTrump && (
                <div class="auction-console">
                  <h2 class="console-title">{t.chooseTrump}</h2>
                  <p class="console-sub">{t.chooseTrumpSub}</p>
                  <div class="trump-suit-grid">
                    {(['S', 'H', 'D', 'C'] as Suit[]).map((s) => (
                      <button
                        key={s}
                        class={`trump-suit-btn s-${s}${gc.fourColor ? ' four-color' : ''}`}
                        onClick={() => gc.chooseTrump(s)}
                      >
                        <span class="ts-glyph">{SUIT_SYMBOL[s]}</span>
                        <span class="ts-name">{SUIT_NAME[gc.lang][s]}</span>
                      </button>
                    ))}
                  </div>
                  {gc.canSeventhCard && (
                    <button class="btn-glass" style={{ width: '100%' }} onClick={gc.chooseSeventhCardTrump}>
                      <span style={{ color: 'var(--gold-hi)' }}>◆</span>
                      <span>{t.useSeventh}</span>
                    </button>
                  )}
                </div>
              )}

              {hand.phase === 'DOUBLE_REDOUBLE' &&
                (gc.canDouble || gc.canPassDouble || gc.canRedouble || gc.canPassRedouble || gc.canSingleHand) && (
                  <div class="auction-console">
                    <h2 class="console-title">{t.doubleStage}</h2>
                    <p class="console-sub tabular">
                      {t.bid}: {hand.highestBid} • Multiplier ×{hand.doubleLevel}
                    </p>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                      {gc.canDouble && (
                        <button class="btn-gold btn-sm" onClick={() => gc.dispatch({ type: 'DOUBLE' })}>
                          {t.doubleBtn}
                        </button>
                      )}
                      {gc.canRedouble && (
                        <button class="btn-gold btn-sm" onClick={() => gc.dispatch({ type: 'REDOUBLE' })}>
                          {t.redoubleBtn}
                        </button>
                      )}
                      {gc.canSingleHand && (
                        <button class="btn-glass btn-sm" onClick={() => gc.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                          {t.singleHand}
                        </button>
                      )}
                      {gc.canPassDouble && (
                        <button class="btn-glass btn-sm" onClick={() => gc.dispatch({ type: 'PASS_DOUBLE' })}>
                          {t.pass}
                        </button>
                      )}
                      {gc.canPassRedouble && (
                        <button class="btn-glass btn-sm" onClick={() => gc.dispatch({ type: 'PASS_REDOUBLE' })}>
                          {t.pass}
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {(hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') && hand.outcome && (
                <div class="auction-console">
                  <h2 class="console-title">{hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver}</h2>
                  {hand.outcome.type === 'REDEAL' ? (
                    <>
                      <div class="outcome-banner redeal">
                        {t.redeal}: {formatRedealReason(hand.outcome.reason)}
                      </div>
                      <button class="btn-gold" onClick={gc.nextHand}>
                        {t.nextHand}
                      </button>
                    </>
                  ) : (
                    <>
                      <div class={`outcome-banner ${hand.outcome.madeContract ? 'win' : 'loss'}`}>
                        {hand.outcome.madeContract ? t.contractMade : t.contractFailed} (
                        {hand.outcome.gamePointsDelta > 0 ? `+${hand.outcome.gamePointsDelta}` : hand.outcome.gamePointsDelta})
                      </div>
                      <div class="outcome-score-grid">
                        <div class="outcome-stat">
                          <div class="lbl">{t.bidders}</div>
                          <div class="val tabular">
                            {hand.outcome.bidderPoints}/{hand.outcome.effectiveTarget}
                          </div>
                        </div>
                        <div class="outcome-stat">
                          <div class="lbl">{t.defenders}</div>
                          <div class="val tabular">{hand.outcome.defenderPoints}</div>
                        </div>
                      </div>
                      {hand.phase === 'MATCH_OVER' ? (
                        <>
                          <div class="console-sub" style={{ color: 'var(--gold-hi)', fontWeight: 700, marginTop: '2px' }}>
                            {gc.view?.winnerTeam === 0 ? t.teamA : t.teamB} wins ({teamScores[0]} — {teamScores[1]})
                          </div>
                          <button class="btn-gold" onClick={gc.rematch}>
                            {t.rematch}
                          </button>
                        </>
                      ) : (
                        <button class="btn-gold" onClick={gc.nextHand}>
                          {t.nextHand}
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Bottom Action Strip & Dramatic Fanned Hand Arc */}
          <footer class="table-bottom">
            <div class="play-action-strip">
              {gc.canRevealTrump && (
                <button class="action-chip-gold" onClick={gc.revealTrump}>
                  <Icon name="eye" size={13} />
                  <span>{t.revealTrump}</span>
                </button>
              )}
              {gc.canDeclarePair && (
                <button class="action-chip-gold" onClick={gc.declarePair}>
                  <span>♛</span>
                  <span>{t.declarePair}</span>
                </button>
              )}
              {gc.canSingleHand && hand.phase === 'PLAYING' && (
                <button class="action-chip-gold" onClick={() => gc.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                  {t.singleHand}
                </button>
              )}
            </div>

            <div class="fanned-hand" role="group" aria-label="Your hand">
              {gc.sortedHand.map((card, i) => {
                const n = gc.sortedHand.length;
                const mid = (n - 1) / 2;
                const offset = i - mid;
                const maxAngle = n > 6 ? 21 : 12;
                const angle = n > 1 ? (offset / Math.max(mid, 1)) * maxAngle : 0;
                const dropY = Math.pow(Math.abs(offset), 1.7) * (n > 6 ? 4.4 : 2.6);
                const isLegal = hand.phase === 'PLAYING' && gc.legalPlayableIds.has(card.id);
                const isPlayingPhase = hand.phase === 'PLAYING';
                const isSeventh = hand.myHiddenSeventhCardId === card.id && !hand.trumpRevealed;

                return (
                  <div
                    key={card.id}
                    class={`hand-card-wrap${isLegal ? ' legal' : isPlayingPhase ? ' dimmed' : ' static'}`}
                    style={{
                      transform: `translateY(${dropY}px) rotate(${angle.toFixed(2)}deg)`,
                      zIndex: 10 + i
                    }}
                    role={isLegal ? 'button' : undefined}
                    tabIndex={isLegal ? 0 : -1}
                    aria-label={`${card.rank}${SUIT_SYMBOL[card.suit]}${isLegal ? ' (playable)' : ''}`}
                    onClick={() => {
                      if (isLegal) gc.playCard(card.id);
                    }}
                    onKeyDown={(e) => {
                      if (isLegal && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        gc.playCard(card.id);
                      }
                    }}
                  >
                    <PlayingCard
                      card={card}
                      fourColor={gc.fourColor}
                      points={gc.pointsOf(card)}
                      isHiddenSeventh={isSeventh}
                    />
                  </div>
                );
              })}
            </div>
          </footer>
        </main>
      )}

      {/* Emote Popover */}
      {showEmotes && gc.screen === 'table' && (
        <div class="emote-popover">
          {EMOTES.map((line) => (
            <button
              key={line}
              class="emote-btn"
              onClick={() => {
                gc.sendEmote(line);
                setShowEmotes(false);
              }}
            >
              {line}
            </button>
          ))}
        </div>
      )}

      {/* Event Log Drawer */}
      {showLog && (
        <div class="drawer-backdrop" onClick={() => setShowLog(false)}>
          <aside class="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div class="modal-head">
              <h2 class="modal-title">{t.eventLog}</h2>
              <button class="btn-icon" onClick={() => setShowLog(false)} aria-label={t.close}>
                <Icon name="close" size={15} />
              </button>
            </div>
            <div class="event-list">
              {gc.eventLog.length === 0 ? (
                <div style={{ color: 'var(--ink-dim)', fontSize: '12.5px' }}>{t.emptyLog}</div>
              ) : (
                gc.eventLog.map((line, i) => (
                  <div key={i} class="event-item">
                    {line}
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Modals */}
      {modal === 'friends' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-head">
              <h2 class="modal-title">{t.friends}</h2>
              <button class="btn-icon" onClick={() => setModal('none')} aria-label={t.close}>
                <Icon name="close" size={15} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {gc.friends.map((fr) => (
                <div key={fr.id} class="friend-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div class="avatar-medallion av-p1" style={{ width: '36px', height: '36px', fontSize: '14px' }}>
                      {fr.name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--ink-hi)' }}>{fr.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--ink-dim)' }} class="tabular">
                        Rating {fr.rating}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span class={`friend-status ${fr.status}`}>{fr.status.replace('_', ' ')}</span>
                    {fr.status === 'online' && (
                      <button
                        class="btn-glass btn-sm"
                        onClick={() => {
                          setModal('none');
                          gc.createLobby('online');
                        }}
                      >
                        Invite
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {modal === 'rules' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-head">
              <h2 class="modal-title">{t.howToPlay}</h2>
              <button class="btn-icon" onClick={() => setModal('none')} aria-label={t.close}>
                <Icon name="close" size={15} />
              </button>
            </div>
            <div class="rules-card-table">
              {[
                ['J', '3 pts'],
                ['9', '2 pts'],
                ['A', '1 pt'],
                ['10', '1 pt'],
                ['K', '0'],
                ['Q', '0'],
                ['8', '0'],
                ['7', '0']
              ].map(([rank, pts]) => (
                <div key={rank} class="rank-point-chip">
                  <div class="r">{rank}</div>
                  <div class="p">{pts}</div>
                </div>
              ))}
            </div>
            <ul class="rules-list">
              <li>Four players form two partnerships sitting opposite each other (Team A vs Team B).</li>
              <li>32-card deck totaling 28 card points plus +1 bonus for winning the last trick (29 total).</li>
              <li>After the first 4 cards are dealt, players bid for the contract and the winner sets a hidden trump suit.</li>
              <li>Follow the led suit when able. When void, ask to reveal trump to cut in with trump cards.</li>
              <li>Holding both King and Queen of trump allows declaring a Pair after trump is revealed (±4 target shift).</li>
              <li>Reach +{gc.rules.matchTargetScore} match points to win, or fall to −{gc.rules.matchTargetScore} to lose.</li>
            </ul>
          </div>
        </div>
      )}

      {modal === 'settings' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-head">
              <h2 class="modal-title">{t.settings}</h2>
              <button class="btn-icon" onClick={() => setModal('none')} aria-label={t.close}>
                <Icon name="close" size={15} />
              </button>
            </div>
            <div class="rule-row">
              <span>{t.language}</span>
              <div class="rule-seg">
                <button class={gc.lang === 'en' ? 'active' : ''} onClick={() => gc.lang !== 'en' && gc.toggleLang()}>
                  EN
                </button>
                <button class={gc.lang === 'bn' ? 'active' : ''} onClick={() => gc.lang !== 'bn' && gc.toggleLang()}>
                  বাংলা
                </button>
              </div>
            </div>
            <RuleToggle label={t.sound} checked={gc.soundOn} onToggle={gc.toggleSound} />
            <RuleToggle label={t.vibrate} checked={gc.vibrateOn} onToggle={gc.toggleVibrate} />
            <RuleToggle label={t.fourColor} checked={gc.fourColor} onToggle={gc.toggleFourColor} />
          </div>
        </div>
      )}

      {modal === 'lastTrick' && (
        <div class="modal-backdrop" onClick={() => setModal('none')}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="modal-head">
              <h2 class="modal-title">{t.lastTrick}</h2>
              <button class="btn-icon" onClick={() => setModal('none')} aria-label={t.close}>
                <Icon name="close" size={15} />
              </button>
            </div>
            {(() => {
              const lastTr = hand?.lastCompletedTrick ?? null;
              if (!lastTr) {
                return (
                  <div style={{ color: 'var(--ink-dim)', fontSize: '13px', textAlign: 'center', padding: '18px 0' }}>
                    {t.noTricks}
                  </div>
                );
              }
              return (
                <>
                  <div class="last-trick-grid">
                    {lastTr.plays.map((pl) => {
                      const won = pl.seat === lastTr.winner;
                      return (
                        <div key={`${pl.seat}-${pl.card.id}`} class={`last-trick-play${won ? ' winner' : ''}`}>
                          <PlayingCard card={pl.card} fourColor={gc.fourColor} points={gc.pointsOf(pl.card)} />
                          <span>
                            {gc.seatLabel(pl.seat)}
                            {won ? ' ★' : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div class="outcome-banner win tabular">
                    +{lastTr.points} {t.points} — {lastTr.winner !== null ? gc.seatLabel(lastTr.winner) : ''}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {toast && <div class="toast">{toast}</div>}
    </div>
  );
}

function RuleToggle({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <div class="rule-row">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        class={`toggle-switch${checked ? ' on' : ''}`}
        onClick={onToggle}
      />
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
