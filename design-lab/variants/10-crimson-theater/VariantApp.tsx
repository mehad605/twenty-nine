import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useGameController } from '@lab/shared/useGameController';
import type { Card, Seat, Suit } from '@twenty9/engine';

const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];

const SUIT_LABEL: Record<Suit, { en: string; bn: string }> = {
  S: { en: 'Spades', bn: 'ইস্কাবন' },
  H: { en: 'Hearts', bn: 'হরতন' },
  D: { en: 'Diamonds', bn: 'রুইতন' },
  C: { en: 'Clubs', bn: 'চিড়িতন' }
};

const AVATAR_KEYS = [
  { key: 'p1', label: 'Crown' },
  { key: 'p2', label: 'Lyre' },
  { key: 'p3', label: 'Mask' },
  { key: 'p4', label: 'Star' },
  { key: 'p5', label: 'Diamond' },
  { key: 'p6', label: 'Lantern' }
] as const;

const EMOTES = {
  en: ['Bravo!', 'Well played', 'Bold bid', 'Trump time?', 'Your lead', 'Close hand!'],
  bn: ['শাবাশ!', 'দারুণ চাল', 'সাহসী ডাক', 'তুরুপ কবে?', 'আপনার চাল', 'জমজমাট হাত!']
};

const COPY = {
  en: {
    brand: 'Mahogany Velvet',
    title: 'Twenty-Nine',
    desc: 'An intimate candlelit parlor edition of the classic South Asian trick-taking game. Call your contract, lock hidden trump, and take the final curtain.',
    nicknamePh: 'Your stage name',
    playBots: 'Play vs Bots',
    hostOnline: 'Host Online',
    hostWifi: 'Host Local Wi-Fi',
    join: 'Join',
    joinPh: 'Room code (e.g. DHK-29A)',
    friends: 'Friends',
    howToPlay: 'How to Play',
    settings: 'Settings',
    lobbyTitle: 'Balcony Seating',
    rulesTitle: 'House Rules',
    startMatch: 'Curtain Up — Start',
    backHome: 'Playbill',
    copyCode: 'Copy',
    copied: 'Room code copied',
    locked: 'Locked',
    unlocked: 'Open',
    you: 'You',
    partner: 'Partner',
    teamA: 'Team A',
    teamB: 'Team B',
    seatHint: 'Select any balcony seat to switch places.',
    minBid: 'Minimum Bid',
    direction: 'Play Order',
    lastTrickBonus: 'Last Trick Bonus (+1)',
    seventhTrump: '7th-Card Trump',
    singleHand: 'Single Hand',
    doubleRedouble: 'Double / Redouble',
    autoDouble: 'Auto-Double (21+)',
    redealZero: 'Redeal on 0-pt Hand',
    turnTimer: 'Turn Timer',
    targetScore: 'Match Target',
    on: 'On',
    off: 'Off',
    bid: 'Bid',
    pass: 'Pass',
    target: 'Target',
    trump: 'Trump',
    hidden: 'Hidden',
    chooseTrump: 'Choose hidden trump',
    seventhCardBtn: '7th-Card Trump',
    doubleBtn: 'Double ×2',
    redoubleBtn: 'Redouble ×4',
    singleHandBtn: 'Single Hand',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare Pair (K+Q)',
    yourTurn: 'Your turn to play',
    waiting: 'Waiting for',
    biddingPrompt: 'Place your bid',
    doublePrompt: 'Double or pass',
    redoublePrompt: 'Redouble or pass',
    handOver: 'Act Concluded',
    matchOver: 'Final Curtain',
    made: 'Contract Made',
    failed: 'Contract Failed',
    redeal: 'Hand Redealt',
    bidderPts: 'Bidder Points',
    defenderPts: 'Defender Points',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    lastTrick: 'Last Trick',
    eventLog: 'Play Log',
    emotes: 'Emotes',
    noTrickYet: 'No completed trick yet.',
    noEvents: 'No actions recorded yet.',
    sound: 'Sound Effects',
    vibrate: 'Haptics',
    fourColor: 'Four-Color Suits',
    language: 'Language',
    avatarTitle: 'Choose Emblem',
    leaveTable: 'Leave',
    leadTip: 'Play any highlighted card',
    online: 'Online',
    inGame: 'In Game',
    offline: 'Away',
    invite: 'Invite',
    invited: 'Invite queued'
  },
  bn: {
    brand: 'মাহোগানি ভেলভেট',
    title: 'টোয়েন্টি-নাইন (২৯)',
    desc: 'মোমবাতি-আলোয় মোড়া আসরে দক্ষিণ এশিয়ার জনপ্রিয় তাস খেলা। ডাক দিন, গোপন তুরুপ লক করুন আর শেষ পিঠ জিতুন।',
    nicknamePh: 'আপনার নাম',
    playBots: 'বটের সাথে খেলুন',
    hostOnline: 'অনলাইন টেবিল খুলুন',
    hostWifi: 'লোকাল ওয়াই-ফাই',
    join: 'যোগ দিন',
    joinPh: 'রুম কোড (যেমন DHK-29A)',
    friends: 'বন্ধুরা',
    howToPlay: 'নিয়মাবলি',
    settings: 'সেটিংস',
    lobbyTitle: 'আসন বিন্যাস',
    rulesTitle: 'টেবিলের নিয়ম',
    startMatch: 'খেলা শুরু করুন',
    backHome: 'হোম',
    copyCode: 'কপি',
    copied: 'রুম কোড কপি হয়েছে',
    locked: 'লক করা',
    unlocked: 'খোলা',
    you: 'আপনি',
    partner: 'সঙ্গী',
    teamA: 'দল এ',
    teamB: 'দল বি',
    seatHint: 'বসার জায়গা বদলাতে যেকোনো আসনে ক্লিক করুন।',
    minBid: 'ন্যূনতম ডাক',
    direction: 'খেলার দিক',
    lastTrickBonus: 'শেষ পিঠ বোনাস (+১)',
    seventhTrump: '৭ম তাসের তুরুপ',
    singleHand: 'সিঙ্গেল হ্যান্ড',
    doubleRedouble: 'ডাবল / রিডাবল',
    autoDouble: 'অটো-ডাবল (২১+)',
    redealZero: '০ পয়েন্টে রিডিল',
    turnTimer: 'চালের সময়',
    targetScore: 'ম্যাচ টার্গেট',
    on: 'চালু',
    off: 'বন্ধ',
    bid: 'ডাক',
    pass: 'পাস',
    target: 'টার্গেট',
    trump: 'তুরুপ',
    hidden: 'গোপন',
    chooseTrump: 'গোপন তুরুপ বেছে নিন',
    seventhCardBtn: '৭ম তাস তুরুপ',
    doubleBtn: 'ডাবল ×২',
    redoubleBtn: 'রিডাবল ×৪',
    singleHandBtn: 'সিঙ্গেল হ্যান্ড',
    revealTrump: 'তুরুপ খুলুন',
    declarePair: 'জোড়া দেখান (K+Q)',
    yourTurn: 'আপনার চাল',
    waiting: 'অপেক্ষা:',
    biddingPrompt: 'আপনার ডাক দিন',
    doublePrompt: 'ডাবল অথবা পাস',
    redoublePrompt: 'রিডাবল অথবা পাস',
    handOver: 'হাত শেষ',
    matchOver: 'ম্যাচ সমাপ্ত',
    made: 'ডাক উঠেছে',
    failed: 'ডাক ওঠেনি',
    redeal: 'পুনরায় বাঁটা হয়েছে',
    bidderPts: 'ডাকদাতার পয়েন্ট',
    defenderPts: 'বিপক্ষের পয়েন্ট',
    nextHand: 'পরবর্তী হাত',
    rematch: 'আবার খেলুন',
    lastTrick: 'শেষ পিঠ',
    eventLog: 'খেলার বিবরণ',
    emotes: 'ইমোট',
    noTrickYet: 'এখনো কোনো পিঠ শেষ হয়নি।',
    noEvents: 'এখনো কোনো চাল নেই।',
    sound: 'শব্দ',
    vibrate: 'ভাইব্রেশন',
    fourColor: '৪ রঙের তাস',
    language: 'ভাষা',
    avatarTitle: 'প্রতীক বেছে নিন',
    leaveTable: 'প্রস্থান',
    leadTip: 'আলোকিত যেকোনো তাস খেলুন',
    online: 'অনলাইন',
    inGame: 'খেলছে',
    offline: 'অফলাইন',
    invite: 'আমন্ত্রণ',
    invited: 'আমন্ত্রণ পাঠানো হয়েছে'
  }
} as const;

/* =====================================================================
   CUSTOM SVG SUIT MARKS
   ===================================================================== */
function SuitMark({ suit, size = 16, className = '' }: { suit: Suit; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class={className}>
      {suit === 'S' && (
        <path d="M12 2.2C9.2 6.1 4.2 9.4 4.2 13.7a4.3 4.3 0 0 0 6.7 3.5c-.2 1.8-.9 3.1-2.1 4.1h6.4c-1.2-1-1.9-2.3-2.1-4.1a4.3 4.3 0 0 0 6.7-3.5C19.8 9.4 14.8 6.1 12 2.2z" />
      )}
      {suit === 'H' && (
        <path d="M12 20.8S3.6 15.6 3.6 9.4a4.7 4.7 0 0 1 8.4-2.8 4.7 4.7 0 0 1 8.4 2.8c0 6.2-8.4 11.4-8.4 11.4z" />
      )}
      {suit === 'D' && <path d="M12 2.2 20.2 12 12 21.8 3.8 12 12 2.2z" />}
      {suit === 'C' && (
        <path d="M12 2.8a4.2 4.2 0 0 0-3.2 6.9 4.2 4.2 0 1 0 1.9 7.6c-.2 1.7-.9 3-2 4h6.6c-1.1-1-1.8-2.3-2-4a4.2 4.2 0 1 0 1.9-7.6A4.2 4.2 0 0 0 12 2.8z" />
      )}
    </svg>
  );
}

/* =====================================================================
   CRISP MONOLINE ICONS (No Emoji)
   ===================================================================== */
type IconName =
  | 'volume'
  | 'mute'
  | 'vibrate'
  | 'palette'
  | 'users'
  | 'book'
  | 'settings'
  | 'globe'
  | 'wifi'
  | 'play'
  | 'copy'
  | 'lock'
  | 'unlock'
  | 'arrowLeft'
  | 'x'
  | 'clock'
  | 'eye'
  | 'crown'
  | 'log'
  | 'chat'
  | 'history'
  | 'check'
  | 'spark';

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const p = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 1.85,
    'stroke-linecap': 'round' as const,
    'stroke-linejoin': 'round' as const,
    'aria-hidden': true
  };
  switch (name) {
    case 'volume':
      return (
        <svg {...p}>
          <path d="M11 5 6 9H3v6h3l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 6a9 9 0 0 1 0 12" />
        </svg>
      );
    case 'mute':
      return (
        <svg {...p}>
          <path d="M11 5 6 9H3v6h3l5 4V5z" />
          <path d="m16 9 5 6" />
          <path d="m21 9-5 6" />
        </svg>
      );
    case 'vibrate':
      return (
        <svg {...p}>
          <rect x="8" y="4" width="8" height="16" rx="2" />
          <path d="M4 9v6" />
          <path d="M20 9v6" />
        </svg>
      );
    case 'palette':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="9" cy="10" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="10" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="15" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'users':
      return (
        <svg {...p}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 19a6 6 0 0 1 12 0" />
          <circle cx="17" cy="9" r="2.2" />
          <path d="M16.5 14a4.5 4.5 0 0 1 4.5 4.5" />
        </svg>
      );
    case 'book':
      return (
        <svg {...p}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5z" />
          <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.5 9h17" />
          <path d="M3.5 15h17" />
          <path d="M12 3a13 13 0 0 0 0 18" />
          <path d="M12 3a13 13 0 0 1 0 18" />
        </svg>
      );
    case 'wifi':
      return (
        <svg {...p}>
          <path d="M5 12.5a10 10 0 0 1 14 0" />
          <path d="M8.5 16a5 5 0 0 1 7 0" />
          <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'play':
      return (
        <svg {...p}>
          <polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'copy':
      return (
        <svg {...p}>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...p}>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case 'unlock':
      return (
        <svg {...p}>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
        </svg>
      );
    case 'arrowLeft':
      return (
        <svg {...p}>
          <path d="M19 12H5" />
          <path d="m11 6-6 6 6 6" />
        </svg>
      );
    case 'x':
      return (
        <svg {...p}>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...p}>
          <path d="M2.5 12S6.5 5.5 12 5.5 21.5 12 21.5 12 17.5 18.5 12 18.5 2.5 12 2.5 12z" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...p}>
          <path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z" />
        </svg>
      );
    case 'log':
      return (
        <svg {...p}>
          <path d="M8 6h12" />
          <path d="M8 12h12" />
          <path d="M8 18h12" />
          <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'chat':
      return (
        <svg {...p}>
          <path d="M20 14a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8z" />
        </svg>
      );
    case 'history':
      return (
        <svg {...p}>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case 'check':
      return (
        <svg {...p}>
          <path d="m5 12 5 5L19 7" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...p}>
          <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9L12 3z" />
        </svg>
      );
  }
}

/* =====================================================================
   THEATRICAL GEOMETRIC AVATAR MEDALLIONS
   ===================================================================== */
function AvatarMedallion({ avatarKey, size = 34 }: { avatarKey: string; size?: number }) {
  const inner = Math.round(size * 0.54);
  return (
    <span class="avatar-medallion" style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true">
      <svg width={inner} height={inner} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        {avatarKey === 'p1' && <path d="M4 17h16l-1.5-8.5L14 12l-2-5.5L10 12 5.5 8.5 4 17z" />}
        {avatarKey === 'p2' && (
          <>
            <path d="M7 5c0 8 2.2 12 5 12s5-4 5-12" />
            <path d="M9 17h6" />
            <path d="M12 17v3" />
            <path d="M10 6v7" />
            <path d="M14 6v7" />
          </>
        )}
        {avatarKey === 'p3' && (
          <>
            <path d="M5 7c4-2 10-2 14 0v5c0 4.5-3 7.5-7 8.5C8 19.5 5 16.5 5 12V7z" />
            <path d="M9 11h1.5" />
            <path d="M13.5 11H15" />
            <path d="M9.5 15c1.5 1 3.5 1 5 0" />
          </>
        )}
        {avatarKey === 'p4' && (
          <path d="M12 3l2.2 6.8H21l-5.5 4 2.1 6.7-5.6-4.1-5.6 4.1 2.1-6.7-5.5-4h6.8L12 3z" />
        )}
        {avatarKey === 'p5' && (
          <>
            <polygon points="12,3 20,12 12,21 4,12" />
            <polygon points="12,7.5 16,12 12,16.5 8,12" />
          </>
        )}
        {avatarKey !== 'p1' && avatarKey !== 'p2' && avatarKey !== 'p3' && avatarKey !== 'p4' && avatarKey !== 'p5' && (
          <>
            <rect x="8" y="6" width="8" height="11" rx="2" />
            <path d="M10 6V4h4v2" />
            <path d="M9 20h6" />
            <circle cx="12" cy="11.5" r="1.4" fill="currentColor" stroke="none" />
          </>
        )}
      </svg>
    </span>
  );
}

/* =====================================================================
   GILT-EDGED IVORY PLAYING CARD
   ===================================================================== */
function suitColorClass(suit: Suit, fourColor: boolean): string {
  if (fourColor) {
    if (suit === 'H') return 'suit-red';
    if (suit === 'D') return 'suit-blue';
    if (suit === 'C') return 'suit-green';
    return 'suit-dark';
  }
  return suit === 'H' || suit === 'D' ? 'suit-red' : 'suit-dark';
}

function PlayingCard({
  card,
  fourColor,
  points,
  isHiddenSeventh = false,
  mini = false,
  centerSize = 24
}: {
  card: Card;
  fourColor: boolean;
  points?: number;
  isHiddenSeventh?: boolean;
  mini?: boolean;
  centerSize?: number;
}) {
  return (
    <div class={`ivory-card ${suitColorClass(card.suit, fourColor)} ${mini ? 'mini-card' : ''}`}>
      <span class="ivory-card-frame" aria-hidden="true" />
      <div class="ic-corner">
        <span class="ic-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={mini ? 9 : 11} />
      </div>
      <div class="ic-center">
        <SuitMark suit={card.suit} size={centerSize} />
      </div>
      <div class="ic-corner ic-corner-br">
        <span class="ic-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={mini ? 9 : 11} />
      </div>
      {points !== undefined && points > 0 && !mini && (
        <span class="ic-pts tabular" title={`${points} pts`}>
          {points}
        </span>
      )}
      {isHiddenSeventh && (
        <span class="ic-lock-badge" title="7th-Card Trump">
          <Icon name="lock" size={10} />
        </span>
      )}
    </div>
  );
}

const FAN_CARDS: readonly Card[] = [
  { id: 'JS', suit: 'S', rank: 'J' },
  { id: '9H', suit: 'H', rank: '9' },
  { id: 'AD', suit: 'D', rank: 'A' },
  { id: '10C', suit: 'C', rank: '10' }
];

type DrawerKind = null | 'friends' | 'rules' | 'settings' | 'avatar' | 'log' | 'lastTrick' | 'emotes';

export function VariantApp() {
  const c = useGameController('Maruf');
  const t = COPY[c.lang];
  const [joinCode, setJoinCode] = useState('');
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [invitedIds, setInvitedIds] = useState<Record<string, boolean>>({});
  const [trumpPulseKey, setTrumpPulseKey] = useState(0);
  const prevTrumpRevealedRef = useRef<boolean>(false);

  const hand = c.view?.hand ?? null;
  const myTeam = c.teamOfSeat(c.mySeat);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2000);
  };

  // Trigger signature curtain-part reveal animation when trump flips from hidden to revealed
  useEffect(() => {
    const nowRevealed = Boolean(hand?.trumpRevealed);
    if (nowRevealed && !prevTrumpRevealedRef.current) {
      setTrumpPulseKey((k) => k + 1);
    }
    prevTrumpRevealedRef.current = nowRevealed;
  }, [hand?.trumpRevealed]);

  // Close drawer on Escape
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setDrawer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const seatPosition = (seat: Seat): 'bottom' | 'right' | 'top' | 'left' => {
    if (seat === c.mySeat) return 'bottom';
    if (seat === c.leftSeat) return 'left';
    if (seat === c.partnerSeat) return 'top';
    return 'right';
  };

  const spotlightClass = useMemo(() => {
    if (!hand) return 'spot-bottom';
    return `spot-${seatPosition(hand.turnSeat)}`;
  }, [hand?.turnSeat, c.mySeat, c.leftSeat, c.partnerSeat]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(c.roomCode);
    } catch {
      // ignore clipboard errors in sandbox
    }
    showToast(t.copied);
  };

  const handleJoin = (ev: Event) => {
    ev.preventDefault();
    c.joinLobby(joinCode);
  };

  const bidForSeat = (seat: Seat): string | null => {
    if (!hand) return null;
    if (hand.highestBidder === seat && hand.highestBid !== null) {
      return `${t.bid} ${hand.highestBid}`;
    }
    if (hand.passedBidders.includes(seat)) return t.pass;
    return null;
  };

  const renderUtilityBar = () => (
    <div class="topbar-tools">
      <button
        type="button"
        class={`icon-btn ${c.lang === 'bn' ? 'is-active' : ''}`}
        onClick={c.toggleLang}
        aria-label={t.language}
        title={c.lang === 'en' ? 'Switch to Bengali' : 'Switch to English'}
      >
        <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>{c.lang === 'en' ? 'BN' : 'EN'}</span>
      </button>
      <button
        type="button"
        class={`icon-btn ${!c.soundOn ? '' : 'is-active'}`}
        onClick={c.toggleSound}
        aria-label={t.sound}
        title={t.sound}
      >
        <Icon name={c.soundOn ? 'volume' : 'mute'} size={16} />
      </button>
      <button type="button" class="icon-btn" onClick={() => setDrawer('friends')} aria-label={t.friends} title={t.friends}>
        <Icon name="users" size={16} />
      </button>
      <button type="button" class="icon-btn" onClick={() => setDrawer('rules')} aria-label={t.howToPlay} title={t.howToPlay}>
        <Icon name="book" size={16} />
      </button>
      <button type="button" class="icon-btn" onClick={() => setDrawer('settings')} aria-label={t.settings} title={t.settings}>
        <Icon name="settings" size={16} />
      </button>
    </div>
  );

  /* =================================================================
     SCREEN 1: HOME (Proscenium Opera Playbill)
     ================================================================= */
  const renderHome = () => (
    <main class="home-stage">
      <section class="proscenium-shell" aria-label={t.title}>
        {/* Pure geometric proscenium arch hairline */}
        <svg class="proscenium-arch-svg" viewBox="0 0 960 78" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 72 Q480 -48 960 72" fill="none" stroke="rgba(232,193,112,0.28)" stroke-width="1" />
          <path d="M0 77 Q480 -34 960 77" fill="none" stroke="rgba(232,193,112,0.14)" stroke-width="1" />
        </svg>
        <div class="proscenium-spotlight" aria-hidden="true" />

        <header class="home-topbar">
          <div class="brand-mark">
            <SuitMark suit="S" size={18} />
            <span>{t.brand}</span>
          </div>
          {renderUtilityBar()}
        </header>

        <div class="home-body">
          <div class="playbill-hero">
            <h1 class="playbill-numeral tabular">29</h1>
            <h2 class="playbill-title">{t.title}</h2>
            <p class="playbill-desc">{t.desc}</p>

            <div class="identity-bar">
              <button
                type="button"
                onClick={() => setDrawer('avatar')}
                aria-label={t.avatarTitle}
                title={t.avatarTitle}
                style={{ borderRadius: '999px' }}
              >
                <AvatarMedallion avatarKey={c.avatarKey} size={40} />
              </button>
              <input
                class="identity-input"
                type="text"
                value={c.nickname}
                maxLength={18}
                placeholder={t.nicknamePh}
                onInput={(e) => c.setNickname((e.target as HTMLInputElement).value)}
                aria-label={t.nicknamePh}
              />
            </div>

            <div class="play-actions">
              <button type="button" class="btn-gilt" onClick={c.startBotsMatch}>
                <Icon name="play" size={16} />
                <span>{t.playBots}</span>
              </button>

              <div class="play-actions-row">
                <button type="button" class="btn-velvet" onClick={() => c.createLobby('online')}>
                  <Icon name="globe" size={16} />
                  <span>{t.hostOnline}</span>
                </button>
                <button type="button" class="btn-velvet" onClick={() => c.createLobby('lan')}>
                  <Icon name="wifi" size={16} />
                  <span>{t.hostWifi}</span>
                </button>
              </div>

              <form class="join-row" onSubmit={handleJoin}>
                <input
                  class="join-input"
                  type="text"
                  value={joinCode}
                  placeholder={t.joinPh}
                  onInput={(e) => setJoinCode((e.target as HTMLInputElement).value)}
                  aria-label={t.joinPh}
                />
                <button type="submit" class="btn-velvet">
                  {t.join}
                </button>
              </form>
            </div>
          </div>

          <div class="fan-stage" aria-hidden="true">
            <div class="card-fan">
              {FAN_CARDS.map((card) => (
                <div class="fan-card-slot" key={card.id}>
                  <PlayingCard card={card} fourColor={c.fourColor} points={c.pointsOf(card)} centerSize={34} />
                </div>
              ))}
            </div>
            <div class="fan-caption tabular">
              <span>J = 3</span>
              <span>9 = 2</span>
              <span>A = 1</span>
              <span>10 = 1</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );

  /* =================================================================
     SCREEN 2: LOBBY (Tiered Gilded Balcony)
     ================================================================= */
  const renderLobby = () => (
    <main class="lobby-stage">
      <section class="lobby-shell">
        <header class="lobby-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" class="btn-ghost" onClick={c.leaveToHome}>
              <Icon name="arrowLeft" size={15} />
              <span>{t.backHome}</span>
            </button>
            <div class="room-plaque">
              <span class="room-code-text tabular">{c.roomCode}</span>
              <button type="button" class="icon-btn" onClick={handleCopyCode} aria-label={t.copyCode} title={t.copyCode} style={{ width: '30px', height: '30px' }}>
                <Icon name="copy" size={14} />
              </button>
              <button
                type="button"
                class={`btn-ghost ${c.locked ? 'is-active' : ''}`}
                onClick={() => c.setLocked(!c.locked)}
                style={{ minHeight: '30px', padding: '0 9px', fontSize: '0.78rem' }}
              >
                <Icon name={c.locked ? 'lock' : 'unlock'} size={13} />
                <span>{c.locked ? t.locked : t.unlocked}</span>
              </button>
            </div>
          </div>
          {renderUtilityBar()}
        </header>

        <div class="lobby-grid">
          <div>
            <h2 class="section-heading">{t.lobbyTitle}</h2>
            <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--parchment-2)' }}>{t.seatHint}</p>
            <div class="balcony-grid">
              {c.seats.map((profile) => {
                const isMine = profile.seat === c.mySeat;
                const team = c.teamOfSeat(profile.seat);
                return (
                  <button
                    type="button"
                    key={profile.seat}
                    class={`seat-medallion-card ${isMine ? 'is-mine' : ''}`}
                    onClick={() => c.moveToSeat(profile.seat)}
                  >
                    <AvatarMedallion avatarKey={profile.avatarKey} size={44} />
                    <div class="seat-meta">
                      <div class="seat-name-row">
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name}</span>
                        {profile.isHost && <Icon name="crown" size={14} />}
                      </div>
                      <div class="seat-sub">
                        <span class={`team-pill ${team === 1 ? 'team-b' : ''}`}>{team === 0 ? t.teamA : t.teamB}</span>
                        {isMine ? ` · ${t.you}` : profile.seat === c.partnerSeat ? ` · ${t.partner}` : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 class="section-heading">{t.rulesTitle}</h2>
            <div class="rules-panel">
              <div class="rule-row">
                <span class="rule-label">{t.minBid}</span>
                <div class="seg-group">
                  {([15, 16] as const).map((val) => (
                    <button
                      type="button"
                      key={val}
                      class={`seg-btn tabular ${c.rules.minBid === val ? 'is-active' : ''}`}
                      onClick={() => c.updateRules({ minBid: val })}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div class="rule-row">
                <span class="rule-label">{t.direction}</span>
                <div class="seg-group">
                  {(['CCW', 'CW'] as const).map((val) => (
                    <button
                      type="button"
                      key={val}
                      class={`seg-btn ${c.rules.direction === val ? 'is-active' : ''}`}
                      onClick={() => c.updateRules({ direction: val })}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div class="rule-row">
                <span class="rule-label">{t.turnTimer}</span>
                <div class="seg-group">
                  {([0, 20, 30, 45] as const).map((val) => (
                    <button
                      type="button"
                      key={val}
                      class={`seg-btn tabular ${c.rules.turnTimerSeconds === val ? 'is-active' : ''}`}
                      onClick={() => c.updateRules({ turnTimerSeconds: val })}
                    >
                      {val === 0 ? t.off : `${val}s`}
                    </button>
                  ))}
                </div>
              </div>

              <div class="rule-row">
                <span class="rule-label">{t.targetScore}</span>
                <div class="seg-group">
                  {[4, 6, 8, 10].map((val) => (
                    <button
                      type="button"
                      key={val}
                      class={`seg-btn tabular ${c.rules.matchTargetScore === val ? 'is-active' : ''}`}
                      onClick={() => c.updateRules({ matchTargetScore: val })}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              {(
                [
                  ['lastTrickBonus', t.lastTrickBonus],
                  ['allowSeventhCardTrump', t.seventhTrump],
                  ['allowSingleHand', t.singleHand],
                  ['allowDoubleRedouble', t.doubleRedouble],
                  ['autoDoubleHighBid', t.autoDouble],
                  ['redealZeroPointInitialHand', t.redealZero]
                ] as const
              ).map(([key, label]) => {
                const active = Boolean(c.rules[key]);
                return (
                  <div class="rule-row" key={key}>
                    <span class="rule-label">{label}</span>
                    <button
                      type="button"
                      class={`toggle-pill ${active ? 'is-on' : ''}`}
                      onClick={() => c.updateRules({ [key]: !active })}
                    >
                      {active ? t.on : t.off}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <footer class="lobby-footer">
          <span style={{ fontSize: '0.84rem', color: 'var(--parchment-2)' }}>
            {c.mode === 'lan' ? t.hostWifi : t.hostOnline} · {c.seats.length}/4
          </span>
          <button type="button" class="btn-gilt" onClick={c.startMatchFromLobby}>
            <Icon name="play" size={16} />
            <span>{t.startMatch}</span>
          </button>
        </footer>
      </section>
    </main>
  );

  /* =================================================================
     SCREEN 3: TABLE (Theatrical Oval-Arch Parlor)
     ================================================================= */
  const renderTable = () => {
    const view = c.view;
    if (!view || !hand) return null;

    const trumpVisibleSuit = hand.visibleTrumpSuit;
    const isTrumpRevealed = hand.trumpRevealed;
    const targetVal = hand.effectiveTarget ?? hand.highestBid;

    const winnerSeat = hand.currentTrick.winner;

    const statusPrompt = () => {
      if (hand.phase === 'BIDDING') {
        return c.isMyTurn ? t.biddingPrompt : `${t.waiting} ${c.seatLabel(hand.turnSeat)}`;
      }
      if (hand.phase === 'CHOOSE_TRUMP') {
        return c.isMyTurn ? t.chooseTrump : `${t.waiting} ${c.seatLabel(hand.turnSeat)}`;
      }
      if (hand.phase === 'DOUBLE_REDOUBLE') {
        if (c.canDouble || c.canPassDouble) return t.doublePrompt;
        if (c.canRedouble || c.canPassRedouble) return t.redoublePrompt;
        return `${t.waiting} ${c.seatLabel(hand.turnSeat)}`;
      }
      if (hand.phase === 'PLAYING') {
        return c.isMyTurn ? t.yourTurn : `${t.waiting} ${c.seatLabel(hand.turnSeat)}`;
      }
      return hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver;
    };

    return (
      <main class="table-screen">
        {/* Top Scoreboard Ribbon */}
        <header class="scoreboard-bar">
          <div class="sb-left">
            <button type="button" class="btn-ghost" onClick={c.leaveToHome} style={{ minHeight: '34px', padding: '0 10px' }}>
              <Icon name="arrowLeft" size={15} />
              <span>{t.leaveTable}</span>
            </button>
            <div class="score-cluster tabular">
              <div class={`team-score-box ${myTeam === 0 ? 'is-mine' : ''}`}>
                <span class="ts-label">{t.teamA}</span>
                <span class="ts-match">{view.teamScores[0] > 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}</span>
                <span class="ts-pts">{hand.teamCardPoints[0]} pt</span>
              </div>
              <div class={`team-score-box ${myTeam === 1 ? 'is-mine' : ''}`}>
                <span class="ts-label">{t.teamB}</span>
                <span class="ts-match">{view.teamScores[1] > 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}</span>
                <span class="ts-pts">{hand.teamCardPoints[1]} pt</span>
              </div>
            </div>
          </div>

          <div class="sb-center tabular">
            {targetVal !== null && (
              <span class="contract-pill">
                <span>
                  {t.target} {targetVal}
                </span>
                {hand.doubleLevel > 1 && <strong style={{ color: 'var(--gilt)' }}>×{hand.doubleLevel}</strong>}
              </span>
            )}

            <span
              key={`trump-${trumpPulseKey}-${isTrumpRevealed ? 'open' : 'hide'}`}
              class={`trump-curtain-badge ${!isTrumpRevealed && !trumpVisibleSuit ? 'is-hidden' : ''} ${trumpPulseKey > 0 && isTrumpRevealed ? 'is-revealing' : ''}`}
            >
              {trumpVisibleSuit ? (
                <>
                  <span style={{ color: suitColorClass(trumpVisibleSuit, c.fourColor) === 'suit-red' ? 'var(--suit-red)' : suitColorClass(trumpVisibleSuit, c.fourColor) === 'suit-blue' ? 'var(--suit-blue)' : suitColorClass(trumpVisibleSuit, c.fourColor) === 'suit-green' ? 'var(--suit-green)' : 'var(--suit-dark)', display: 'inline-flex' }}>
                    <SuitMark suit={trumpVisibleSuit} size={14} />
                  </span>
                  <span>{isTrumpRevealed ? SUIT_LABEL[trumpVisibleSuit][c.lang] : `${t.hidden}`}</span>
                </>
              ) : (
                <>
                  <Icon name="lock" size={13} />
                  <span>{t.trump}</span>
                </>
              )}
            </span>

            {c.rules.turnTimerSeconds > 0 && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
              <span class={`timer-badge tabular ${c.turnSecondsLeft <= 7 ? 'is-urgent' : ''}`}>
                <Icon name="clock" size={13} />
                <span>{c.turnSecondsLeft}s</span>
              </span>
            )}
          </div>

          <div class="sb-right">
            <button type="button" class="icon-btn" onClick={() => setDrawer('lastTrick')} aria-label={t.lastTrick} title={t.lastTrick} style={{ width: '34px', height: '34px' }}>
              <Icon name="history" size={15} />
            </button>
            <button type="button" class="icon-btn" onClick={() => setDrawer('log')} aria-label={t.eventLog} title={t.eventLog} style={{ width: '34px', height: '34px' }}>
              <Icon name="log" size={15} />
            </button>
            <button type="button" class="icon-btn" onClick={() => setDrawer('emotes')} aria-label={t.emotes} title={t.emotes} style={{ width: '34px', height: '34px' }}>
              <Icon name="chat" size={15} />
            </button>
            <button type="button" class="icon-btn" onClick={() => setDrawer('settings')} aria-label={t.settings} title={t.settings} style={{ width: '34px', height: '34px' }}>
              <Icon name="settings" size={15} />
            </button>
          </div>
        </header>

        {/* Central Oval-Arch Stage */}
        <section class="oval-stage" aria-label="Card Table">
          <div class="oval-inner-ring" aria-hidden="true" />
          <div class={`spotlight-cone ${spotlightClass}`} aria-hidden="true" />

          {/* 4 Seat Medallions */}
          {([0, 1, 2, 3] as Seat[]).map((seat) => {
            const pos = seatPosition(seat);
            const profile = c.seats.find((s) => s.seat === seat)!;
            const isTurn = hand.turnSeat === seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER';
            const isDealer = hand.dealer === seat;
            const speech = c.activeSpeech[seat];
            const bidText = bidForSeat(seat);
            const count = hand.cardCounts[seat];

            return (
              <div class={`seat-node pos-${pos}`} key={seat}>
                <div class={`seat-chip ${isTurn ? 'is-turn' : ''}`}>
                  <AvatarMedallion avatarKey={profile.avatarKey} size={28} />
                  <div class="seat-chip-info">
                    <span class="seat-chip-name">{seat === c.mySeat ? t.you : profile.name}</span>
                    <span class="seat-chip-sub tabular">
                      {isDealer && <span class="dealer-tag">D</span>}
                      {bidText ? (
                        <span>{bidText}</span>
                      ) : (
                        <span>{c.teamOfSeat(seat) === 0 ? t.teamA : t.teamB}</span>
                      )}
                      {hand.singleHandSeat === seat && <Icon name="crown" size={11} />}
                    </span>
                  </div>
                </div>
                {seat !== c.mySeat && count > 0 && (
                  <div class="card-count-fan" aria-label={`${count} cards`}>
                    {Array.from({ length: Math.min(count, 5) }).map((_, idx) => (
                      <span class="card-back" key={idx} />
                    ))}
                  </div>
                )}
                {speech && <div class="speech-bubble">{speech}</div>}
              </div>
            );
          })}

          {/* Center Trick Arena */}
          <div class="trick-arena">
            {hand.currentTrick.plays.length === 0 ? (
              <div class="trick-empty-note">
                <SuitMark suit={hand.currentTrick.ledSuit ?? (trumpVisibleSuit || 'S')} size={22} />
                <span>{hand.phase === 'PLAYING' && c.isMyTurn ? t.leadTip : statusPrompt()}</span>
              </div>
            ) : (
              <>
                {hand.currentTrick.plays.map((play) => {
                  const slot = seatPosition(play.seat);
                  const isWin = winnerSeat === play.seat;
                  return (
                    <div class={`trick-slot slot-${slot}`} key={`${play.seat}-${play.card.id}`}>
                      <div class={`trick-card-wrap ${isWin ? 'is-winner' : ''}`}>
                        <PlayingCard card={play.card} fourColor={c.fourColor} points={c.pointsOf(play.card)} centerSize={24} />
                      </div>
                    </div>
                  );
                })}
                {hand.currentTrick.points > 0 && (
                  <span class="trick-pts-badge tabular">+{hand.currentTrick.points} pts</span>
                )}
              </>
            )}
          </div>
        </section>

        {/* Contextual Action Ribbon */}
        <div class="action-ribbon">
          {hand.phase === 'BIDDING' && c.isMyTurn ? (
            <>
              <span class="action-label">{t.biddingPrompt}</span>
              <div class="bid-scroll">
                {c.canBidAmounts.map((amt) => (
                  <button type="button" class="bid-chip tabular" key={amt} onClick={() => c.placeBid(amt)}>
                    {amt}
                  </button>
                ))}
              </div>
              {c.canPassBid && (
                <button type="button" class="btn-velvet" style={{ minHeight: '34px', padding: '0 14px', fontSize: '0.84rem' }} onClick={c.passBid}>
                  {t.pass}
                </button>
              )}
            </>
          ) : hand.phase === 'CHOOSE_TRUMP' && c.canChooseTrump ? (
            <>
              <span class="action-label">{t.chooseTrump}</span>
              {SUITS.map((suit) => (
                <button
                  type="button"
                  key={suit}
                  class="suit-choice-btn"
                  style={{
                    color:
                      suitColorClass(suit, c.fourColor) === 'suit-red'
                        ? 'var(--suit-red)'
                        : suitColorClass(suit, c.fourColor) === 'suit-blue'
                          ? 'var(--suit-blue)'
                          : suitColorClass(suit, c.fourColor) === 'suit-green'
                            ? 'var(--suit-green)'
                            : 'var(--suit-dark)'
                  }}
                  onClick={() => c.chooseTrump(suit)}
                >
                  <SuitMark suit={suit} size={16} />
                  <span>{SUIT_LABEL[suit][c.lang]}</span>
                </button>
              ))}
              {c.canSeventhCard && (
                <button type="button" class="btn-gilt" style={{ minHeight: '38px', padding: '0 14px', fontSize: '0.84rem' }} onClick={c.chooseSeventhCardTrump}>
                  <Icon name="lock" size={14} />
                  <span>{t.seventhCardBtn}</span>
                </button>
              )}
            </>
          ) : hand.phase === 'DOUBLE_REDOUBLE' && (c.canDouble || c.canPassDouble || c.canRedouble || c.canPassRedouble || c.canSingleHand) ? (
            <>
              <span class="action-label">{statusPrompt()}</span>
              {c.canDouble && (
                <button type="button" class="btn-gilt" style={{ minHeight: '36px', padding: '0 14px' }} onClick={() => c.dispatch({ type: 'DOUBLE' })}>
                  {t.doubleBtn}
                </button>
              )}
              {c.canPassDouble && (
                <button type="button" class="btn-velvet" style={{ minHeight: '36px', padding: '0 14px' }} onClick={() => c.dispatch({ type: 'PASS_DOUBLE' })}>
                  {t.pass}
                </button>
              )}
              {c.canRedouble && (
                <button type="button" class="btn-gilt" style={{ minHeight: '36px', padding: '0 14px' }} onClick={() => c.dispatch({ type: 'REDOUBLE' })}>
                  {t.redoubleBtn}
                </button>
              )}
              {c.canPassRedouble && (
                <button type="button" class="btn-velvet" style={{ minHeight: '36px', padding: '0 14px' }} onClick={() => c.dispatch({ type: 'PASS_REDOUBLE' })}>
                  {t.pass}
                </button>
              )}
              {c.canSingleHand && (
                <button type="button" class="btn-velvet" style={{ minHeight: '36px', padding: '0 14px' }} onClick={() => c.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                  <Icon name="crown" size={14} />
                  <span>{t.singleHandBtn}</span>
                </button>
              )}
            </>
          ) : (
            <>
              <span class="action-label">{statusPrompt()}</span>
              {c.canSingleHand && (
                <button type="button" class="btn-velvet" style={{ minHeight: '34px', padding: '0 12px', fontSize: '0.82rem' }} onClick={() => c.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                  <Icon name="crown" size={14} />
                  <span>{t.singleHandBtn}</span>
                </button>
              )}
              {c.canRevealTrump && (
                <button type="button" class="btn-gilt" style={{ minHeight: '34px', padding: '0 14px', fontSize: '0.82rem' }} onClick={c.revealTrump}>
                  <Icon name="eye" size={14} />
                  <span>{t.revealTrump}</span>
                </button>
              )}
              {c.canDeclarePair && (
                <button type="button" class="btn-gilt" style={{ minHeight: '34px', padding: '0 14px', fontSize: '0.82rem' }} onClick={c.declarePair}>
                  <Icon name="spark" size={14} />
                  <span>{t.declarePair}</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Player Hand Tray */}
        <footer class="hand-tray" aria-label="Your Hand">
          <div class="hand-cards-row">
            {c.sortedHand.map((card) => {
              const isLegal = c.legalPlayableIds.has(card.id);
              const dimmed = hand.phase === 'PLAYING' && c.isMyTurn && !isLegal;
              const isHidden7 = hand.myHiddenSeventhCardId === card.id && !hand.trumpRevealed;
              return (
                <button
                  type="button"
                  key={card.id}
                  class={`hand-card-btn ${isLegal ? 'is-legal' : ''} ${dimmed ? 'is-dimmed' : ''}`}
                  disabled={hand.phase !== 'PLAYING' || !isLegal}
                  onClick={() => c.playCard(card.id)}
                  aria-label={`${card.rank} of ${SUIT_LABEL[card.suit].en}`}
                >
                  <PlayingCard
                    card={card}
                    fourColor={c.fourColor}
                    points={c.pointsOf(card)}
                    isHiddenSeventh={isHidden7}
                    centerSize={26}
                  />
                </button>
              );
            })}
          </div>
        </footer>

        {/* Hand Over / Match Over Curtain Overlay */}
        {(hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') && hand.outcome && (
          <div class="overlay-backdrop" role="dialog" aria-modal="true" aria-label={hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver}>
            <div class="opera-modal">
              <div class="modal-header">
                <h2 class="modal-title">{hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver}</h2>
                <SuitMark suit={hand.visibleTrumpSuit || 'S'} size={20} />
              </div>

              {hand.outcome.type === 'REDEAL' ? (
                <p style={{ margin: '8px 0 18px', color: 'var(--parchment-2)' }}>
                  {t.redeal}: <strong style={{ color: 'var(--ivory)' }}>{hand.outcome.reason.replace(/_/g, ' ')}</strong>
                </p>
              ) : (
                <>
                  <p style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 700, color: hand.outcome.madeContract ? 'var(--status-live)' : 'var(--status-danger)' }}>
                    {hand.outcome.madeContract ? t.made : t.failed} · {t.target} {hand.outcome.effectiveTarget}
                  </p>
                  <div class="outcome-grid tabular">
                    <div class="outcome-cell">
                      <div class="outcome-cell-label">{t.bidderPts}</div>
                      <div class="outcome-cell-val">{hand.outcome.bidderPoints}</div>
                    </div>
                    <div class="outcome-cell">
                      <div class="outcome-cell-label">{t.defenderPts}</div>
                      <div class="outcome-cell-val">{hand.outcome.defenderPoints}</div>
                    </div>
                    <div class="outcome-cell">
                      <div class="outcome-cell-label">{t.teamA}</div>
                      <div class="outcome-cell-val" style={{ color: 'var(--gilt)' }}>
                        {view.teamScores[0] > 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}
                      </div>
                    </div>
                    <div class="outcome-cell">
                      <div class="outcome-cell-label">{t.teamB}</div>
                      <div class="outcome-cell-val" style={{ color: 'var(--gilt)' }}>
                        {view.teamScores[1] > 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button type="button" class="btn-velvet" onClick={c.leaveToHome}>
                  {t.backHome}
                </button>
                {hand.phase === 'MATCH_OVER' ? (
                  <button type="button" class="btn-gilt" onClick={c.rematch}>
                    {t.rematch}
                  </button>
                ) : (
                  <button type="button" class="btn-gilt" onClick={c.nextHand}>
                    {t.nextHand}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    );
  };

  /* =================================================================
     DRAWERS / SHEETS
     ================================================================= */
  const renderDrawer = () => {
    if (!drawer) return null;
    const close = () => setDrawer(null);

    return (
      <div class="overlay-backdrop" onClick={(e) => { if (e.target === e.currentTarget) close(); }} role="dialog" aria-modal="true">
        <div class="opera-modal">
          <div class="modal-header">
            <h2 class="modal-title">
              {drawer === 'friends' && t.friends}
              {drawer === 'rules' && t.howToPlay}
              {drawer === 'settings' && t.settings}
              {drawer === 'avatar' && t.avatarTitle}
              {drawer === 'log' && t.eventLog}
              {drawer === 'lastTrick' && t.lastTrick}
              {drawer === 'emotes' && t.emotes}
            </h2>
            <button type="button" class="icon-btn" onClick={close} aria-label="Close">
              <Icon name="x" size={16} />
            </button>
          </div>

          {drawer === 'friends' && (
            <div>
              {c.friends.map((f) => (
                <div class="friend-row" key={f.id}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span class={`status-dot ${f.status}`} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{f.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--parchment-2)' }} class="tabular">
                        {f.status === 'online' ? t.online : f.status === 'in_game' ? t.inGame : t.offline} · ELO {f.rating}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    class="btn-ghost"
                    disabled={f.status === 'offline'}
                    onClick={() => {
                      setInvitedIds((prev) => ({ ...prev, [f.id]: true }));
                      showToast(t.invited);
                    }}
                  >
                    {invitedIds[f.id] ? <Icon name="check" size={14} /> : t.invite}
                  </button>
                </div>
              ))}
            </div>
          )}

          {drawer === 'rules' && (
            <div class="rules-copy">
              <p>
                <strong>Card Order & Points (32 cards):</strong> Jack (3), Nine (2), Ace (1), Ten (1), then K, Q, 8, 7 (0 pts). Last trick awards +1 point when enabled (total 29 points).
              </p>
              <p>
                <strong>Bidding (Overture):</strong> Four players form two partnerships (A & B). After receiving 4 cards, bid your target (15–28). The highest bidder secretly selects the trump suit (or locks the 7th card).
              </p>
              <p>
                <strong>Trump Reveal (Curtain Rise):</strong> When void in the led suit, a player may ask to reveal trump before playing. Holding King + Queen of trump after reveal lets a team declare Pair (±4 target).
              </p>
              <p>
                <strong>Double & Scoring:</strong> Defenders may double (×2) and bidders may redouble (×4). First partnership to reach +6 (or drop opponent to -6) wins the match.
              </p>
            </div>
          )}

          {drawer === 'settings' && (
            <div class="rules-panel" style={{ border: 'none', padding: 0, background: 'transparent' }}>
              <div class="rule-row">
                <span class="rule-label">{t.language}</span>
                <div class="seg-group">
                  <button type="button" class={`seg-btn ${c.lang === 'en' ? 'is-active' : ''}`} onClick={() => c.lang !== 'en' && c.toggleLang()}>
                    English
                  </button>
                  <button type="button" class={`seg-btn ${c.lang === 'bn' ? 'is-active' : ''}`} onClick={() => c.lang !== 'bn' && c.toggleLang()}>
                    বাংলা
                  </button>
                </div>
              </div>
              <div class="rule-row">
                <span class="rule-label">{t.sound}</span>
                <button type="button" class={`toggle-pill ${c.soundOn ? 'is-on' : ''}`} onClick={c.toggleSound}>
                  {c.soundOn ? t.on : t.off}
                </button>
              </div>
              <div class="rule-row">
                <span class="rule-label">{t.vibrate}</span>
                <button type="button" class={`toggle-pill ${c.vibrateOn ? 'is-on' : ''}`} onClick={c.toggleVibrate}>
                  {c.vibrateOn ? t.on : t.off}
                </button>
              </div>
              <div class="rule-row">
                <span class="rule-label">{t.fourColor}</span>
                <button type="button" class={`toggle-pill ${c.fourColor ? 'is-on' : ''}`} onClick={c.toggleFourColor}>
                  {c.fourColor ? t.on : t.off}
                </button>
              </div>
            </div>
          )}

          {drawer === 'avatar' && (
            <div class="avatar-grid">
              {AVATAR_KEYS.map((item) => (
                <button
                  type="button"
                  key={item.key}
                  class={`avatar-option ${c.avatarKey === item.key ? 'is-active' : ''}`}
                  onClick={() => {
                    c.setAvatarKey(item.key);
                    close();
                  }}
                >
                  <AvatarMedallion avatarKey={item.key} size={46} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}

          {drawer === 'log' && (
            <div class="log-list">
              {c.eventLog.length === 0 ? (
                <p style={{ color: 'var(--parchment-2)', margin: 0 }}>{t.noEvents}</p>
              ) : (
                c.eventLog.map((line, i) => (
                  <div class="log-line" key={`${i}-${line}`}>
                    {line}
                  </div>
                ))
              )}
            </div>
          )}

          {drawer === 'lastTrick' && (
            <div>
              {!hand?.lastCompletedTrick ? (
                <p style={{ color: 'var(--parchment-2)', margin: 0 }}>{t.noTrickYet}</p>
              ) : (
                <>
                  <p style={{ margin: '0 0 12px', color: 'var(--parchment-2)', fontSize: '0.88rem' }} class="tabular">
                    {c.seatLabel(hand.lastCompletedTrick.winner ?? 0)} (+{hand.lastCompletedTrick.points} pts)
                  </p>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    {hand.lastCompletedTrick.plays.map((p) => (
                      <div key={p.card.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <PlayingCard card={p.card} fourColor={c.fourColor} mini centerSize={18} />
                        <span style={{ fontSize: '0.72rem', color: 'var(--parchment-2)' }}>
                          {p.seat === c.mySeat ? t.you : c.seatLabel(p.seat).split(' ')[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {drawer === 'emotes' && (
            <div class="emote-grid">
              {EMOTES[c.lang].map((msg) => (
                <button
                  type="button"
                  key={msg}
                  class="btn-velvet"
                  onClick={() => {
                    c.sendEmote(msg);
                    close();
                  }}
                >
                  {msg}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div class={`mvo-root ${c.lang === 'bn' ? 'lang-bn' : ''}`}>
      {c.screen === 'home' && renderHome()}
      {c.screen === 'lobby' && renderLobby()}
      {c.screen === 'table' && renderTable()}
      {renderDrawer()}
      {toast && <div class="toast-banner" role="status">{toast}</div>}
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
