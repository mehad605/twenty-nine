import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useGameController, type LabLang } from '@lab/shared/useGameController';
import type { Card, Seat, Suit } from '@twenty9/engine';

/* ==========================================================================
   Copy & Localization (EN / BN)
   ========================================================================== */

const COPY = {
  en: {
    brand: 'Monsoon Courtyard',
    title: 'Twenty-Nine',
    subtitle: 'The classic four-player partnership trick game of Bengal, set on sun-washed limestone after rain.',
    nicknamePlaceholder: 'Your name',
    avatarLabel: 'Emblem',
    playBots: 'Play vs Bots',
    hostOnline: 'Host Online',
    hostLan: 'Host Local Wi-Fi',
    joinPlaceholder: 'Room code',
    joinBtn: 'Join',
    friends: 'Friends',
    howToPlay: 'How to Play',
    settings: 'Settings',
    sampleNote: 'Bid 16–28',
    samplePts: 'J=3 · 9=2 · A=1 · 10=1',
    lobbyTitle: 'Courtyard Table',
    onlineMode: 'Online Room',
    lanMode: 'Local Wi-Fi',
    copy: 'Copy',
    copied: 'Copied',
    locked: 'Locked',
    unlocked: 'Open',
    seatHint: 'Tap any seat to switch places',
    rulesTitle: 'House Rules',
    startMatch: 'Start Match',
    leave: 'Leave',
    you: 'You',
    partner: 'Partner',
    teamA: 'Team A',
    teamB: 'Team B',
    bid: 'Bid',
    target: 'Target',
    trump: 'Trump',
    trumpHidden: 'Hidden',
    seventhLock: '7th Card',
    bidding: 'Bidding',
    chooseTrump: 'Choose Trump',
    doublePhase: 'Double / Redouble',
    playing: 'Play Trick',
    pass: 'Pass',
    double: 'Double ×2',
    redouble: 'Redouble ×4',
    singleHand: 'Single Hand',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare K+Q',
    lastTrick: 'Last Trick',
    log: 'Log',
    emotes: 'Emotes',
    close: 'Close',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    waitingFor: 'Waiting for',
    toBid: 'to bid',
    toChooseTrump: 'to set trump',
    toDecide: 'to decide',
    toPlay: 'to play',
    handOver: 'Hand Complete',
    matchOver: 'Match Complete',
    redeal: 'Redeal',
    contractMade: 'Contract Made',
    contractFailed: 'Contract Failed',
    bidderPts: 'Bidder Pts',
    defenderPts: 'Defender Pts',
    delta: 'Score Shift',
    noTricksYet: 'No completed trick yet.',
    noEventsYet: 'Events will appear here as the hand unfolds.',
    sound: 'Sound effects',
    vibrate: 'Haptics',
    fourColor: 'Four-color suits',
    language: 'Language',
    invite: 'Invite',
    online: 'Online',
    inGame: 'In game',
    offline: 'Away',
    yourTurn: 'Your turn'
  },
  bn: {
    brand: 'বর্ষা উঠোন',
    title: 'উনত্রিশ',
    subtitle: 'বৃষ্টির পর রোদ-ধোয়া চুনাপাথরের উঠোনে বাংলার চিরচেনা চারজনের অংশীদারি তাসের খেলা।',
    nicknamePlaceholder: 'আপনার নাম',
    avatarLabel: 'প্রতীক',
    playBots: 'বটের সাথে খেলুন',
    hostOnline: 'অনলাইন রুম খুলুন',
    hostLan: 'লোকাল ওয়াই-ফাই',
    joinPlaceholder: 'রুম কোড',
    joinBtn: 'যোগ দিন',
    friends: 'বন্ধুরা',
    howToPlay: 'খেলার নিয়ম',
    settings: 'সেটিংস',
    sampleNote: 'ডাক ১৬–২৮',
    samplePts: 'J=৩ · 9=২ · A=১ · 10=১',
    lobbyTitle: 'উঠোনের টেবিল',
    onlineMode: 'অনলাইন রুম',
    lanMode: 'লোকাল ওয়াই-ফাই',
    copy: 'কপি',
    copied: 'কপি হয়েছে',
    locked: 'তালাবদ্ধ',
    unlocked: 'খোলা',
    seatHint: 'বসার জায়গা বদলাতে যেকোনো আসনে ট্যাপ করুন',
    rulesTitle: 'টেবিলের নিয়ম',
    startMatch: 'খেলা শুরু করুন',
    leave: 'বের হন',
    you: 'আপনি',
    partner: 'সঙ্গী',
    teamA: 'দল ক',
    teamB: 'দল খ',
    bid: 'ডাক',
    target: 'লক্ষ্য',
    trump: 'ট্রাম্প',
    trumpHidden: 'লুকানো',
    seventhLock: '৭ম তাস',
    bidding: 'ডাক চলছে',
    chooseTrump: 'ট্রাম্প বাছাই',
    doublePhase: 'ডাবল / রিডাবল',
    playing: 'পিট খেলা',
    pass: 'পাস',
    double: 'ডাবল ×২',
    redouble: 'রিডাবল ×৪',
    singleHand: 'সিঙ্গেল হ্যান্ড',
    revealTrump: 'ট্রাম্প প্রকাশ',
    declarePair: 'জোড়া (K+Q)',
    lastTrick: 'আগের পিট',
    log: 'বিবরণ',
    emotes: 'বার্তা',
    close: 'বন্ধ করুন',
    nextHand: 'পরের হাত',
    rematch: 'আবার খেলুন',
    waitingFor: 'অপেক্ষায়:',
    toBid: 'ডাক দিচ্ছেন',
    toChooseTrump: 'ট্রাম্প বাছছেন',
    toDecide: 'সিদ্ধান্ত নিচ্ছেন',
    toPlay: 'তাস খেলছেন',
    handOver: 'হাত শেষ',
    matchOver: 'ম্যাচ শেষ',
    redeal: 'পুনরায় বাঁটা',
    contractMade: 'ডাক পূরণ হয়েছে',
    contractFailed: 'ডাক ব্যর্থ হয়েছে',
    bidderPts: 'ডাক দলের পয়েন্ট',
    defenderPts: 'বিপক্ষের পয়েন্ট',
    delta: 'স্কোর পরিবর্তন',
    noTricksYet: 'এখনও কোনো পিট শেষ হয়নি।',
    noEventsYet: 'খেলার বিবরণ এখানে দেখা যাবে।',
    sound: 'শব্দ',
    vibrate: 'কম্পন',
    fourColor: 'চার রঙের প্রতীক',
    language: 'ভাষা',
    invite: 'আমন্ত্রণ',
    online: 'সক্রিয়',
    inGame: 'খেলছেন',
    offline: 'দূরে',
    yourTurn: 'আপনার চাল'
  }
} as const;

const SUIT_NAME: Record<LabLang, Record<Suit, string>> = {
  en: { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' },
  bn: { S: 'ইস্কাপন', H: 'হরত্ন', D: 'রুইতন', C: 'চিড়িতন' }
};

const QUICK_EMOTES: Record<LabLang, readonly string[]> = {
  en: ['Nice play!', 'Your lead', 'Well bid', 'Hold steady', 'Good pair', 'Tough trick'],
  bn: ['দারুণ চাল!', 'আপনার চাল', 'ভালো ডাক', 'ধৈর্য ধরুন', 'চমৎকার জোড়া', 'কঠিন পিট']
};

const SAMPLE_HAND: readonly Card[] = [
  { id: 'JS', suit: 'S', rank: 'J' },
  { id: '9H', suit: 'H', rank: '9' },
  { id: 'AD', suit: 'D', rank: 'A' },
  { id: '10C', suit: 'C', rank: '10' },
  { id: 'QS', suit: 'S', rank: 'Q' }
];

const AVATAR_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const;

/* ==========================================================================
   Custom Botanical Geometric Suit Marks (SVG — zero emoji)
   ========================================================================== */

function SuitMark({ suit, size = 18 }: { suit: Suit; size?: number }) {
  if (suit === 'S') {
    // Pipal / Betel leaf spade
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.2C10.8 5.4 4.2 9.4 4.2 14.3c0 2.9 2.2 4.8 4.6 4.8 1.4 0 2.4-.6 2.8-1.4-.1 1.6-.8 3-2 3.8h4.8c-1.2-.8-1.9-2.2-2-3.8.4.8 1.4 1.4 2.8 1.4 2.4 0 4.6-1.9 4.6-4.8 0-4.9-6.6-8.9-7.8-12.1z" />
      </svg>
    );
  }
  if (suit === 'H') {
    // Lotus twin-petal heart
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 21.1C11.4 20.6 3.5 15.1 3.5 9.2c0-2.9 2.2-5 4.8-5 1.8 0 3.1 1 3.7 2.4.6-1.4 1.9-2.4 3.7-2.4 2.6 0 4.8 2.1 4.8 5 0 5.9-7.9 11.4-8.5 11.9z" />
      </svg>
    );
  }
  if (suit === 'D') {
    // Katan woven facet diamond
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.4L20.2 12 12 21.6 3.8 12 12 2.4z" fill="currentColor" />
        <path d="M12 7.2L16 12l-4 4.8L8 12l4-4.8z" fill="rgba(250,251,246,0.28)" />
      </svg>
    );
  }
  // Jasmine / Chameli three-lobed club
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="7.4" r="3.9" />
      <circle cx="7.4" cy="13.5" r="3.7" />
      <circle cx="16.6" cy="13.5" r="3.7" />
      <path d="M10.9 14.5h2.2l.4 5.2c.1.7.8 1.3 1.5 1.8H9c.7-.5 1.4-1.1 1.5-1.8l.4-5.2z" />
    </svg>
  );
}

/* ==========================================================================
   Botanical Geometric Avatar Glyphs
   ========================================================================== */

function AvatarGlyph({ keyName, size = 18 }: { keyName: string; size?: number }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.7',
    'stroke-linecap': 'round' as const,
    'stroke-linejoin': 'round' as const,
    'aria-hidden': true
  };
  switch (keyName) {
    case 'p2':
      return (
        <svg {...props}>
          <path d="M12 3c4.2 3.2 6.5 7 6.5 10.6a6.5 6.5 0 1 1-13 0C5.5 10 7.8 6.2 12 3z" />
          <path d="M12 9v8" />
        </svg>
      );
    case 'p3':
      return (
        <svg {...props}>
          <path d="M7 20V5M17 20V8M7 11c2.2 0 4-1.6 4-3.5M17 14c-2.2 0-4-1.6-4-3.5" />
          <path d="M4 20h16" />
        </svg>
      );
    case 'p4':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="2.2" />
          <path d="M12 3.5c2 2.2 2 4.3 0 6.3-2-2-2-4.1 0-6.3z" />
          <path d="M12 14.2c2 2 2 4.1 0 6.3-2-2.2-2-4.3 0-6.3z" />
          <path d="M3.5 12c2.2-2 4.3-2 6.3 0-2 2-4.1 2-6.3 0z" />
          <path d="M14.2 12c2-2 4.1-2 6.3 0-2.2 2-4.3 2-6.3 0z" />
        </svg>
      );
    case 'p5':
      return (
        <svg {...props}>
          <path d="M12 3.2L19 14a7 7 0 1 1-14 0L12 3.2z" />
        </svg>
      );
    case 'p6':
      return (
        <svg {...props}>
          <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      );
    default:
      // Lotus crest
      return (
        <svg {...props}>
          <path d="M12 4.5c2.2 2.6 3.2 5.4 3.2 8.2a3.2 3.2 0 1 1-6.4 0c0-2.8 1-5.6 3.2-8.2z" />
          <path d="M5 10.2c2.6.6 4.8 2.4 6 5.2-3.4.3-6.1-1.3-6-5.2z" />
          <path d="M19 10.2c-2.6.6-4.8 2.4-6 5.2 3.4.3 6.1-1.3 6-5.2z" />
          <path d="M6 19h12" />
        </svg>
      );
  }
}

/* ==========================================================================
   Consistent Stroke UI Icons (zero emoji)
   ========================================================================== */

const iconBase = {
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '1.7',
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const,
  'aria-hidden': true
};

const Icon = {
  Ripples: ({ s = 18 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <circle cx="12" cy="12" r="2.4" />
      <circle cx="12" cy="12" r="6" opacity="0.7" />
      <circle cx="12" cy="12" r="9.5" opacity="0.4" />
    </svg>
  ),
  Play: ({ s = 16 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <polygon points="7 5 19 12 7 19 7 5" fill="currentColor" stroke="none" />
    </svg>
  ),
  Globe: ({ s = 16 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  ),
  Wifi: ({ s = 16 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M5 12.6a10 10 0 0 1 14 0M8.5 16.1a5 5 0 0 1 7 0" />
      <circle cx="12" cy="19" r="1.2" fill="currentColor" stroke="none" />
      <path d="M2.5 9.2a14 14 0 0 1 19 0" />
    </svg>
  ),
  Users: ({ s = 16 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <circle cx="16.5" cy="9.5" r="2.3" />
      <path d="M16.5 14a4.5 4.5 0 0 1 4 4.5" />
    </svg>
  ),
  Book: ({ s = 16 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
      <path d="M8 7h8M8 11h6" />
    </svg>
  ),
  Sliders: ({ s = 16 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  ),
  ArrowLeft: ({ s = 16 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  ),
  Copy: ({ s = 15 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </svg>
  ),
  Check: ({ s = 15 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  Lock: ({ s = 15 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  ),
  Unlock: ({ s = 15 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 7.6-1.7" />
    </svg>
  ),
  Clock: ({ s = 14 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  History: ({ s = 15 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 8v4l2.5 1.5" />
    </svg>
  ),
  List: ({ s = 15 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M8 6h12M8 12h12M8 18h12" />
      <circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  Chat: ({ s = 15 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M20 12a7.5 7.5 0 0 1-11.2 6.5L4 20l1.4-4.2A7.5 7.5 0 1 1 20 12z" />
    </svg>
  ),
  Close: ({ s = 16 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  Eye: ({ s = 15 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  ),
  Spark: ({ s = 14 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...iconBase}>
      <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" />
    </svg>
  )
};

/* ==========================================================================
   Playing Card View
   ========================================================================== */

function PlayingCard({
  card,
  size = 'hand',
  fourColor,
  playable,
  dimmed,
  showPoints,
  isSeventhSeal,
  onClick,
  ariaLabel
}: {
  card: Card;
  size?: 'hero' | 'hand' | 'trick' | 'mini';
  fourColor: boolean;
  playable?: boolean;
  dimmed?: boolean;
  showPoints?: number;
  isSeventhSeal?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const cornerSuitSize = size === 'hero' ? 14 : size === 'hand' ? 12 : size === 'trick' ? 11 : 9;
  const centerSuitSize = size === 'hero' ? 40 : size === 'hand' ? 28 : size === 'trick' ? 25 : 18;
  const cls = [
    'mc-card',
    `mc-card--${size}`,
    `mc-card--suit-${card.suit}`,
    fourColor ? 'mc-card--four-color' : '',
    playable ? 'mc-card--playable' : '',
    dimmed ? 'mc-card--dimmed' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <div class="mc-card-corner">
        <span class="mc-card-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={cornerSuitSize} />
      </div>
      <div class="mc-card-body">
        <SuitMark suit={card.suit} size={centerSuitSize} />
      </div>
      <div class="mc-card-corner mc-card-corner--bottom" aria-hidden="true">
        <span class="mc-card-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={cornerSuitSize} />
      </div>
      {typeof showPoints === 'number' && showPoints > 0 && (
        <span class="mc-card-pts-dot">+{showPoints}</span>
      )}
      {isSeventhSeal && <span class="mc-card-seventh-seal">7th</span>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        class={cls}
        onClick={onClick}
        disabled={!playable}
        aria-label={ariaLabel ?? `${card.rank} of ${SUIT_NAME.en[card.suit]}`}
      >
        {content}
      </button>
    );
  }
  return (
    <div class={cls} aria-label={ariaLabel ?? `${card.rank} of ${SUIT_NAME.en[card.suit]}`}>
      {content}
    </div>
  );
}

/* ==========================================================================
   Helper: Suit Color Class for UI buttons
   ========================================================================== */

function suitPickClass(suit: Suit, fourColor: boolean): string {
  if (suit === 'H') return 'mc-suit-pick mc-suit-pick--red';
  if (suit === 'D') return fourColor ? 'mc-suit-pick mc-suit-pick--ochre' : 'mc-suit-pick mc-suit-pick--red';
  if (suit === 'C') return fourColor ? 'mc-suit-pick mc-suit-pick--teal' : 'mc-suit-pick mc-suit-pick--pine';
  return 'mc-suit-pick mc-suit-pick--pine';
}

/* ==========================================================================
   Main Application Component
   ========================================================================== */

type DrawerKind = null | 'settings' | 'friends' | 'howto' | 'lastTrick' | 'log' | 'emotes';

export function VariantApp() {
  const game = useGameController('Ananya');
  const t = COPY[game.lang];

  const [joinInput, setJoinInput] = useState('');
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [invitedIds, setInvitedIds] = useState<ReadonlySet<string>>(new Set());

  // Signature Trick-Win Water Ripple counter
  const [rippleKey, setRippleKey] = useState(0);
  const prevTrickCountRef = useRef(0);
  const completedCount = game.view?.hand?.completedTricks.length ?? 0;

  useEffect(() => {
    if (game.screen === 'table' && completedCount > prevTrickCountRef.current) {
      setRippleKey((k) => k + 1);
    }
    prevTrickCountRef.current = completedCount;
  }, [completedCount, game.screen]);

  const handleCopyCode = () => {
    try {
      navigator.clipboard?.writeText(game.roomCode).catch(() => {});
    } catch {
      /* ignore clipboard unavailability */
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const toggleInvite = (id: string) => {
    setInvitedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const hand = game.view?.hand ?? null;
  const isEndOverlay = hand?.phase === 'HAND_OVER' || hand?.phase === 'MATCH_OVER';

  // Relative seat ordering around table (always human at South)
  const seatPositions = useMemo(() => {
    return {
      south: game.mySeat,
      west: game.rightSeat,
      north: game.partnerSeat,
      east: game.leftSeat
    };
  }, [game.mySeat, game.leftSeat, game.partnerSeat, game.rightSeat]);

  const relativeSideOf = (seat: Seat): 'north' | 'south' | 'east' | 'west' => {
    if (seat === seatPositions.north) return 'north';
    if (seat === seatPositions.south) return 'south';
    if (seat === seatPositions.east) return 'east';
    return 'west';
  };

  const currentTrickPts = useMemo(() => {
    if (!hand) return 0;
    return hand.currentTrick.plays.reduce((sum, p) => sum + game.pointsOf(p.card), 0);
  }, [hand, game.pointsOf]);

  return (
    <div class="mc-root" data-lang={game.lang}>
      {/* Subtle ambient courtyard ripples on Home & Lobby */}
      {game.screen !== 'table' && (
        <div class="mc-ripples-layer" aria-hidden="true">
          <div class="mc-ripple-ring mc-ripple-ring--home-1" />
          <div class="mc-ripple-ring mc-ripple-ring--home-2 mc-ripple-ring--breathe" />
          <div class="mc-ripple-ring mc-ripple-ring--home-3" />
          <div class="mc-ripple-ring mc-ripple-ring--home-4" />
        </div>
      )}

      {/* ==================================================================
          HOME SCREEN
          ================================================================== */}
      {game.screen === 'home' && (
        <div class="mc-home">
          <header class="mc-home-header">
            <div class="mc-brand-mark">
              <span class="mc-brand-glyph">
                <Icon.Ripples s={18} />
              </span>
              <span>{t.brand}</span>
            </div>

            <div class="mc-home-utils">
              <button
                type="button"
                class="mc-icon-btn"
                onClick={game.toggleLang}
                aria-label="Toggle language"
              >
                {game.lang === 'en' ? 'বাংলা' : 'EN'}
              </button>
              <button
                type="button"
                class="mc-icon-btn"
                onClick={() => setDrawer('howto')}
                aria-label={t.howToPlay}
              >
                <Icon.Book s={15} />
                <span>{t.howToPlay}</span>
              </button>
              <button
                type="button"
                class="mc-icon-btn"
                onClick={() => setDrawer('settings')}
                aria-label={t.settings}
              >
                <Icon.Sliders s={15} />
              </button>
            </div>
          </header>

          <main class="mc-home-main">
            {/* Left column — calm action dock */}
            <section class="mc-home-dock">
              <div>
                <h1 class="mc-display">{t.title}</h1>
                <p class="mc-home-subtitle">{t.subtitle}</p>
              </div>

              <div class="mc-identity-bar">
                <div class="mc-identity-row">
                  <div class="mc-seat-avatar mc-seat-avatar--me" aria-hidden="true">
                    <AvatarGlyph keyName={game.avatarKey} size={20} />
                  </div>
                  <label for="mc-nick" class="mc-sr-only">
                    {t.nicknamePlaceholder}
                  </label>
                  <input
                    id="mc-nick"
                    type="text"
                    class="mc-input"
                    value={game.nickname}
                    maxLength={18}
                    placeholder={t.nicknamePlaceholder}
                    onInput={(e) => game.setNickname((e.target as HTMLInputElement).value)}
                  />
                </div>
                <div class="mc-avatar-strip" role="group" aria-label={t.avatarLabel}>
                  {AVATAR_KEYS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      class={`mc-avatar-btn ${game.avatarKey === k ? 'mc-avatar-btn--selected' : ''}`}
                      onClick={() => game.setAvatarKey(k)}
                      aria-pressed={game.avatarKey === k}
                      aria-label={`Emblem ${k}`}
                    >
                      <AvatarGlyph keyName={k} size={18} />
                    </button>
                  ))}
                </div>
              </div>

              <div class="mc-actions-cluster">
                <button
                  type="button"
                  class="mc-btn mc-btn--primary mc-cta-primary"
                  onClick={game.startBotsMatch}
                >
                  <Icon.Play s={15} />
                  <span>{t.playBots}</span>
                </button>

                <div class="mc-cta-pair">
                  <button
                    type="button"
                    class="mc-btn mc-btn--ceramic"
                    onClick={() => game.createLobby('online')}
                  >
                    <Icon.Globe s={16} />
                    <span>{t.hostOnline}</span>
                  </button>
                  <button
                    type="button"
                    class="mc-btn mc-btn--ceramic"
                    onClick={() => game.createLobby('lan')}
                  >
                    <Icon.Wifi s={16} />
                    <span>{t.hostLan}</span>
                  </button>
                </div>

                <form
                  class="mc-join-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    game.joinLobby(joinInput);
                  }}
                >
                  <label for="mc-join" class="mc-sr-only">
                    {t.joinPlaceholder}
                  </label>
                  <input
                    id="mc-join"
                    type="text"
                    class="mc-input"
                    value={joinInput}
                    maxLength={14}
                    placeholder={t.joinPlaceholder}
                    onInput={(e) => setJoinInput((e.target as HTMLInputElement).value)}
                  />
                  <button type="submit" class="mc-btn mc-btn--tonal">
                    {t.joinBtn}
                  </button>
                </form>
              </div>

              <div class="mc-home-links">
                <button type="button" class="mc-text-link" onClick={() => setDrawer('friends')}>
                  <Icon.Users s={15} />
                  <span>{t.friends}</span>
                </button>
                <button type="button" class="mc-text-link" onClick={() => setDrawer('settings')}>
                  <Icon.Sliders s={15} />
                  <span>{t.settings}</span>
                </button>
              </div>
            </section>

            {/* Right column — live sample hand over concentric stone ring */}
            <section class="mc-home-showcase" aria-label="Sample Twenty-Nine hand">
              <div class="mc-sample-pool">
                <div class="mc-sample-ring mc-sample-ring--outer" aria-hidden="true" />
                <div class="mc-sample-ring mc-sample-ring--inner" aria-hidden="true" />
                <div class="mc-sample-fan">
                  {SAMPLE_HAND.map((card) => (
                    <div key={card.id} class="mc-sample-card-slot">
                      <PlayingCard
                        card={card}
                        size="hero"
                        fourColor={game.fourColor}
                        showPoints={game.pointsOf(card)}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div class="mc-sample-caption">
                <span>{t.sampleNote}</span>
                <span class="mc-dot-sep" aria-hidden="true" />
                <span>{t.samplePts}</span>
              </div>
            </section>
          </main>
        </div>
      )}

      {/* ==================================================================
          LOBBY SCREEN (Courtyard Stone 4-Seat Ring)
          ================================================================== */}
      {game.screen === 'lobby' && (
        <div class="mc-lobby">
          <header class="mc-lobby-header">
            <div class="mc-lobby-title-wrap">
              <button type="button" class="mc-icon-btn" onClick={game.leaveToHome} aria-label={t.leave}>
                <Icon.ArrowLeft s={16} />
              </button>
              <h1 class="mc-lobby-title">{t.lobbyTitle}</h1>
            </div>

            <div class="mc-home-utils">
              <div class="mc-room-strip">
                <span class="mc-room-code">{game.roomCode}</span>
                <button type="button" class="mc-icon-btn mc-icon-btn--ceramic" onClick={handleCopyCode}>
                  {copiedCode ? <Icon.Check s={14} /> : <Icon.Copy s={14} />}
                  <span>{copiedCode ? t.copied : t.copy}</span>
                </button>
              </div>

              <button
                type="button"
                class="mc-pill-toggle"
                aria-pressed={game.locked}
                onClick={() => game.setLocked(!game.locked)}
              >
                {game.locked ? <Icon.Lock s={14} /> : <Icon.Unlock s={14} />}
                <span>{game.locked ? t.locked : t.unlocked}</span>
              </button>
            </div>
          </header>

          <div class="mc-lobby-grid">
            {/* Interactive Courtyard 4-Seat Map */}
            <section class="mc-courtyard-map" aria-label="Courtyard seating">
              <div class="mc-courtyard-center">
                <Icon.Ripples s={20} />
                <span class="mc-courtyard-center-mode">
                  {game.mode === 'lan' ? t.lanMode : t.onlineMode}
                </span>
                <span class="mc-courtyard-center-sub">4 / 4</span>
              </div>

              {(['north', 'west', 'east', 'south'] as const).map((pos) => {
                const seat = seatPositions[pos];
                const profile = game.seats.find((s) => s.seat === seat)!;
                const isMe = seat === game.mySeat;
                const team = game.teamOfSeat(seat);
                return (
                  <button
                    key={seat}
                    type="button"
                    class={`mc-lobby-seat mc-lobby-seat--${pos} ${isMe ? 'mc-lobby-seat--me' : ''}`}
                    onClick={() => game.moveToSeat(seat)}
                  >
                    <div
                      class={`mc-seat-avatar ${isMe ? 'mc-seat-avatar--me' : team === 1 ? 'mc-seat-avatar--team-b' : ''}`}
                    >
                      <AvatarGlyph keyName={profile.avatarKey} size={18} />
                    </div>
                    <span class="mc-lobby-seat-name">{profile.name}</span>
                    <span class="mc-lobby-seat-meta">
                      <span class={`mc-team-dot ${team === 0 ? 'mc-team-dot--a' : 'mc-team-dot--b'}`} />
                      <span>
                        {team === 0 ? t.teamA : t.teamB}
                        {isMe ? ` · ${t.you}` : seat === game.partnerSeat ? ` · ${t.partner}` : ''}
                      </span>
                    </span>
                  </button>
                );
              })}
            </section>

            {/* Open Pill-Switch House Rules */}
            <section class="mc-rules-panel">
              <h2 class="mc-rules-heading">{t.rulesTitle}</h2>

              <div class="mc-rule-group">
                <span class="mc-rule-label">Minimum Bid</span>
                <div class="mc-rule-pills">
                  {([15, 16] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      class="mc-pill-toggle"
                      aria-pressed={game.rules.minBid === v}
                      onClick={() => game.updateRules({ minBid: v })}
                    >
                      <span class="mc-pill-dot" />
                      <span class="tnum">{v}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div class="mc-rule-group">
                <span class="mc-rule-label">Play Direction</span>
                <div class="mc-rule-pills">
                  {(['CCW', 'CW'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      class="mc-pill-toggle"
                      aria-pressed={game.rules.direction === d}
                      onClick={() => game.updateRules({ direction: d })}
                    >
                      <span class="mc-pill-dot" />
                      <span>{d}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div class="mc-rule-group">
                <span class="mc-rule-label">Options</span>
                <div class="mc-rule-pills">
                  <button
                    type="button"
                    class="mc-pill-toggle"
                    aria-pressed={game.rules.allowSeventhCardTrump}
                    onClick={() =>
                      game.updateRules({ allowSeventhCardTrump: !game.rules.allowSeventhCardTrump })
                    }
                  >
                    <span class="mc-pill-dot" />
                    <span>7th-Card Trump</span>
                  </button>
                  <button
                    type="button"
                    class="mc-pill-toggle"
                    aria-pressed={game.rules.allowSingleHand}
                    onClick={() => game.updateRules({ allowSingleHand: !game.rules.allowSingleHand })}
                  >
                    <span class="mc-pill-dot" />
                    <span>Single Hand</span>
                  </button>
                  <button
                    type="button"
                    class="mc-pill-toggle"
                    aria-pressed={game.rules.allowDoubleRedouble}
                    onClick={() =>
                      game.updateRules({ allowDoubleRedouble: !game.rules.allowDoubleRedouble })
                    }
                  >
                    <span class="mc-pill-dot" />
                    <span>Double / Redouble</span>
                  </button>
                  <button
                    type="button"
                    class="mc-pill-toggle"
                    aria-pressed={game.rules.lastTrickBonus}
                    onClick={() => game.updateRules({ lastTrickBonus: !game.rules.lastTrickBonus })}
                  >
                    <span class="mc-pill-dot" />
                    <span>Last Trick +1</span>
                  </button>
                  <button
                    type="button"
                    class="mc-pill-toggle"
                    aria-pressed={game.rules.autoDoubleHighBid}
                    onClick={() =>
                      game.updateRules({ autoDoubleHighBid: !game.rules.autoDoubleHighBid })
                    }
                  >
                    <span class="mc-pill-dot" />
                    <span>Auto-Double 21+</span>
                  </button>
                </div>
              </div>

              <div class="mc-rule-group">
                <span class="mc-rule-label">Turn Timer</span>
                <div class="mc-rule-pills">
                  {([0, 20, 30, 45] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      class="mc-pill-toggle"
                      aria-pressed={game.rules.turnTimerSeconds === sec}
                      onClick={() => game.updateRules({ turnTimerSeconds: sec })}
                    >
                      <span class="mc-pill-dot" />
                      <span class="tnum">{sec === 0 ? 'Off' : `${sec}s`}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <footer class="mc-lobby-footer">
            <span class="mc-setting-desc">{t.seatHint}</span>
            <div class="mc-home-utils">
              <button type="button" class="mc-btn mc-btn--tonal" onClick={game.leaveToHome}>
                {t.leave}
              </button>
              <button type="button" class="mc-btn mc-btn--primary" onClick={game.startMatchFromLobby}>
                <Icon.Play s={15} />
                <span>{t.startMatch}</span>
              </button>
            </div>
          </footer>
        </div>
      )}

      {/* ==================================================================
          TABLE SCREEN (Serene Open Monsoon Courtyard)
          ================================================================== */}
      {game.screen === 'table' && game.view && hand && (
        <div class="mc-table-screen">
          {/* Top Status Ribbon */}
          <header class="mc-topbar">
            <div class="mc-topbar-left">
              <button
                type="button"
                class="mc-icon-btn"
                onClick={game.leaveToHome}
                aria-label={t.leave}
                title={t.leave}
              >
                <Icon.ArrowLeft s={15} />
              </button>

              <div class="mc-scoreboard" aria-label="Match score">
                <span class="mc-team-score">
                  <span class="mc-team-dot mc-team-dot--a" />
                  <span>{t.teamA}</span>
                  <strong>{game.view.teamScores[0]}</strong>
                  <span class="mc-team-pts">({hand.teamCardPoints[0]}p)</span>
                </span>
                <span class="mc-dot-sep" aria-hidden="true" />
                <span class="mc-team-score">
                  <span class="mc-team-dot mc-team-dot--b" />
                  <span>{t.teamB}</span>
                  <strong>{game.view.teamScores[1]}</strong>
                  <span class="mc-team-pts">({hand.teamCardPoints[1]}p)</span>
                </span>
              </div>
            </div>

            <div class="mc-topbar-center">
              <div class="mc-contract-pill">
                <span>
                  {t.bid}: {hand.highestBid ?? '—'}
                </span>
                {hand.effectiveTarget !== null && (
                  <>
                    <span class="mc-dot-sep" aria-hidden="true" />
                    <span>
                      {t.target}: {hand.effectiveTarget}
                    </span>
                  </>
                )}
                {hand.doubleLevel > 1 && (
                  <>
                    <span class="mc-dot-sep" aria-hidden="true" />
                    <span>×{hand.doubleLevel}</span>
                  </>
                )}
                {hand.singleHandSeat !== null && (
                  <>
                    <span class="mc-dot-sep" aria-hidden="true" />
                    <span>SH</span>
                  </>
                )}
                {hand.pairDeclaredByTeam !== null && (
                  <>
                    <span class="mc-dot-sep" aria-hidden="true" />
                    <span>K+Q</span>
                  </>
                )}
              </div>

              <div
                class={`mc-trump-pill ${hand.trumpRevealed ? 'mc-trump-pill--revealed' : ''}`}
                title={t.trump}
              >
                {hand.visibleTrumpSuit ? (
                  <>
                    <SuitMark suit={hand.visibleTrumpSuit} size={14} />
                    <span>
                      {SUIT_NAME[game.lang][hand.visibleTrumpSuit]}
                      {!hand.trumpRevealed ? ' (You)' : ''}
                    </span>
                  </>
                ) : (
                  <>
                    <Icon.Lock s={13} />
                    <span>{hand.isSeventhCardTrump ? t.seventhLock : t.trumpHidden}</span>
                  </>
                )}
              </div>

              {game.rules.turnTimerSeconds > 0 && !isEndOverlay && (
                <div class={`mc-timer-pill ${game.turnSecondsLeft <= 7 ? 'mc-timer-pill--low' : ''}`}>
                  <Icon.Clock s={12} />
                  <span>{game.turnSecondsLeft}s</span>
                </div>
              )}
            </div>

            <div class="mc-topbar-right">
              <button
                type="button"
                class="mc-icon-btn"
                onClick={() => setDrawer('lastTrick')}
                aria-label={t.lastTrick}
                title={t.lastTrick}
              >
                <Icon.History s={15} />
              </button>
              <button
                type="button"
                class="mc-icon-btn"
                onClick={() => setDrawer('log')}
                aria-label={t.log}
                title={t.log}
              >
                <Icon.List s={15} />
              </button>
              <button
                type="button"
                class="mc-icon-btn"
                onClick={() => setDrawer('emotes')}
                aria-label={t.emotes}
                title={t.emotes}
              >
                <Icon.Chat s={15} />
              </button>
              <button
                type="button"
                class="mc-icon-btn"
                onClick={() => setDrawer('settings')}
                aria-label={t.settings}
                title={t.settings}
              >
                <Icon.Sliders s={15} />
              </button>
            </div>
          </header>

          {/* Main Courtyard Table Grid */}
          <main class="mc-arena">
            {(['north', 'west', 'east', 'south'] as const).map((pos) => {
              const seat = seatPositions[pos];
              const profile = game.seats.find((s) => s.seat === seat)!;
              const isTurn = hand.turnSeat === seat && !isEndOverlay;
              const isDealer = hand.dealer === seat;
              const isBidder = hand.highestBidder === seat && hand.highestBid !== null;
              const team = game.teamOfSeat(seat);
              const speech = game.activeSpeech[seat];

              return (
                <div
                  key={seat}
                  class={`mc-seat-plaque mc-seat-plaque--${pos} ${isTurn ? 'mc-seat-plaque--active' : ''}`}
                >
                  {speech && <div class="mc-speech">{speech}</div>}

                  {pos !== 'south' && (
                    <div class={`mc-seat-avatar ${team === 1 ? 'mc-seat-avatar--team-b' : ''}`}>
                      <AvatarGlyph keyName={profile.avatarKey} size={17} />
                    </div>
                  )}

                  <div class="mc-seat-info">
                    <span class="mc-seat-name">
                      {pos === 'south' ? profile.name : profile.name.replace(' (Bot)', '')}
                    </span>
                    <span class="mc-seat-meta">
                      <span class={`mc-team-dot ${team === 0 ? 'mc-team-dot--a' : 'mc-team-dot--b'}`} />
                      <span>{hand.cardCounts[seat]}</span>
                      {isDealer && (
                        <span class="mc-dealer-badge" title="Dealer">
                          D
                        </span>
                      )}
                      {isBidder && <span class="mc-bidder-tag">{hand.highestBid}</span>}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Center Courtyard Water-Ripple Pool & Trick Arena */}
            <div class="mc-pool-wrap">
              <div class="mc-pool-ring mc-pool-ring--3" aria-hidden="true" />
              <div class="mc-pool-ring mc-pool-ring--2" aria-hidden="true" />
              <div class="mc-pool-ring mc-pool-ring--1" aria-hidden="true" />

              {/* Signature expanding water-ripple on trick win */}
              {rippleKey > 0 && (
                <>
                  <div key={`r1-${rippleKey}`} class="mc-win-pulse" aria-hidden="true" />
                  <div key={`r2-${rippleKey}`} class="mc-win-pulse mc-win-pulse--delayed" aria-hidden="true" />
                </>
              )}

              {hand.currentTrick.plays.length === 0 ? (
                <div class="mc-pool-status">
                  <span class="mc-pool-phase">
                    {hand.phase === 'BIDDING'
                      ? t.bidding
                      : hand.phase === 'CHOOSE_TRUMP'
                        ? t.chooseTrump
                        : hand.phase === 'DOUBLE_REDOUBLE'
                          ? t.doublePhase
                          : `Trick #${hand.completedTricks.length + 1}`}
                  </span>
                  <span class="mc-pool-sub">
                    {game.isMyTurn
                      ? t.yourTurn
                      : `${t.waitingFor} ${game.seatLabel(hand.turnSeat).replace(' (Bot)', '')} ${
                          hand.phase === 'BIDDING'
                            ? t.toBid
                            : hand.phase === 'CHOOSE_TRUMP'
                              ? t.toChooseTrump
                              : hand.phase === 'DOUBLE_REDOUBLE'
                                ? t.toDecide
                                : t.toPlay
                        }`}
                  </span>
                </div>
              ) : (
                <>
                  {hand.currentTrick.plays.map((play) => {
                    const side = relativeSideOf(play.seat);
                    const pts = game.pointsOf(play.card);
                    return (
                      <div key={play.card.id} class={`mc-trick-slot mc-trick-slot--${side}`}>
                        <PlayingCard
                          card={play.card}
                          size="trick"
                          fourColor={game.fourColor}
                          showPoints={pts > 0 ? pts : undefined}
                        />
                      </div>
                    );
                  })}
                  {currentTrickPts > 0 && <div class="mc-trick-pts-chip">+{currentTrickPts} pts</div>}
                </>
              )}
            </div>
          </main>

          {/* Contextual Action Ribbon above Hand Tray */}
          <div class="mc-action-ribbon">
            {hand.phase === 'BIDDING' && game.isMyTurn && (
              <div class="mc-ribbon-box">
                <span class="mc-ribbon-label">{t.bid}:</span>
                {game.canBidAmounts.map((amt) => (
                  <button key={amt} type="button" class="mc-bid-btn" onClick={() => game.placeBid(amt)}>
                    {amt}
                  </button>
                ))}
                {game.canPassBid && (
                  <button type="button" class="mc-btn mc-btn--tonal mc-btn--sm" onClick={game.passBid}>
                    {t.pass}
                  </button>
                )}
              </div>
            )}

            {hand.phase === 'CHOOSE_TRUMP' && game.canChooseTrump && (
              <div class="mc-ribbon-box">
                <span class="mc-ribbon-label">{t.chooseTrump}:</span>
                {(['S', 'H', 'D', 'C'] as Suit[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    class={suitPickClass(s, game.fourColor)}
                    onClick={() => game.chooseTrump(s)}
                  >
                    <SuitMark suit={s} size={15} />
                    <span>{SUIT_NAME[game.lang][s]}</span>
                  </button>
                ))}
                {game.canSeventhCard && (
                  <button
                    type="button"
                    class="mc-btn mc-btn--ochre mc-btn--sm"
                    onClick={game.chooseSeventhCardTrump}
                  >
                    <Icon.Spark s={13} />
                    <span>{t.seventhLock}</span>
                  </button>
                )}
              </div>
            )}

            {(game.canDouble || game.canPassDouble || game.canRedouble || game.canPassRedouble || game.canSingleHand) && (
              <div class="mc-ribbon-box">
                {game.canSingleHand && (
                  <button
                    type="button"
                    class="mc-btn mc-btn--ochre mc-btn--sm"
                    onClick={() => game.dispatch({ type: 'DECLARE_SINGLE_HAND' })}
                  >
                    <Icon.Spark s={13} />
                    <span>{t.singleHand}</span>
                  </button>
                )}
                {game.canDouble && (
                  <button
                    type="button"
                    class="mc-btn mc-btn--rose mc-btn--sm"
                    onClick={() => game.dispatch({ type: 'DOUBLE' })}
                  >
                    {t.double}
                  </button>
                )}
                {game.canPassDouble && (
                  <button
                    type="button"
                    class="mc-btn mc-btn--tonal mc-btn--sm"
                    onClick={() => game.dispatch({ type: 'PASS_DOUBLE' })}
                  >
                    {t.pass}
                  </button>
                )}
                {game.canRedouble && (
                  <button
                    type="button"
                    class="mc-btn mc-btn--rose mc-btn--sm"
                    onClick={() => game.dispatch({ type: 'REDOUBLE' })}
                  >
                    {t.redouble}
                  </button>
                )}
                {game.canPassRedouble && (
                  <button
                    type="button"
                    class="mc-btn mc-btn--tonal mc-btn--sm"
                    onClick={() => game.dispatch({ type: 'PASS_REDOUBLE' })}
                  >
                    {t.pass}
                  </button>
                )}
              </div>
            )}

            {hand.phase === 'PLAYING' && (game.canRevealTrump || game.canDeclarePair) && (
              <div class="mc-ribbon-box">
                {game.canRevealTrump && (
                  <button type="button" class="mc-btn mc-btn--ochre mc-btn--sm" onClick={game.revealTrump}>
                    <Icon.Eye s={14} />
                    <span>{t.revealTrump}</span>
                  </button>
                )}
                {game.canDeclarePair && (
                  <button type="button" class="mc-btn mc-btn--primary mc-btn--sm" onClick={game.declarePair}>
                    <Icon.Spark s={13} />
                    <span>{t.declarePair}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Floating Ceramic-White Hand Tray */}
          <footer class="mc-hand-tray" aria-label="Your hand">
            {game.sortedHand.length === 0 ? (
              <span class="mc-hand-empty">—</span>
            ) : (
              <div class="mc-hand-fan">
                {game.sortedHand.map((card) => {
                  const isPlayable = hand.phase === 'PLAYING' && game.legalPlayableIds.has(card.id);
                  const shouldDim = hand.phase === 'PLAYING' && game.isMyTurn && !isPlayable;
                  const pts = game.pointsOf(card);
                  const isSeventhSeal = hand.myHiddenSeventhCardId === card.id && !hand.trumpRevealed;
                  return (
                    <PlayingCard
                      key={card.id}
                      card={card}
                      size="hand"
                      fourColor={game.fourColor}
                      playable={isPlayable}
                      dimmed={shouldDim}
                      showPoints={pts > 0 ? pts : undefined}
                      isSeventhSeal={isSeventhSeal}
                      onClick={() => {
                        if (isPlayable) game.playCard(card.id);
                      }}
                    />
                  );
                })}
              </div>
            )}
          </footer>

          {/* Hand Over / Match Over Outcome Overlay */}
          {isEndOverlay && hand.outcome && (
            <div class="mc-backdrop" role="dialog" aria-modal="true">
              <div class="mc-sheet">
                <div class="mc-sheet-header">
                  <h2 class="mc-sheet-title">
                    {hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver}
                  </h2>
                </div>

                {hand.outcome.type === 'REDEAL' ? (
                  <div class="mc-outcome-badge mc-outcome-badge--redeal">
                    <span>
                      {t.redeal}: {hand.outcome.reason.replaceAll('_', ' ')}
                    </span>
                  </div>
                ) : (
                  <>
                    <div
                      class={`mc-outcome-badge ${
                        hand.outcome.madeContract ? 'mc-outcome-badge--won' : 'mc-outcome-badge--lost'
                      }`}
                    >
                      <span>{hand.outcome.madeContract ? t.contractMade : t.contractFailed}</span>
                      <span>
                        ({hand.outcome.bidderPoints}/{hand.outcome.effectiveTarget})
                      </span>
                    </div>

                    <div class="mc-outcome-grid">
                      <div class="mc-stat-tile">
                        <span class="mc-stat-val">{hand.outcome.bidderPoints}</span>
                        <span class="mc-stat-lbl">{t.bidderPts}</span>
                      </div>
                      <div class="mc-stat-tile">
                        <span class="mc-stat-val">{hand.outcome.defenderPoints}</span>
                        <span class="mc-stat-lbl">{t.defenderPts}</span>
                      </div>
                      <div class="mc-stat-tile">
                        <span class="mc-stat-val">
                          {hand.outcome.gamePointsDelta > 0
                            ? `+${hand.outcome.gamePointsDelta}`
                            : hand.outcome.gamePointsDelta}
                        </span>
                        <span class="mc-stat-lbl">{t.delta}</span>
                      </div>
                    </div>
                  </>
                )}

                <div class="mc-scoreboard" style={{ alignSelf: 'flex-start' }}>
                  <span class="mc-team-score">
                    <span class="mc-team-dot mc-team-dot--a" />
                    <span>{t.teamA}:</span>
                    <strong>{game.view.teamScores[0]}</strong>
                  </span>
                  <span class="mc-dot-sep" aria-hidden="true" />
                  <span class="mc-team-score">
                    <span class="mc-team-dot mc-team-dot--b" />
                    <span>{t.teamB}:</span>
                    <strong>{game.view.teamScores[1]}</strong>
                  </span>
                </div>

                {hand.phase === 'MATCH_OVER' && game.view.winnerTeam !== null && (
                  <p class="mc-setting-name" style={{ margin: 0 }}>
                    {game.view.winnerTeam === 0 ? t.teamA : t.teamB} wins the match.
                  </p>
                )}

                <div class="mc-cta-pair">
                  <button type="button" class="mc-btn mc-btn--tonal" onClick={game.leaveToHome}>
                    {t.leave}
                  </button>
                  {hand.phase === 'MATCH_OVER' ? (
                    <button type="button" class="mc-btn mc-btn--primary" onClick={game.rematch}>
                      {t.rematch}
                    </button>
                  ) : (
                    <button type="button" class="mc-btn mc-btn--primary" onClick={game.nextHand}>
                      {t.nextHand}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================
          SHARED DRAWERS (Settings, Friends, How to Play, Last Trick, Log, Emotes)
          ================================================================== */}
      {drawer !== null && (
        <div
          class="mc-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawer(null);
          }}
        >
          <div class={`mc-sheet ${drawer === 'howto' ? 'mc-sheet--wide' : ''}`}>
            <div class="mc-sheet-header">
              <h2 class="mc-sheet-title">
                {drawer === 'settings' && t.settings}
                {drawer === 'friends' && t.friends}
                {drawer === 'howto' && t.howToPlay}
                {drawer === 'lastTrick' && t.lastTrick}
                {drawer === 'log' && t.log}
                {drawer === 'emotes' && t.emotes}
              </h2>
              <button
                type="button"
                class="mc-icon-btn"
                onClick={() => setDrawer(null)}
                aria-label={t.close}
              >
                <Icon.Close s={16} />
              </button>
            </div>

            {drawer === 'settings' && (
              <div>
                <div class="mc-setting-row">
                  <div>
                    <div class="mc-setting-name">{t.language}</div>
                    <div class="mc-setting-desc">English / বাংলা</div>
                  </div>
                  <button type="button" class="mc-pill-toggle" aria-pressed={game.lang === 'bn'} onClick={game.toggleLang}>
                    <span class="mc-pill-dot" />
                    <span>{game.lang === 'en' ? 'EN' : 'বাংলা'}</span>
                  </button>
                </div>

                <div class="mc-setting-row">
                  <div>
                    <div class="mc-setting-name">{t.sound}</div>
                    <div class="mc-setting-desc">Subtle ceramic & ripple audio</div>
                  </div>
                  <button type="button" class="mc-pill-toggle" aria-pressed={game.soundOn} onClick={game.toggleSound}>
                    <span class="mc-pill-dot" />
                    <span>{game.soundOn ? 'On' : 'Off'}</span>
                  </button>
                </div>

                <div class="mc-setting-row">
                  <div>
                    <div class="mc-setting-name">{t.vibrate}</div>
                    <div class="mc-setting-desc">Tactile turn cues</div>
                  </div>
                  <button type="button" class="mc-pill-toggle" aria-pressed={game.vibrateOn} onClick={game.toggleVibrate}>
                    <span class="mc-pill-dot" />
                    <span>{game.vibrateOn ? 'On' : 'Off'}</span>
                  </button>
                </div>

                <div class="mc-setting-row">
                  <div>
                    <div class="mc-setting-name">{t.fourColor}</div>
                    <div class="mc-setting-desc">Pine, lotus, ochre & teal suits</div>
                  </div>
                  <button type="button" class="mc-pill-toggle" aria-pressed={game.fourColor} onClick={game.toggleFourColor}>
                    <span class="mc-pill-dot" />
                    <span>{game.fourColor ? 'On' : 'Off'}</span>
                  </button>
                </div>
              </div>
            )}

            {drawer === 'friends' && (
              <div class="mc-log-list">
                {game.friends.map((f) => {
                  const invited = invitedIds.has(f.id);
                  return (
                    <div key={f.id} class="mc-friend-row">
                      <div class="mc-friend-info">
                        <span class={`mc-status-dot mc-status-dot--${f.status}`} />
                        <div>
                          <div class="mc-setting-name">{f.name}</div>
                          <div class="mc-setting-desc tnum">
                            {f.status === 'online' ? t.online : f.status === 'in_game' ? t.inGame : t.offline} · {f.rating}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        class="mc-btn mc-btn--tonal mc-btn--sm"
                        disabled={f.status === 'offline' || invited}
                        onClick={() => toggleInvite(f.id)}
                      >
                        {invited ? 'Invited' : t.invite}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {drawer === 'howto' && (
              <ul class="mc-rules-list">
                <li>
                  <strong>Deck & points:</strong> 32 cards (J through 7 in all four suits). J = 3, 9 = 2, A = 1, 10 = 1. Total 28 points plus +1 for winning the last trick (29).
                </li>
                <li>
                  <strong>Auction:</strong> Players bid from 16 (or 15) to 28 on their first four cards. The highest bidder secretly locks the trump suit before the remaining four cards are dealt.
                </li>
                <li>
                  <strong>Follow & reveal:</strong> Follow the led suit if able. When void, you may ask to reveal trump and cut the trick.
                </li>
                <li>
                  <strong>K + Q pair:</strong> Holding both King and Queen of the revealed trump suit lets your team shift the contract target by 4 points.
                </li>
                <li>
                  <strong>Match target:</strong> Reach +6 game points to win, or fall to −6 to concede. Doubles (×2) and redoubles (×4) raise the stake.
                </li>
              </ul>
            )}

            {drawer === 'lastTrick' && (
              <>
                {hand?.lastCompletedTrick ? (
                  <>
                    <div class="mc-last-trick-cards">
                      {hand.lastCompletedTrick.plays.map((p) => {
                        const isWin = hand.lastCompletedTrick?.winner === p.seat;
                        return (
                          <div
                            key={p.card.id}
                            class={`mc-last-trick-entry ${isWin ? 'mc-last-trick-entry--winner' : ''}`}
                          >
                            <PlayingCard
                              card={p.card}
                              size="mini"
                              fourColor={game.fourColor}
                              showPoints={game.pointsOf(p.card) || undefined}
                            />
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              {game.seatLabel(p.seat).replace(' (Bot)', '')}
                              {isWin && <Icon.Check s={12} />}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div class="mc-setting-desc tnum">
                      Won by {game.seatLabel(hand.lastCompletedTrick.winner ?? 0)} (+{hand.lastCompletedTrick.points} pts)
                    </div>
                  </>
                ) : (
                  <p class="mc-setting-desc" style={{ margin: 0 }}>
                    {t.noTricksYet}
                  </p>
                )}
              </>
            )}

            {drawer === 'log' && (
              <div class="mc-log-list">
                {game.eventLog.length === 0 ? (
                  <p class="mc-setting-desc" style={{ margin: 0 }}>
                    {t.noEventsYet}
                  </p>
                ) : (
                  game.eventLog.map((line, idx) => (
                    <div key={`${idx}-${line}`} class="mc-log-item">
                      {line}
                    </div>
                  ))
                )}
              </div>
            )}

            {drawer === 'emotes' && (
              <div class="mc-emote-grid">
                {QUICK_EMOTES[game.lang].map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    class="mc-btn mc-btn--tonal mc-btn--sm"
                    onClick={() => {
                      game.sendEmote(phrase);
                      setDrawer(null);
                    }}
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
