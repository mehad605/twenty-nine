import { render, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Card, GameRules, Seat, Suit, Trick } from '@twenty9/engine';
import { useGameController } from '@lab/shared/useGameController';

/* =========================================================================
   COPY DICTIONARY (EN / BN)
   ========================================================================= */
const COPY = {
  en: {
    brand: 'Calcutta Letterpress',
    title: 'Twenty-Nine',
    lead: 'Classic four-player partnership trick-taking. Bid high, lock a hidden trump, count every Jack and Nine, and bring home the contract.',
    spec: '28 Points + Last Trick · 32-Card Deck · Teams of Two',
    playerPlate: 'Player Press Plate',
    nickname: 'Nickname',
    nickPlaceholder: 'Enter your name',
    avatar: 'Seal Emblem',
    playBots: 'Play vs Bots',
    hostOnline: 'Host Online Room',
    hostLan: 'Host Local Wi-Fi',
    joinPlaceholder: 'ROOM CODE',
    join: 'Join',
    friends: 'Friends',
    howToPlay: 'How to Play',
    settings: 'Settings',
    lobby: 'Cardroom Lobby',
    roomTicket: 'Room Ticket',
    onlineMode: 'Online Room',
    lanMode: 'Local Wi-Fi',
    copy: 'Copy Code',
    copied: 'Copied',
    lock: 'Lock Room',
    locked: 'Locked',
    unlock: 'Unlock',
    teamA: 'Team A',
    teamB: 'Team B',
    takeSeat: 'Take Seat',
    you: 'You',
    host: 'Host',
    bot: 'Bot',
    houseRules: 'House Rules Ledger',
    leave: 'Leave',
    startMatch: 'Deal & Start Match',
    hand: 'Hand',
    bid: 'Bid',
    target: 'Target',
    trump: 'Trump',
    hidden: 'Hidden',
    seventh: '7th Card',
    pts: 'pts',
    trick: 'Trick',
    yourTurn: 'Your Turn',
    waiting: 'Waiting',
    bidding: 'Bidding',
    chooseTrump: 'Choose Trump',
    doublePhase: 'Double / Redouble',
    playing: 'Playing',
    handOver: 'Hand Over',
    matchOver: 'Match Over',
    pass: 'Pass',
    placeBid: 'Place Your Bid',
    pickTrump: 'Select Hidden Trump Suit',
    useSeventh: 'Lock 7th Card as Trump',
    doubleBtn: 'Double ×2',
    redoubleBtn: 'Redouble ×4',
    singleHandBtn: 'Single Hand',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare Pair (K+Q)',
    lastTrick: 'Last Trick',
    log: 'Event Log',
    emotes: 'Parlor Calls',
    close: 'Close',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    home: 'Home',
    contractMade: 'Contract Made',
    contractFailed: 'Contract Failed',
    redeal: 'Hand Redealt',
    bidderPts: 'Bidder Points',
    defenderPts: 'Defender Points',
    gameDelta: 'Game Points',
    matchScore: 'Match Score',
    winnerTeam: 'Wins the Match',
    noTrickYet: 'No completed trick yet.',
    noEventsYet: 'No ledger entries yet.',
    invite: 'Invite',
    invited: 'Invite Sent',
    sound: 'Sound',
    vibrate: 'Vibrate',
    fourColor: '4-Color Deck',
    language: 'Language',
    on: 'On',
    off: 'Off',
    rules: {
      minBid: 'Minimum Bid',
      matchTarget: 'Match Target',
      direction: 'Play Direction',
      turnTimer: 'Turn Timer',
      lastTrickBonus: 'Last Trick +1 Bonus',
      allowSeventh: '7th Card Trump',
      allowSingle: 'Single Hand Play',
      allowDouble: 'Double & Redouble',
      mustReveal: 'Must Reveal When Void',
      mustOvertrump: 'Must Overtrump',
      autoDouble: 'Auto-Double Bid ≥21',
      allPass: 'All Pass Rule',
      redeal: 'Redeal',
      forced: 'Dealer Forced'
    }
  },
  bn: {
    brand: 'ক্যালকাটা লেটারপ্রেস',
    title: 'টোয়েন্টি-নাইন (২৯)',
    lead: 'চারজনের জুটির ধ্রুপদী তাসের খেলা। ডাক তুলুন, গোপন ট্রাম্প নির্ধারণ করুন, প্রতিটি গোলাম ও নয় গুনে চুক্তি জিতে নিন।',
    spec: '২৮ পয়েন্ট + শেষ পিঠ · ৩২ তাস · দুই জনের দল',
    playerPlate: 'খেলোয়াড়ের পরিচয়',
    nickname: 'ডাকনাম',
    nickPlaceholder: 'আপনার নাম লিখুন',
    avatar: 'প্রতীক চিহ্ন',
    playBots: 'বটের সাথে খেলুন',
    hostOnline: 'অনলাইন রুম খুলুন',
    hostLan: 'লোকাল ওয়াই-ফাই',
    joinPlaceholder: 'রুম কোড',
    join: 'যোগ দিন',
    friends: 'বন্ধুরা',
    howToPlay: 'খেলার নিয়ম',
    settings: 'সেটিংস',
    lobby: 'খেলার লবি',
    roomTicket: 'রুম টিকিট',
    onlineMode: 'অনলাইন রুম',
    lanMode: 'লোকাল ওয়াই-ফাই',
    copy: 'কোড কপি',
    copied: 'কপি হয়েছে',
    lock: 'রুম লক',
    locked: 'লক করা',
    unlock: 'আনলক',
    teamA: 'দল ক',
    teamB: 'দল খ',
    takeSeat: 'আসন নিন',
    you: 'আপনি',
    host: 'হোস্ট',
    bot: 'বট',
    houseRules: 'ঘরোয়া নিয়মাবলি',
    leave: 'বের হন',
    startMatch: 'খেলা শুরু করুন',
    hand: 'রাউন্ড',
    bid: 'ডাক',
    target: 'লক্ষ্য',
    trump: 'ট্রাম্প',
    hidden: 'গোপন',
    seventh: '৭ম তাস',
    pts: 'পয়েন্ট',
    trick: 'পিঠ',
    yourTurn: 'আপনার চাল',
    waiting: 'অপেক্ষা',
    bidding: 'ডাকাডাকি',
    chooseTrump: 'ট্রাম্প বাছাই',
    doublePhase: 'ডাবল / রি-ডাবল',
    playing: 'খেলা চলছে',
    handOver: 'রাউন্ড শেষ',
    matchOver: 'ম্যাচ শেষ',
    pass: 'পাস',
    placeBid: 'আপনার ডাক দিন',
    pickTrump: 'গোপন ট্রাম্প রঙ বাছুন',
    useSeventh: '৭ম তাস ট্রাম্প করুন',
    doubleBtn: 'ডাবল ×২',
    redoubleBtn: 'রি-ডাবল ×৪',
    singleHandBtn: 'সিঙ্গেল হ্যান্ড',
    revealTrump: 'ট্রাম্প দেখান',
    declarePair: 'পেয়ার (K+Q) ডাকুন',
    lastTrick: 'শেষ পিঠ',
    log: 'বিবরণী',
    emotes: 'সংক্ষিপ্ত বার্তা',
    close: 'বন্ধ করুন',
    nextHand: 'পরবর্তী রাউন্ড',
    rematch: 'আবার খেলুন',
    home: 'হোম',
    contractMade: 'চুক্তি জিতেছেন',
    contractFailed: 'চুক্তি হারলেন',
    redeal: 'পুনরায় বাটা হয়েছে',
    bidderPts: 'ডাকদাতার পয়েন্ট',
    defenderPts: 'বিপক্ষের পয়েন্ট',
    gameDelta: 'গেম পয়েন্ট',
    matchScore: 'ম্যাচ স্কোর',
    winnerTeam: 'ম্যাচ জিতেছে',
    noTrickYet: 'এখনও কোনো পিঠ শেষ হয়নি।',
    noEventsYet: 'এখনও কোনো বিবরণী নেই।',
    invite: 'আমন্ত্রণ',
    invited: 'পাঠানো হয়েছে',
    sound: 'শব্দ',
    vibrate: 'ভাইব্রেশন',
    fourColor: '৪-রঙের তাস',
    language: 'ভাষা',
    on: 'চালু',
    off: 'বন্ধ',
    rules: {
      minBid: 'সর্বনিম্ন ডাক',
      matchTarget: 'ম্যাচ লক্ষ্য',
      direction: 'খেলার দিক',
      turnTimer: 'চালের সময়',
      lastTrickBonus: 'শেষ পিঠ +১ বোনাস',
      allowSeventh: '৭ম তাস ট্রাম্প',
      allowSingle: 'সিঙ্গেল হ্যান্ড',
      allowDouble: 'ডাবল ও রি-ডাবল',
      mustReveal: 'রঙ না থাকলে দেখানো',
      mustOvertrump: 'বড় ট্রাম্প দেওয়া',
      autoDouble: '≥২১ ডাকে অটো-ডাবল',
      allPass: 'সবাই পাস করলে',
      redeal: 'পুনরায় বাটা',
      forced: 'ডিলারের ডাক'
    }
  }
} as const;

const SUIT_META: Record<Suit, { name: string; bn: string }> = {
  S: { name: 'Spades', bn: 'ইস্কাবন' },
  H: { name: 'Hearts', bn: 'হরতন' },
  D: { name: 'Diamonds', bn: 'রুইতন' },
  C: { name: 'Clubs', bn: 'চিড়িতন' }
};

const EMOTE_CALLS: readonly { en: string; bn: string }[] = [
  { en: 'Well played!', bn: 'দারুণ খেলেছেন!' },
  { en: 'Bold bid!', bn: 'সাহসী ডাক!' },
  { en: 'Play fast!', bn: 'চাল দাও!' },
  { en: 'Raise the bid!', bn: 'বাড়িয়ে দাও!' },
  { en: 'Good partner!', bn: 'সাবাশ সঙ্গী!' },
  { en: 'Tough luck!', bn: 'কোনো ব্যাপার না!' }
];

const AVATAR_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const;

/* =========================================================================
   CUSTOM GEOMETRIC SVG SYSTEM (Zero emojis, uniform crisp letterpress craft)
   ========================================================================= */

function SuitMark({ suit, size = 18 }: { suit: Suit; size?: number }) {
  return (
    <svg
      class={`lp-suit-${suit}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      {suit === 'S' && (
        <path d="M12 2.2C9.2 6.4 3.5 9.6 3.5 14.1c0 2.5 1.9 4.2 4.1 4.2 1.5 0 2.6-.7 3.3-1.6-.2 2-.8 3.6-2.1 4.9h6.4c-1.3-1.3-1.9-2.9-2.1-4.9.7.9 1.8 1.6 3.3 1.6 2.2 0 4.1-1.7 4.1-4.2 0-4.5-5.7-7.7-8.5-11.9z" />
      )}
      {suit === 'H' && (
        <path d="M12 20.8C10.5 19.3 3 13.7 3 8.6 3 5.7 5.2 3.6 7.8 3.6c1.8 0 3.3 1 4.2 2.5.9-1.5 2.4-2.5 4.2-2.5 2.6 0 4.8 2.1 4.8 5 0 5.1-7.5 10.7-9 12.2z" />
      )}
      {suit === 'D' && (
        <path d="M12 2.2L20.4 12 12 21.8 3.6 12 12 2.2z" />
      )}
      {suit === 'C' && (
        <path d="M12 2.6a3.9 3.9 0 0 0-3.6 5.4A3.8 3.8 0 0 0 3.2 11.6a3.8 3.8 0 0 0 6.5 2.7c-.2 2.5-.8 4.9-2.4 7h9.4c-1.6-2.1-2.2-4.5-2.4-7a3.8 3.8 0 0 0 6.5-2.7 3.8 3.8 0 0 0-5.2-3.6A3.9 3.9 0 0 0 12 2.6z" />
      )}
    </svg>
  );
}

function PrinterRegMark({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <svg class={`lp-reg-mark ${pos}`} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M1 14V1h13" stroke="currentColor" stroke-width="1.6" />
      <path d="M5 10V5h5" stroke="currentColor" stroke-width="1.2" />
      <rect x="4" y="4" width="3" height="3" transform="rotate(45 5.5 5.5)" fill="currentColor" />
    </svg>
  );
}

function AvatarBadge({ avatarKey, size = 34 }: { avatarKey: string; size?: number }) {
  const paletteMap: Record<string, { bg: string; fg: string; accent: string }> = {
    p1: { bg: '#173A63', fg: '#FAF2DF', accent: '#D69828' },
    p2: { bg: '#B92B1C', fg: '#FAF2DF', accent: '#F2E4C6' },
    p3: { bg: '#155B40', fg: '#FAF2DF', accent: '#D69828' },
    p4: { bg: '#D69828', fg: '#1F1912', accent: '#B92B1C' },
    p5: { bg: '#1F1912', fg: '#F2E4C6', accent: '#D69828' },
    p6: { bg: '#5B3422', fg: '#FAF2DF', accent: '#E4D0A6' }
  };
  const c = paletteMap[avatarKey] ?? paletteMap.p1!;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      style={{
        borderRadius: '5px',
        border: '1.5px solid #1F1912',
        background: c.bg,
        flexShrink: 0,
        display: 'block'
      }}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="30" height="30" rx="2" fill="none" stroke={c.fg} stroke-width="1" opacity="0.5" />
      {avatarKey === 'p1' && (
        <>
          <polygon points="18,7 27,18 18,29 9,18" fill={c.fg} />
          <polygon points="18,12 22,18 18,24 14,18" fill={c.accent} />
        </>
      )}
      {avatarKey === 'p2' && (
        <>
          <circle cx="18" cy="18" r="9.5" fill={c.fg} />
          <rect x="13.5" y="13.5" width="9" height="9" transform="rotate(45 18 18)" fill={c.bg} />
        </>
      )}
      {avatarKey === 'p3' && (
        <>
          <polygon points="18,7 29,26 7,26" fill={c.fg} />
          <circle cx="18" cy="20" r="3.8" fill={c.accent} />
        </>
      )}
      {avatarKey === 'p4' && (
        <>
          <rect x="9" y="9" width="18" height="18" rx="2" fill={c.fg} />
          <circle cx="18" cy="18" r="4.8" fill={c.accent} />
        </>
      )}
      {avatarKey === 'p5' && (
        <>
          <path d="M18 7l3.2 6.8L29 15l-5.6 5.2L24.8 28 18 24.2 11.2 28l1.4-7.8L7 15l7.8-1.2L18 7z" fill={c.accent} />
        </>
      )}
      {avatarKey === 'p6' && (
        <>
          <circle cx="18" cy="18" r="9.5" fill="none" stroke={c.fg} stroke-width="2.5" />
          <path d="M18 8.5v19M8.5 18h19" stroke={c.accent} stroke-width="2.2" />
        </>
      )}
    </svg>
  );
}

function Icon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {name === 'back' && <path d="M15 18l-6-6 6-6" />}
      {name === 'close' && <path d="M18 6L6 18M6 6l12 12" />}
      {name === 'sound' && <><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></>}
      {name === 'mute' && <><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M22 9l-6 6M16 9l6 6" /></>}
      {name === 'vibrate' && <><rect x="8" y="4" width="8" height="16" rx="1.5" /><path d="M4 9v6M20 9v6" /></>}
      {name === 'lock' && <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>}
      {name === 'unlock' && <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 7.6-1.7" /></>}
      {name === 'copy' && <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></>}
      {name === 'check' && <path d="M20 6L9 17l-5-5" />}
      {name === 'users' && <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 19a6.5 6.5 0 0 1 13 0" /><circle cx="17.5" cy="9.5" r="2.5" /><path d="M16 14.5a5 5 0 0 1 5.5 4.5" /></>}
      {name === 'book' && <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z" /><path d="M6 19h13" /></>}
      {name === 'settings' && <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" /></>}
      {name === 'log' && <><path d="M5 6h14M5 12h14M5 18h9" /></>}
      {name === 'emote' && <><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></>}
      {name === 'cards' && <><rect x="6" y="4" width="12" height="16" rx="1.5" /><path d="M9 2h8a2 2 0 0 1 2 2v12" /></>}
      {name === 'clock' && <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>}
      {name === 'wifi' && <><path d="M2.5 9.5a14 14 0 0 1 19 0M6 13a9 9 0 0 1 12 0M9.5 16.5a4 4 0 0 1 5 0" /><circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none" /></>}
      {name === 'globe' && <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" /></>}
      {name === 'bot' && <><rect x="5" y="8" width="14" height="11" rx="2" /><path d="M12 4v4M9 13h.01M15 13h.01M9 16.5h6" /></>}
      {name === 'eye' && <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="2.8" /></>}
      {name === 'crown' && <path d="M3 18L5 7l7 5 7-5 2 11H3z" />}
      {name === 'history' && <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>}
      {name === 'deck' && <><rect x="4" y="5" width="9" height="13" rx="1.5" /><rect x="11" y="6" width="9" height="13" rx="1.5" /></>}
    </svg>
  );
}

/* =========================================================================
   PLAYING CARD COMPONENT (Proportional corner indices, zero overlap)
   ========================================================================= */
function PlayingCard({
  card,
  points,
  size = 'hand',
  legal = false,
  dim = false,
  isSeventh = false,
  onClick
}: {
  card: Card;
  points: number;
  size?: 'hand' | 'sm';
  legal?: boolean;
  dim?: boolean;
  isSeventh?: boolean;
  onClick?: () => void;
}) {
  const interactive = Boolean(onClick);
  const cls = [
    'lp-card',
    size === 'hand' ? 'lp-hand-card' : 'lp-card-sm',
    legal ? 'is-legal' : '',
    dim ? 'is-dim' : '',
    !interactive ? 'is-static' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const innerContent = (
    <div class={`lp-card-frame lp-suit-${card.suit}`}>
      <div class="lp-card-corner">
        <span class="lp-card-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={size === 'hand' ? 11 : 9} />
      </div>
      {points > 0 && size === 'hand' && <span class="lp-card-pt">+{points}</span>}
      <div class="lp-card-body">
        <SuitMark suit={card.suit} size={size === 'hand' ? 28 : 20} />
      </div>
      {isSeventh && size === 'hand' && <span class="lp-card-seventh">7TH</span>}
      <div class="lp-card-corner br">
        <span class="lp-card-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={size === 'hand' ? 11 : 9} />
      </div>
    </div>
  );

  if (interactive) {
    return (
      <button
        type="button"
        class={cls}
        onClick={onClick}
        disabled={dim}
        aria-label={`${card.rank} of ${SUIT_META[card.suit].name}${points ? ` (${points} points)` : ''}`}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div class={cls} aria-label={`${card.rank} of ${SUIT_META[card.suit].name}`}>
      {innerContent}
    </div>
  );
}

/* =========================================================================
   MODAL SHELL
   ========================================================================= */
function Modal({
  title,
  closeLabel,
  onClose,
  footer,
  children
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  footer?: ComponentChildren;
  children: ComponentChildren;
}) {
  return (
    <div
      class="lp-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div class="lp-modal">
        <div class="lp-modal-inner">
          <div class="lp-modal-head">
            <h2>{title}</h2>
            <button type="button" class="lp-icon-btn" onClick={onClose} aria-label={closeLabel}>
              <Icon name="close" size={16} />
            </button>
          </div>
          <div class="lp-modal-body">{children}</div>
          {footer && <div class="lp-modal-foot">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   MAIN APP COMPONENT
   ========================================================================= */
type OverlayKind = null | 'friends' | 'howto' | 'settings' | 'lasttrick' | 'log' | 'emotes';

export function VariantApp() {
  const c = useGameController('Arjun');
  const t = COPY[c.lang];
  const [joinInput, setJoinInput] = useState('');
  const [overlay, setOverlay] = useState<OverlayKind>(null);
  const [copied, setCopied] = useState(false);
  const [invitedIds, setInvitedIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2000);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && overlay) setOverlay(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay]);

  const rootClass = `lp-root ${c.lang === 'bn' ? 'lang-bn' : ''} ${c.fourColor ? 'four-color' : ''}`;

  const handleCopyCode = () => {
    try {
      navigator.clipboard?.writeText(c.roomCode);
    } catch {
      // Clipboard optional in sandboxed preview
    }
    setCopied(true);
    showToast(`${t.copied}: ${c.roomCode}`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleJoin = (e: Event) => {
    e.preventDefault();
    c.joinLobby(joinInput);
  };

  /* ---------------- HOME SCREEN ---------------- */
  const renderHome = () => (
    <>
      <header class="lp-home-top">
        <div class="lp-brand-mark">
          <span class="lp-brand-seal tabular">29</span>
          <span>{t.brand}</span>
        </div>
        <div class="lp-util-row">
          <button type="button" class="lp-icon-btn" onClick={c.toggleLang} aria-label={t.language}>
            {c.lang === 'en' ? 'বাং' : 'EN'}
          </button>
          <button
            type="button"
            class={`lp-icon-btn ${c.soundOn ? 'is-active' : ''}`}
            onClick={c.toggleSound}
            aria-label={t.sound}
            title={t.sound}
          >
            <Icon name={c.soundOn ? 'sound' : 'mute'} size={16} />
          </button>
          <button
            type="button"
            class={`lp-icon-btn ${c.vibrateOn ? 'is-active' : ''}`}
            onClick={c.toggleVibrate}
            aria-label={t.vibrate}
            title={t.vibrate}
          >
            <Icon name="vibrate" size={16} />
          </button>
          <button
            type="button"
            class={`lp-icon-btn ${c.fourColor ? 'is-active' : ''}`}
            onClick={c.toggleFourColor}
            aria-label={t.fourColor}
            title={t.fourColor}
          >
            <Icon name="deck" size={16} />
          </button>
          <button
            type="button"
            class="lp-icon-btn"
            onClick={() => setOverlay('settings')}
            aria-label={t.settings}
          >
            <Icon name="settings" size={16} />
          </button>
        </div>
      </header>

      <main class="lp-home-body lp-anim-stamp">
        {/* Left: Lithograph Poster Front */}
        <section class="lp-poster-col">
          <div class="lp-poster-lockup">
            <div class="lp-poster-head-row">
              <h1 class="lp-hero-num">29</h1>
              <div class="lp-hero-title-stack">
                <h2 class="lp-hero-title">{t.title}</h2>
                <div class="lp-rule-double" />
              </div>
            </div>
            <hr class="lp-rule-thick" />
            <p class="lp-poster-lead">{t.lead}</p>

            <div class="lp-suit-frieze" aria-label="Card point ranking">
              {([
                { suit: 'S' as Suit, rank: 'J', pts: '3 pts' },
                { suit: 'H' as Suit, rank: '9', pts: '2 pts' },
                { suit: 'D' as Suit, rank: 'A', pts: '1 pt' },
                { suit: 'C' as Suit, rank: '10', pts: '1 pt' }
              ]).map((item) => (
                <div class="lp-frieze-tile" key={item.rank}>
                  <SuitMark suit={item.suit} size={30} />
                  <span class="lp-frieze-rank">{item.rank}</span>
                  <span class="lp-frieze-pts tabular">{item.pts}</span>
                </div>
              ))}
            </div>
          </div>

          <div class="lp-poster-foot">
            <span class="lp-poster-spec tabular">{t.spec}</span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {(['S', 'H', 'D', 'C'] as Suit[]).map((s) => (
                <SuitMark key={s} suit={s} size={15} />
              ))}
            </div>
          </div>
        </section>

        {/* Right: Inked Action Stack */}
        <section class="lp-action-col">
          <div class="lp-player-plate">
            <div class="lp-plate-row">
              <AvatarBadge avatarKey={c.avatarKey} size={44} />
              <div style={{ flex: 1 }}>
                <label class="lp-field-label" for="lp-nick-input">
                  {t.nickname}
                </label>
                <input
                  id="lp-nick-input"
                  class="lp-input"
                  type="text"
                  maxLength={18}
                  value={c.nickname}
                  placeholder={t.nickPlaceholder}
                  onInput={(e) => c.setNickname((e.currentTarget as HTMLInputElement).value)}
                />
              </div>
            </div>
            <div>
              <span class="lp-field-label">{t.avatar}</span>
              <div class="lp-avatar-picker" role="radiogroup" aria-label={t.avatar}>
                {AVATAR_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    class={`lp-avatar-opt ${c.avatarKey === key ? 'is-selected' : ''}`}
                    onClick={() => c.setAvatarKey(key)}
                    aria-checked={c.avatarKey === key}
                    role="radio"
                    aria-label={key}
                  >
                    <AvatarBadge avatarKey={key} size={28} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div class="lp-cta-stack">
            <button type="button" class="lp-btn lp-btn-vermilion lp-btn-lg" onClick={c.startBotsMatch}>
              <Icon name="bot" size={18} />
              <span>{t.playBots}</span>
            </button>

            <div class="lp-cta-split">
              <button type="button" class="lp-btn lp-btn-prussian" onClick={() => c.createLobby('online')}>
                <Icon name="globe" size={17} />
                <span>{t.hostOnline}</span>
              </button>
              <button type="button" class="lp-btn lp-btn-bottle" onClick={() => c.createLobby('lan')}>
                <Icon name="wifi" size={17} />
                <span>{t.hostLan}</span>
              </button>
            </div>

            <form class="lp-join-ticket" onSubmit={handleJoin}>
              <input
                class="lp-input"
                type="text"
                value={joinInput}
                placeholder={t.joinPlaceholder}
                aria-label={t.joinPlaceholder}
                onInput={(e) => setJoinInput((e.currentTarget as HTMLInputElement).value)}
              />
              <button type="submit" class="lp-btn lp-btn-ochre">
                {t.join}
              </button>
            </form>
          </div>

          <div class="lp-ledger-links">
            <button type="button" class="lp-link-tile" onClick={() => setOverlay('friends')}>
              <Icon name="users" size={18} />
              <span>{t.friends}</span>
            </button>
            <button type="button" class="lp-link-tile" onClick={() => setOverlay('howto')}>
              <Icon name="book" size={18} />
              <span>{t.howToPlay}</span>
            </button>
            <button type="button" class="lp-link-tile" onClick={() => setOverlay('settings')}>
              <Icon name="settings" size={18} />
              <span>{t.settings}</span>
            </button>
          </div>
        </section>
      </main>
    </>
  );

  /* ---------------- LOBBY SCREEN ---------------- */
  const renderRuleToggle = (label: string, key: keyof GameRules) => {
    const val = Boolean(c.rules[key]);
    return (
      <div class="lp-rule-row">
        <span class="lp-rule-name">{label}</span>
        <button
          type="button"
          class={`lp-toggle-pill ${val ? 'is-on' : ''}`}
          onClick={() => c.updateRules({ [key]: !val } as Partial<GameRules>)}
        >
          {val ? t.on : t.off}
        </button>
      </div>
    );
  };

  const renderLobby = () => (
    <>
      <header class="lp-screen-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button type="button" class="lp-icon-btn" onClick={c.leaveToHome} aria-label={t.leave}>
            <Icon name="back" size={17} />
          </button>
          <h1 class="lp-screen-title">{t.lobby}</h1>
        </div>
        <div class="lp-util-row">
          <span class="lp-mini-tag" style={{ padding: '4px 9px', fontSize: '0.78rem' }}>
            {c.mode === 'lan' ? t.lanMode : t.onlineMode}
          </span>
          <button type="button" class="lp-icon-btn" onClick={c.toggleLang} aria-label={t.language}>
            {c.lang === 'en' ? 'বাং' : 'EN'}
          </button>
          <button type="button" class="lp-icon-btn" onClick={() => setOverlay('settings')} aria-label={t.settings}>
            <Icon name="settings" size={16} />
          </button>
        </div>
      </header>

      <main class="lp-lobby-body lp-anim-stamp">
        <section class="lp-room-ticket">
          <div class="lp-ticket-code-wrap">
            <span class="lp-ticket-label">{t.roomTicket}</span>
            <span class="lp-ticket-code">{c.roomCode}</span>
          </div>
          <div class="lp-ticket-actions">
            <button type="button" class="lp-btn lp-btn-sm lp-btn-prussian" onClick={handleCopyCode}>
              <Icon name={copied ? 'check' : 'copy'} size={15} />
              <span>{copied ? t.copied : t.copy}</span>
            </button>
            <button
              type="button"
              class={`lp-btn lp-btn-sm ${c.locked ? 'lp-btn-vermilion' : 'lp-btn-ghost'}`}
              onClick={() => c.setLocked(!c.locked)}
            >
              <Icon name={c.locked ? 'lock' : 'unlock'} size={15} />
              <span>{c.locked ? t.locked : t.lock}</span>
            </button>
          </div>
        </section>

        <div class="lp-lobby-grid">
          <section class="lp-seats-grid" aria-label="4-seat table assignment">
            {c.seats.map((s) => {
              const team = c.teamOfSeat(s.seat);
              const isMe = s.seat === c.mySeat;
              return (
                <div class={`lp-seat-box ${isMe ? 'is-me' : ''}`} key={s.seat}>
                  <div class={`lp-seat-team-band team-${team}`}>
                    <span>{team === 0 ? t.teamA : t.teamB}</span>
                    <span class="tabular">#{s.seat + 1}</span>
                  </div>
                  <div class="lp-seat-box-body">
                    <AvatarBadge avatarKey={s.avatarKey} size={40} />
                    <div class="lp-seat-info">
                      <div class="lp-seat-name">{s.name}</div>
                      <div class="lp-seat-meta">
                        <span class={`lp-status-dot ${s.connected ? '' : 'off'}`} />
                        <span>{isMe ? `${t.you} · ${t.host}` : s.isBot ? t.bot : s.handle}</span>
                      </div>
                    </div>
                    {!isMe && (
                      <button type="button" class="lp-btn lp-btn-sm" onClick={() => c.moveToSeat(s.seat)}>
                        {t.takeSeat}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          <section class="lp-rules-panel">
            <div class="lp-panel-head">
              <h2>{t.houseRules}</h2>
              <Icon name="cards" size={16} />
            </div>
            <div class="lp-rules-list">
              <div class="lp-rule-row">
                <span class="lp-rule-name">{t.rules.minBid}</span>
                <div class="lp-seg-group">
                  {([15, 16] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      class={`lp-seg-btn ${c.rules.minBid === v ? 'is-on' : ''}`}
                      onClick={() => c.updateRules({ minBid: v })}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div class="lp-rule-row">
                <span class="lp-rule-name">{t.rules.matchTarget}</span>
                <div class="lp-seg-group">
                  {[4, 6, 8].map((v) => (
                    <button
                      key={v}
                      type="button"
                      class={`lp-seg-btn ${c.rules.matchTargetScore === v ? 'is-on' : ''}`}
                      onClick={() => c.updateRules({ matchTargetScore: v })}
                    >
                      ±{v}
                    </button>
                  ))}
                </div>
              </div>
              <div class="lp-rule-row">
                <span class="lp-rule-name">{t.rules.direction}</span>
                <div class="lp-seg-group">
                  {(['CCW', 'CW'] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      class={`lp-seg-btn ${c.rules.direction === dir ? 'is-on' : ''}`}
                      onClick={() => c.updateRules({ direction: dir })}
                    >
                      {dir}
                    </button>
                  ))}
                </div>
              </div>
              <div class="lp-rule-row">
                <span class="lp-rule-name">{t.rules.turnTimer}</span>
                <div class="lp-seg-group">
                  {([0, 20, 30, 45] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      class={`lp-seg-btn ${c.rules.turnTimerSeconds === sec ? 'is-on' : ''}`}
                      onClick={() => c.updateRules({ turnTimerSeconds: sec })}
                    >
                      {sec === 0 ? 'Off' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>
              <div class="lp-rule-row">
                <span class="lp-rule-name">{t.rules.allPass}</span>
                <div class="lp-seg-group">
                  <button
                    type="button"
                    class={`lp-seg-btn ${c.rules.allPassAction === 'REDEAL' ? 'is-on' : ''}`}
                    onClick={() => c.updateRules({ allPassAction: 'REDEAL' })}
                  >
                    {t.rules.redeal}
                  </button>
                  <button
                    type="button"
                    class={`lp-seg-btn ${c.rules.allPassAction === 'FORCED_DEALER_MIN_BID' ? 'is-on' : ''}`}
                    onClick={() => c.updateRules({ allPassAction: 'FORCED_DEALER_MIN_BID' })}
                  >
                    {t.rules.forced}
                  </button>
                </div>
              </div>
              {renderRuleToggle(t.rules.lastTrickBonus, 'lastTrickBonus')}
              {renderRuleToggle(t.rules.allowSeventh, 'allowSeventhCardTrump')}
              {renderRuleToggle(t.rules.allowSingle, 'allowSingleHand')}
              {renderRuleToggle(t.rules.allowDouble, 'allowDoubleRedouble')}
              {renderRuleToggle(t.rules.mustReveal, 'mustRevealWhenVoid')}
              {renderRuleToggle(t.rules.mustOvertrump, 'mustOvertrump')}
              {renderRuleToggle(t.rules.autoDouble, 'autoDoubleHighBid')}
            </div>
          </section>
        </div>
      </main>

      <footer class="lp-lobby-footer">
        <button type="button" class="lp-btn lp-btn-ghost" onClick={c.leaveToHome}>
          {t.leave}
        </button>
        <button type="button" class="lp-btn lp-btn-vermilion lp-btn-lg" onClick={c.startMatchFromLobby}>
          <Icon name="cards" size={18} />
          <span>{t.startMatch}</span>
        </button>
      </footer>
    </>
  );

  /* ---------------- TABLE SCREEN ---------------- */
  const hand = c.view?.hand ?? null;

  const trickSlotOfSeat = (seat: Seat): 'north' | 'west' | 'east' | 'south' => {
    if (seat === c.partnerSeat) return 'north';
    if (seat === c.leftSeat) return 'west';
    if (seat === c.rightSeat) return 'east';
    return 'south';
  };

  const renderOpponentSeat = (seat: Seat, posClass: string) => {
    const profile = c.seats.find((s) => s.seat === seat);
    if (!profile || !hand) return null;
    const isTurn = hand.turnSeat === seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER';
    const isBidder = hand.highestBidder === seat;
    const isSingle = hand.singleHandSeat === seat;
    const isDealer = hand.dealer === seat;
    const team = c.teamOfSeat(seat);
    const count = hand.cardCounts[seat];
    const speech = c.activeSpeech[seat];

    return (
      <div class={`lp-opp-seat ${posClass} ${isTurn ? 'is-turn' : ''}`}>
        {speech && <div class="lp-speech">{speech}</div>}
        <div class="lp-opp-head">
          <AvatarBadge avatarKey={profile.avatarKey} size={28} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div class="lp-opp-name">{profile.name}</div>
            <div class="lp-opp-sub">
              <span class={`lp-team-chip team-${team}`}>{team === 0 ? 'A' : 'B'}</span>
              <span class="tabular">{count}</span>
            </div>
          </div>
        </div>
        <div class="lp-card-pips" aria-hidden="true">
          {Array.from({ length: count }).map((_, idx) => (
            <span class="lp-card-pip" key={idx} />
          ))}
        </div>
        <div class="lp-opp-flags">
          {isDealer && <span class="lp-mini-tag">D</span>}
          {isBidder && <span class="lp-mini-tag bidder">{t.bid} {hand.highestBid}</span>}
          {isSingle && <span class="lp-mini-tag single">1H</span>}
          {isTurn && <span class="lp-mini-tag turn">{c.lang === 'bn' ? 'চাল' : 'TURN'}</span>}
        </div>
      </div>
    );
  };

  const trickPointsSum = useMemo(() => {
    if (!hand) return 0;
    return hand.currentTrick.plays.reduce((acc, p) => acc + c.pointsOf(p.card), 0);
  }, [hand, c.pointsOf]);

  const phaseLabel = !hand
    ? ''
    : hand.phase === 'BIDDING'
      ? t.bidding
      : hand.phase === 'CHOOSE_TRUMP'
        ? t.chooseTrump
        : hand.phase === 'DOUBLE_REDOUBLE'
          ? t.doublePhase
          : hand.phase === 'PLAYING'
            ? `${t.trick} ${hand.completedTricks.length + 1}/8`
            : hand.phase === 'MATCH_OVER'
              ? t.matchOver
              : t.handOver;

  const renderActionStrip = () => {
    if (!hand) return null;

    if (hand.phase === 'BIDDING') {
      if (c.isMyTurn && (c.canBidAmounts.length > 0 || c.canPassBid)) {
        return (
          <div class="lp-action-strip" role="region" aria-label={t.placeBid}>
            <div class="lp-action-head">
              <span>{t.placeBid}</span>
              {hand.highestBid && (
                <span class="lp-mini-tag bidder tabular">
                  {t.bid}: {hand.highestBid}
                </span>
              )}
            </div>
            <div class="lp-action-buttons">
              {c.canBidAmounts.map((amt) => (
                <button key={amt} type="button" class="lp-bid-ticket" onClick={() => c.placeBid(amt)}>
                  {amt}
                </button>
              ))}
              {c.canPassBid && (
                <button type="button" class="lp-btn lp-btn-sm lp-btn-ink" onClick={c.passBid}>
                  {t.pass}
                </button>
              )}
            </div>
          </div>
        );
      }
      return (
        <div class="lp-action-strip">
          <div class="lp-action-head">
            <span>{t.bidding}</span>
            <span class="lp-mini-tag">
              {t.waiting}: {c.seatLabel(hand.turnSeat)}
            </span>
          </div>
        </div>
      );
    }

    if (hand.phase === 'CHOOSE_TRUMP') {
      if (c.isMyTurn && (c.canChooseTrump || c.canSeventhCard)) {
        return (
          <div class="lp-action-strip" role="region" aria-label={t.pickTrump}>
            <div class="lp-action-head">
              <span>{t.pickTrump}</span>
            </div>
            <div class="lp-action-buttons">
              {c.canChooseTrump &&
                (['S', 'H', 'D', 'C'] as Suit[]).map((suit) => (
                  <button
                    key={suit}
                    type="button"
                    class="lp-suit-stamp"
                    onClick={() => c.chooseTrump(suit)}
                  >
                    <SuitMark suit={suit} size={20} />
                    <span>{c.lang === 'bn' ? SUIT_META[suit].bn : SUIT_META[suit].name}</span>
                  </button>
                ))}
              {c.canSeventhCard && (
                <button type="button" class="lp-btn lp-btn-prussian lp-btn-sm" onClick={c.chooseSeventhCardTrump}>
                  {t.useSeventh}
                </button>
              )}
            </div>
          </div>
        );
      }
      return (
        <div class="lp-action-strip">
          <div class="lp-action-head">
            <span>{t.chooseTrump}</span>
            <span class="lp-mini-tag">{c.seatLabel(hand.turnSeat)}</span>
          </div>
        </div>
      );
    }

    if (hand.phase === 'DOUBLE_REDOUBLE') {
      const hasDoubleAct = c.canDouble || c.canPassDouble || c.canRedouble || c.canPassRedouble || c.canSingleHand;
      if (c.isMyTurn && hasDoubleAct) {
        return (
          <div class="lp-action-strip" role="region" aria-label={t.doublePhase}>
            <div class="lp-action-head">
              <span>{t.doublePhase}</span>
              <span class="lp-mini-tag tabular">×{hand.doubleLevel}</span>
            </div>
            <div class="lp-action-buttons">
              {c.canDouble && (
                <button
                  type="button"
                  class="lp-btn lp-btn-vermilion lp-btn-sm"
                  onClick={() => c.dispatch({ type: 'DOUBLE' })}
                >
                  {t.doubleBtn}
                </button>
              )}
              {c.canPassDouble && (
                <button
                  type="button"
                  class="lp-btn lp-btn-ghost lp-btn-sm"
                  onClick={() => c.dispatch({ type: 'PASS_DOUBLE' })}
                >
                  {t.pass}
                </button>
              )}
              {c.canRedouble && (
                <button
                  type="button"
                  class="lp-btn lp-btn-vermilion lp-btn-sm"
                  onClick={() => c.dispatch({ type: 'REDOUBLE' })}
                >
                  {t.redoubleBtn}
                </button>
              )}
              {c.canPassRedouble && (
                <button
                  type="button"
                  class="lp-btn lp-btn-ghost lp-btn-sm"
                  onClick={() => c.dispatch({ type: 'PASS_REDOUBLE' })}
                >
                  {t.pass}
                </button>
              )}
              {c.canSingleHand && (
                <button
                  type="button"
                  class="lp-btn lp-btn-bottle lp-btn-sm"
                  onClick={() => c.dispatch({ type: 'DECLARE_SINGLE_HAND' })}
                >
                  {t.singleHandBtn}
                </button>
              )}
            </div>
          </div>
        );
      }
      return (
        <div class="lp-action-strip">
          <div class="lp-action-head">
            <span>{t.doublePhase}</span>
            <span class="lp-mini-tag">{c.seatLabel(hand.turnSeat)}</span>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderTable = () => {
    if (!c.view || !hand) return null;
    const teamScores = c.view.teamScores;
    const cardPts = hand.teamCardPoints;
    const isPlayingPhase = hand.phase === 'PLAYING';
    const hasMyQuickActions = isPlayingPhase && (c.canRevealTrump || c.canDeclarePair);

    return (
      <div class="lp-table-shell">
        {/* Top Ledger Bar */}
        <header class="lp-ledger-bar">
          <div class="lp-ledger-left">
            <button type="button" class="lp-icon-btn" onClick={c.leaveToHome} aria-label={t.leave}>
              <Icon name="back" size={16} />
            </button>
            <div class="lp-score-strip" aria-label={t.matchScore}>
              <div class="lp-score-cell">
                <span class="lp-team-chip team-0">{c.lang === 'bn' ? 'ক' : 'A'}</span>
                <span class="lp-score-val">{teamScores[0]}</span>
                <span class="lp-score-pts">({cardPts[0]})</span>
              </div>
              <div class="lp-score-cell">
                <span class="lp-team-chip team-1">{c.lang === 'bn' ? 'খ' : 'B'}</span>
                <span class="lp-score-val">{teamScores[1]}</span>
                <span class="lp-score-pts">({cardPts[1]})</span>
              </div>
            </div>
          </div>

          <div class="lp-ledger-mid">
            <div class="lp-contract-pill">
              <span>{t.hand} #{hand.handNumber}</span>
              <span>
                {t.bid}: {hand.highestBid ?? '—'}
              </span>
              {hand.effectiveTarget !== null && (
                <span>
                  {t.target}: {hand.effectiveTarget}
                </span>
              )}
              {hand.doubleLevel > 1 && <span class="lp-mini-tag bidder">×{hand.doubleLevel}</span>}
              {hand.pairDeclaredByTeam !== null && <span class="lp-mini-tag">K+Q</span>}
            </div>

            <div class={`lp-trump-badge ${hand.trumpRevealed ? 'is-revealed' : ''}`}>
              <span>{t.trump}:</span>
              {hand.visibleTrumpSuit ? (
                <SuitMark suit={hand.visibleTrumpSuit} size={16} />
              ) : (
                <span>{hand.isSeventhCardTrump ? t.seventh : t.hidden}</span>
              )}
              {hand.visibleTrumpSuit && hand.isSeventhCardTrump && <span class="lp-mini-tag">7TH</span>}
            </div>

            {c.rules.turnTimerSeconds > 0 && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
              <div class={`lp-timer-stamp ${c.turnSecondsLeft <= 7 ? 'is-urgent' : ''}`}>
                <Icon name="clock" size={14} />
                <span>{c.turnSecondsLeft}s</span>
              </div>
            )}
          </div>

          <div class="lp-ledger-right">
            <button type="button" class="lp-icon-btn" onClick={() => setOverlay('lasttrick')} title={t.lastTrick} aria-label={t.lastTrick}>
              <Icon name="history" size={16} />
            </button>
            <button type="button" class="lp-icon-btn" onClick={() => setOverlay('log')} title={t.log} aria-label={t.log}>
              <Icon name="log" size={16} />
            </button>
            <button type="button" class="lp-icon-btn" onClick={() => setOverlay('emotes')} title={t.emotes} aria-label={t.emotes}>
              <Icon name="emote" size={16} />
            </button>
            <button type="button" class="lp-icon-btn" onClick={c.toggleLang} aria-label={t.language}>
              {c.lang === 'en' ? 'বাং' : 'EN'}
            </button>
            <button type="button" class="lp-icon-btn" onClick={() => setOverlay('settings')} aria-label={t.settings}>
              <Icon name="settings" size={16} />
            </button>
          </div>
        </header>

        {/* Playing Arena */}
        <main class="lp-arena">
          {renderOpponentSeat(c.partnerSeat, 'lp-seat-pos-partner')}
          {renderOpponentSeat(c.leftSeat, 'lp-seat-pos-left')}
          {renderOpponentSeat(c.rightSeat, 'lp-seat-pos-right')}

          {/* Center Trick Medallion */}
          <section class="lp-trick-medallion" aria-label={phaseLabel}>
            <div class="lp-trick-inner">
              <div class="lp-trick-center-badge">
                <span class="lp-trick-pts-num">+{trickPointsSum}</span>
                <span class="lp-trick-phase-lbl">{phaseLabel}</span>
              </div>

              {hand.currentTrick.plays.map((play) => {
                const slot = trickSlotOfSeat(play.seat);
                return (
                  <div class={`lp-trick-slot-${slot} lp-played-wrap`} key={`${play.seat}-${play.card.id}`}>
                    <PlayingCard card={play.card} points={c.pointsOf(play.card)} size="sm" />
                    <span class="lp-played-who">{play.seat === c.mySeat ? t.you : c.seatLabel(play.seat)}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Player Anchor + Contextual Ticket + Quick Actions */}
          <div class="lp-seat-pos-me">
            {renderActionStrip()}

            <div class="lp-quick-row">
              <div class="lp-me-badge">
                <AvatarBadge avatarKey={c.avatarKey} size={28} />
                <span>{c.nickname || t.you}</span>
                <span class={`lp-team-chip team-${c.teamOfSeat(c.mySeat)}`}>
                  {c.teamOfSeat(c.mySeat) === 0 ? (c.lang === 'bn' ? 'ক' : 'A') : c.lang === 'bn' ? 'খ' : 'B'}
                </span>
                {hand.highestBidder === c.mySeat && <span class="lp-mini-tag bidder">{t.bid} {hand.highestBid}</span>}
                {hand.singleHandSeat === c.mySeat && <span class="lp-mini-tag single">1H</span>}
                {c.isMyTurn && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
                  <span class="lp-mini-tag turn">{t.yourTurn}</span>
                )}
                {c.activeSpeech[c.mySeat] && <span class="lp-me-speech">{c.activeSpeech[c.mySeat]}</span>}
              </div>

              {hasMyQuickActions && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {c.canRevealTrump && (
                    <button type="button" class="lp-btn lp-btn-sm lp-btn-ochre" onClick={c.revealTrump}>
                      <Icon name="eye" size={14} />
                      <span>{t.revealTrump}</span>
                    </button>
                  )}
                  {c.canDeclarePair && (
                    <button type="button" class="lp-btn lp-btn-sm lp-btn-prussian" onClick={c.declarePair}>
                      <Icon name="crown" size={14} />
                      <span>{t.declarePair}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Crisp Inked Hand Fan */}
        <footer class="lp-hand-tray" aria-label="Your cards">
          <div class="lp-hand-fan">
            {c.sortedHand.map((card) => {
              const isLegal = isPlayingPhase && c.isMyTurn && c.legalPlayableIds.has(card.id);
              const isDim = isPlayingPhase && c.isMyTurn && !c.legalPlayableIds.has(card.id);
              const isSeventh = hand.myHiddenSeventhCardId === card.id;
              return (
                <PlayingCard
                  key={card.id}
                  card={card}
                  points={c.pointsOf(card)}
                  size="hand"
                  legal={isLegal}
                  dim={isDim}
                  isSeventh={isSeventh}
                  onClick={isPlayingPhase ? () => c.playCard(card.id) : undefined}
                />
              );
            })}
          </div>
        </footer>
      </div>
    );
  };

  /* ---------------- OVERLAYS & OUTCOME SHEETS ---------------- */
  const renderLastTrickModal = () => {
    const tr: Trick | null = hand?.lastCompletedTrick ?? null;
    return (
      <Modal
        title={t.lastTrick}
        closeLabel={t.close}
        onClose={() => setOverlay(null)}
        footer={
          <button type="button" class="lp-btn lp-btn-sm" onClick={() => setOverlay(null)}>
            {t.close}
          </button>
        }
      >
        {!tr ? (
          <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{t.noTrickYet}</p>
        ) : (
          <>
            <div class="lp-stat-grid">
              <div class="lp-stat-box">
                <span class="lp-stat-label">{t.trick}</span>
                <span class="lp-stat-val">#{tr.index + 1}</span>
              </div>
              <div class="lp-stat-box">
                <span class="lp-stat-label">{t.pts}</span>
                <span class="lp-stat-val">+{tr.points}</span>
              </div>
            </div>
            <div class="lp-last-trick-grid">
              {tr.plays.map((p) => (
                <div key={p.card.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <PlayingCard card={p.card} points={c.pointsOf(p.card)} size="sm" />
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, textAlign: 'center', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                    {p.seat === c.mySeat ? t.you : c.seatLabel(p.seat)}
                    {tr.winner === p.seat && <Icon name="crown" size={12} />}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </Modal>
    );
  };

  const renderOutcomeModal = () => {
    if (!hand || !c.view || (hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER')) return null;
    const outcome = hand.outcome;
    const isMatchOver = hand.phase === 'MATCH_OVER' || c.view.winnerTeam !== null;
    const winnerLabel = c.view.winnerTeam === 0 ? t.teamA : t.teamB;

    return (
      <div class="lp-backdrop" role="dialog" aria-modal="true" aria-label={isMatchOver ? t.matchOver : t.handOver}>
        <div class="lp-modal">
          <div class="lp-modal-inner">
            <div class="lp-modal-head">
              <h2>{isMatchOver ? t.matchOver : `${t.hand} #${hand.handNumber}`}</h2>
            </div>
            <div class="lp-modal-body">
              {outcome?.type === 'REDEAL' && (
                <div class="lp-verdict-banner is-redeal">
                  <span class="lp-verdict-title">{t.redeal}</span>
                  <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                    {outcome.reason.replace(/_/g, ' ')}
                  </span>
                </div>
              )}

              {outcome?.type === 'SCORED' && (
                <>
                  <div class={`lp-verdict-banner ${outcome.madeContract ? 'is-made' : 'is-fail'}`}>
                    <span class="lp-verdict-title">
                      {isMatchOver
                        ? `${winnerLabel} ${t.winnerTeam}`
                        : outcome.madeContract
                          ? t.contractMade
                          : t.contractFailed}
                    </span>
                    <span class="tabular" style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                      {outcome.biddingTeam === 0 ? t.teamA : t.teamB} · {outcome.bidderPoints} / {outcome.effectiveTarget}
                    </span>
                  </div>

                  <div class="lp-stat-grid">
                    <div class="lp-stat-box">
                      <span class="lp-stat-label">{t.bidderPts}</span>
                      <span class="lp-stat-val">{outcome.bidderPoints}</span>
                    </div>
                    <div class="lp-stat-box">
                      <span class="lp-stat-label">{t.defenderPts}</span>
                      <span class="lp-stat-val">{outcome.defenderPoints}</span>
                    </div>
                    <div class="lp-stat-box">
                      <span class="lp-stat-label">{t.gameDelta}</span>
                      <span class="lp-stat-val">
                        {outcome.gamePointsDelta > 0 ? `+${outcome.gamePointsDelta}` : outcome.gamePointsDelta}
                      </span>
                    </div>
                    <div class="lp-stat-box">
                      <span class="lp-stat-label">{t.matchScore}</span>
                      <span class="lp-stat-val">
                        {c.view.teamScores[0]} : {c.view.teamScores[1]}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div class="lp-modal-foot">
              <button type="button" class="lp-btn lp-btn-ghost" onClick={c.leaveToHome}>
                {t.home}
              </button>
              {isMatchOver ? (
                <button type="button" class="lp-btn lp-btn-vermilion" onClick={c.rematch}>
                  {t.rematch}
                </button>
              ) : (
                <button type="button" class="lp-btn lp-btn-vermilion" onClick={c.nextHand}>
                  {t.nextHand}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div class={rootClass}>
      <div class="lp-box-frame">
        <div class="lp-box-inner">
          <PrinterRegMark pos="tl" />
          <PrinterRegMark pos="tr" />
          <PrinterRegMark pos="bl" />
          <PrinterRegMark pos="br" />

          {c.screen === 'home' && renderHome()}
          {c.screen === 'lobby' && renderLobby()}
          {c.screen === 'table' && renderTable()}
        </div>
      </div>

      {/* Modals */}
      {overlay === 'friends' && (
        <Modal
          title={t.friends}
          closeLabel={t.close}
          onClose={() => setOverlay(null)}
          footer={
            <button type="button" class="lp-btn lp-btn-sm" onClick={() => setOverlay(null)}>
              {t.close}
            </button>
          }
        >
          {c.friends.map((f) => (
            <div class="lp-list-row" key={f.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span class={`lp-status-dot ${f.status === 'online' ? '' : f.status === 'in_game' ? 'away' : 'off'}`} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{f.name}</div>
                  <div class="tabular" style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                    {f.status.replace('_', ' ')} · {f.rating}
                  </div>
                </div>
              </div>
              <button
                type="button"
                class={`lp-btn lp-btn-sm ${invitedIds[f.id] ? 'lp-btn-bottle' : ''}`}
                disabled={f.status === 'offline' || Boolean(invitedIds[f.id])}
                onClick={() => {
                  setInvitedIds((p) => ({ ...p, [f.id]: true }));
                  showToast(`${t.invited}: ${f.name}`);
                }}
              >
                {invitedIds[f.id] ? t.invited : t.invite}
              </button>
            </div>
          ))}
        </Modal>
      )}

      {overlay === 'howto' && (
        <Modal
          title={t.howToPlay}
          closeLabel={t.close}
          onClose={() => setOverlay(null)}
          footer={
            <button type="button" class="lp-btn lp-btn-sm" onClick={() => setOverlay(null)}>
              {t.close}
            </button>
          }
        >
          <p style={{ margin: 0, lineHeight: 1.55, color: 'var(--ink-soft)' }}>
            {c.lang === 'bn'
              ? '৩২টি তাস নিয়ে ৪ জন ২টি দলে খেলেন। প্রথম ৪টি তাস দেখে ডাক হয় (১৬–২৮), সর্বোচ্চ ডাকদাতা গোপন ট্রাম্প রঙ বাছেন। পরে আরও ৪টি করে তাস দেওয়া হয়। রানের রঙ না থাকলে ট্রাম্প দেখিয়ে খেলা যায়।'
              : 'Four players in two partnerships play with a 32-card deck. After the first 4 cards are dealt, players bid from 16 to 28. The highest bidder sets a hidden trump suit, then the final 4 cards are dealt. Any player void in the led suit may ask to reveal trump.'}
          </p>
          <table class="lp-rank-table">
            <thead>
              <tr>
                <th>{c.lang === 'bn' ? 'তাসের ক্রম' : 'Rank Order'}</th>
                <th>{c.lang === 'bn' ? 'পয়েন্ট' : 'Points'}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>J (Jack)</td><td>3</td></tr>
              <tr><td>9 (Nine)</td><td>2</td></tr>
              <tr><td>A (Ace)</td><td>1</td></tr>
              <tr><td>10 (Ten)</td><td>1</td></tr>
              <tr><td>K, Q, 8, 7</td><td>0</td></tr>
            </tbody>
          </table>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
            {c.lang === 'bn'
              ? 'মোট কার্ড পয়েন্ট ২৮ + শেষ পিঠের বোনাস ১ = ২৯। ট্রাম্প দেখানোর পর কারও হাতে ট্রাম্পের K ও Q থাকলে পেয়ার ডেকে লক্ষ্যমাত্রা ৪ কমাতে (বা বাড়াতে) পারেন।'
              : 'Total card points equal 28, plus 1 point for winning the final trick (29 total). Holding both K and Q of revealed trump allows declaring a Pair to adjust the target by 4.'}
          </p>
        </Modal>
      )}

      {overlay === 'settings' && (
        <Modal
          title={t.settings}
          closeLabel={t.close}
          onClose={() => setOverlay(null)}
          footer={
            <button type="button" class="lp-btn lp-btn-sm" onClick={() => setOverlay(null)}>
              {t.close}
            </button>
          }
        >
          <div class="lp-rules-list" style={{ border: '1.5px solid var(--ink)', borderRadius: '6px' }}>
            <div class="lp-rule-row">
              <span class="lp-rule-name">{t.language}</span>
              <button type="button" class="lp-btn lp-btn-sm" onClick={c.toggleLang}>
                {c.lang === 'en' ? 'English / বাংলা' : 'বাংলা / English'}
              </button>
            </div>
            <div class="lp-rule-row">
              <span class="lp-rule-name">{t.sound}</span>
              <button type="button" class={`lp-toggle-pill ${c.soundOn ? 'is-on' : ''}`} onClick={c.toggleSound}>
                {c.soundOn ? t.on : t.off}
              </button>
            </div>
            <div class="lp-rule-row">
              <span class="lp-rule-name">{t.vibrate}</span>
              <button type="button" class={`lp-toggle-pill ${c.vibrateOn ? 'is-on' : ''}`} onClick={c.toggleVibrate}>
                {c.vibrateOn ? t.on : t.off}
              </button>
            </div>
            <div class="lp-rule-row">
              <span class="lp-rule-name">{t.fourColor}</span>
              <button type="button" class={`lp-toggle-pill ${c.fourColor ? 'is-on' : ''}`} onClick={c.toggleFourColor}>
                {c.fourColor ? t.on : t.off}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {overlay === 'lasttrick' && renderLastTrickModal()}

      {overlay === 'log' && (
        <Modal
          title={t.log}
          closeLabel={t.close}
          onClose={() => setOverlay(null)}
          footer={
            <button type="button" class="lp-btn lp-btn-sm" onClick={() => setOverlay(null)}>
              {t.close}
            </button>
          }
        >
          {c.eventLog.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{t.noEventsYet}</p>
          ) : (
            <div class="lp-log-list">
              {c.eventLog.map((line, i) => (
                <div class="lp-log-line tabular" key={i}>
                  {line}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {overlay === 'emotes' && (
        <Modal
          title={t.emotes}
          closeLabel={t.close}
          onClose={() => setOverlay(null)}
        >
          <div class="lp-emote-grid">
            {EMOTE_CALLS.map((em) => {
              const label = c.lang === 'bn' ? em.bn : em.en;
              return (
                <button
                  key={em.en}
                  type="button"
                  class="lp-btn lp-btn-sm"
                  onClick={() => {
                    c.sendEmote(label);
                    setOverlay(null);
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </Modal>
      )}

      {c.screen === 'table' && renderOutcomeModal()}

      {toast && (
        <div class="lp-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
