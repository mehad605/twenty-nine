import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useGameController } from '@lab/shared/useGameController';
import type { Card, Seat, Suit } from '@twenty9/engine';

const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];

const SUIT_NAMES: Record<Suit, { en: string; bn: string }> = {
  S: { en: 'Spades', bn: 'ইস্কাবন' },
  H: { en: 'Hearts', bn: 'হরতন' },
  D: { en: 'Diamonds', bn: 'রুইতন' },
  C: { en: 'Clubs', bn: 'চিড়িতন' }
};

const AVATAR_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const;

const COPY = {
  en: {
    brand: 'Kantha Atelier',
    titlePre: 'Twenty-',
    titleNum: 'Nine',
    subtitle:
      'The four-player Bengal trick-taking classic, laid out on hand-dyed indigo cotton with unbleached khadi cards and saffron thread.',
    playBots: 'Play vs Bots',
    hostOnline: 'Host Online',
    hostWifi: 'Host Local Wi-Fi',
    joinPlaceholder: 'Room code (e.g. DHK-29A)',
    joinBtn: 'Join',
    howToPlay: 'How to Play',
    settings: 'Settings',
    playerCloth: 'Your Weave',
    nickname: 'Nickname',
    avatar: 'Loom Token',
    friends: 'Table Circle',
    invite: 'Invite',
    online: 'Online',
    inGame: 'In match',
    offline: 'Away',
    lobbyTitle: 'Match Lobby',
    copyCode: 'Copy code',
    copied: 'Copied',
    locked: 'Locked',
    unlocked: 'Open',
    leave: 'Leave',
    startMatch: 'Start Match',
    lobbyHint: 'Select any quadrant to move seats. Partners sit diagonally opposite.',
    rulesHeading: 'House Rules',
    teamA: 'Team A',
    teamB: 'Team B',
    you: 'You',
    host: 'Host',
    bot: 'Bot',
    hand: 'Hand',
    bid: 'Bid',
    target: 'Target',
    trumpHidden: 'Trump sealed',
    chooseBid: 'Place your bid',
    pass: 'Pass',
    chooseTrump: 'Select hidden trump',
    seventhCard: '7th Card',
    doubleQuestion: 'Raise the stakes?',
    double: 'Double ×2',
    redouble: 'Redouble ×4',
    singleHand: 'Single Hand',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare Pair K+Q',
    lastTrick: 'Last Trick',
    log: 'Play Log',
    emotes: 'Table Notes',
    waiting: 'Waiting for',
    handOver: 'Hand Complete',
    matchOver: 'Match Complete',
    redeal: 'Hand Redealt',
    contractMade: 'Contract Made',
    contractFailed: 'Contract Set',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    bidderPts: 'Bidder pts',
    defenderPts: 'Defender pts',
    delta: 'Game pts',
    winner: 'Winner',
    close: 'Close',
    sound: 'Sound cues',
    vibrate: 'Haptics',
    fourColor: 'Four-color suits',
    language: 'Language',
    sampleCaption: 'Sample woven trick · J+9 trump lead',
    factPts: '28 + 1',
    factPtsLabel: 'Total card points',
    factCards: '32 Cards',
    factCardsLabel: 'J, 9, A, 10, K, Q, 8, 7',
    factScore: '±6 Match',
    factScoreLabel: 'First to target wins',
    noTrickYet: 'No completed trick yet.',
    noLogYet: 'Actions will appear here as the hand unfolds.',
    trickPts: 'Trick',
    dealerTag: 'D',
    bidderTag: 'B'
  },
  bn: {
    brand: 'কাঁথা আঁতেলিয়ার',
    titlePre: 'ঊন',
    titleNum: 'ত্রিশ',
    subtitle:
      'চারজনের ঐতিহ্যবাহী কার্ড খেলা — নীল কাপড়ের টেবিলে খাদি কার্ড ও হলুদ সুতার নকশায় সাজানো।',
    playBots: 'বটের সাথে খেলুন',
    hostOnline: 'অনলাইন রুম',
    hostWifi: 'লোকাল ওয়াই-ফাই',
    joinPlaceholder: 'রুম কোড (যেমন DHK-29A)',
    joinBtn: 'যোগ দিন',
    howToPlay: 'খেলার নিয়ম',
    settings: 'সেটিংস',
    playerCloth: 'আপনার পরিচয়',
    nickname: 'নাম',
    avatar: 'টোকেন',
    friends: 'বন্ধুরা',
    invite: 'আমন্ত্রণ',
    online: 'অনলাইন',
    inGame: 'খেলছেন',
    offline: 'অফলাইন',
    lobbyTitle: 'ম্যাচ লবি',
    copyCode: 'কোড কপি',
    copied: 'কপি হয়েছে',
    locked: 'লক করা',
    unlocked: 'খোলা',
    leave: 'বের হন',
    startMatch: 'খেলা শুরু',
    lobbyHint: 'যেকোনো আসনে ক্লিক করে বসুন। পার্টনার থাকবেন আপনার বিপরীতে।',
    rulesHeading: 'খেলার সেটিংস',
    teamA: 'দল এ',
    teamB: 'দল বি',
    you: 'আপনি',
    host: 'হোস্ট',
    bot: 'বট',
    hand: 'হাত',
    bid: 'বিড',
    target: 'টার্গেট',
    trumpHidden: 'ট্রাম্প লুকানো',
    chooseBid: 'বিড দিন',
    pass: 'পাস',
    chooseTrump: 'গোপন ট্রাম্প বেছে নিন',
    seventhCard: '৭ম কার্ড',
    doubleQuestion: 'পয়েন্ট বাড়াবেন?',
    double: 'ডাবল ×২',
    redouble: 'রি-ডাবল ×৪',
    singleHand: 'সিঙ্গেল হ্যান্ড',
    revealTrump: 'ট্রাম্প খুলুন',
    declarePair: 'পেয়ার ঘোষণা (K+Q)',
    lastTrick: 'শেষ ট্রিক',
    log: 'লগ',
    emotes: 'মন্তব্য',
    waiting: 'অপেক্ষা:',
    handOver: 'হাত শেষ',
    matchOver: 'ম্যাচ শেষ',
    redeal: 'পুনরায় বাঁটা',
    contractMade: 'চুক্তি পূর্ণ',
    contractFailed: 'চুক্তি ব্যর্থ',
    nextHand: 'পরবর্তী হাত',
    rematch: 'আবার খেলুন',
    bidderPts: 'বিডারের পয়েন্ট',
    defenderPts: 'বিপক্ষের পয়েন্ট',
    delta: 'ম্যাচ পয়েন্ট',
    winner: 'বিজয়ী',
    close: 'বন্ধ করুন',
    sound: 'শব্দ',
    vibrate: 'ভাইব্রেশন',
    fourColor: 'চার রঙের স্যুট',
    language: 'ভাষা',
    sampleCaption: 'নমুনা ট্রিক · J+9 ট্রাম্প লিড',
    factPts: '২৮ + ১',
    factPtsLabel: 'মোট কার্ড পয়েন্ট',
    factCards: '৩২ কার্ড',
    factCardsLabel: 'J, 9, A, 10, K, Q, 8, 7',
    factScore: '±৬ ম্যাচ',
    factScoreLabel: 'টার্গেটে পৌঁছলেই জয়',
    noTrickYet: 'এখনো কোনো ট্রিক শেষ হয়নি।',
    noLogYet: 'খেলার বিবরণ এখানে দেখা যাবে।',
    trickPts: 'ট্রিক',
    dealerTag: 'D',
    bidderTag: 'B'
  }
} as const;

const EMOTES_EN = ['Well played!', 'Nice lead', 'Hold the trump', 'Good partner', 'Ooh, close!', 'Let us go!'];
const EMOTES_BN = ['দারুণ খেলেছেন!', 'চমৎকার চাল', 'ট্রাম্প ধরে রাখুন', 'সাবাশ পার্টনার', 'উফ, একটুর জন্য!', 'চলুন শুরু করি!'];

/* ---------- Authored Geometric SVG Icons & Marks ---------- */

function SuitMark({ suit, size = 16, color = 'currentColor' }: { suit: Suit; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      {suit === 'S' && (
        <path d="M12 2C12 2 4 9.2 4 14.2C4 16.9 6 18.8 8.4 18.8C9.8 18.8 10.9 18.1 11.4 17.2L10.3 21H13.7L12.6 17.2C13.1 18.1 14.2 18.8 15.6 18.8C18 18.8 20 16.9 20 14.2C20 9.2 12 2 12 2Z" />
      )}
      {suit === 'H' && (
        <path d="M12 20.6C12 20.6 3.5 14.8 3.5 8.8C3.5 6 5.6 4 8.2 4C9.9 4 11.3 4.9 12 6.2C12.7 4.9 14.1 4 15.8 4C18.4 4 20.5 6 20.5 8.8C20.5 14.8 12 20.6 12 20.6Z" />
      )}
      {suit === 'D' && <path d="M12 2.2L20.2 12L12 21.8L3.8 12L12 2.2Z" />}
      {suit === 'C' && (
        <path d="M12 3C9.6 3 7.8 4.8 7.8 7.1C7.8 8.1 8.1 8.9 8.7 9.6C8.3 9.5 7.9 9.4 7.4 9.4C5.1 9.4 3.3 11.2 3.3 13.5C3.3 15.8 5.1 17.6 7.4 17.6C9 17.6 10.3 16.7 11 15.4L10 21H14L13 15.4C13.7 16.7 15 17.6 16.6 17.6C18.9 17.6 20.7 15.8 20.7 13.5C20.7 11.2 18.9 9.4 16.6 9.4C16.1 9.4 15.7 9.5 15.3 9.6C15.9 8.9 16.2 8.1 16.2 7.1C16.2 4.8 14.4 3 12 3Z" />
      )}
    </svg>
  );
}

function KanthaIcon({
  name,
  size = 18
}: {
  name:
    | 'play'
    | 'globe'
    | 'wifi'
    | 'help'
    | 'settings'
    | 'copy'
    | 'check'
    | 'lock'
    | 'unlock'
    | 'back'
    | 'clock'
    | 'cards'
    | 'list'
    | 'chat'
    | 'close'
    | 'crown'
    | 'eye'
    | 'pair'
    | 'sound'
    | 'mute'
    | 'loom';
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {name === 'play' && <polygon points="7 5 19 12 7 19 7 5" fill="currentColor" stroke="none" />}
      {name === 'globe' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18Z" />
        </>
      )}
      {name === 'wifi' && (
        <>
          <path d="M3.5 9.5a13 13 0 0 1 17 0" />
          <path d="M6.8 13a8.4 8.4 0 0 1 10.4 0" />
          <path d="M10 16.4a3.6 3.6 0 0 1 4 0" />
          <circle cx="12" cy="19.3" r="1" fill="currentColor" stroke="none" />
        </>
      )}
      {name === 'help' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9.4a2.5 2.5 0 1 1 3.7 2.2c-.9.5-1.3 1-1.3 2" />
          <circle cx="12" cy="16.8" r="0.8" fill="currentColor" stroke="none" />
        </>
      )}
      {name === 'settings' && (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1-1.9 1.9-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V20h-2.6v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1-1.9-1.9.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H4v-2.6h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1 1.9-1.9.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V4h2.6v.1a1.6 1.6 0 0 0 1 1.5h.1a1.6 1.6 0 0 0 1.8-.3l.1-.1 1.9 1.9-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H20v2.6h-.1a1.6 1.6 0 0 0-1.5 1Z" />
        </>
      )}
      {name === 'copy' && (
        <>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
        </>
      )}
      {name === 'check' && <path d="M5 12.5l4.5 4.5L19 7.5" />}
      {name === 'lock' && (
        <>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </>
      )}
      {name === 'unlock' && (
        <>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 7.4-2" />
        </>
      )}
      {name === 'back' && <path d="M15 5l-7 7 7 7" />}
      {name === 'clock' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.2 2" />
        </>
      )}
      {name === 'cards' && (
        <>
          <rect x="5" y="5" width="11" height="14" rx="2" />
          <path d="M9 3h8a2 2 0 0 1 2 2v12" />
        </>
      )}
      {name === 'list' && (
        <>
          <path d="M5 7h14" />
          <path d="M5 12h14" />
          <path d="M5 17h9" />
        </>
      )}
      {name === 'chat' && <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 3V6Z" />}
      {name === 'close' && (
        <>
          <path d="M6 6l12 12" />
          <path d="M18 6L6 18" />
        </>
      )}
      {name === 'crown' && <path d="M4 17L6 7l6 5 6-5 2 10H4Z" />}
      {name === 'eye' && (
        <>
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="2.5" />
        </>
      )}
      {name === 'pair' && (
        <>
          <path d="M12 4l4 8-4 8-4-8 4-8Z" />
          <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
        </>
      )}
      {name === 'sound' && (
        <>
          <path d="M5 9.5H8.5L13.5 5v14L8.5 14.5H5v-5Z" />
          <path d="M16.5 9a4 4 0 0 1 0 6" />
          <path d="M19 6.5a7.5 7.5 0 0 1 0 11" />
        </>
      )}
      {name === 'mute' && (
        <>
          <path d="M5 9.5H8.5L13.5 5v14L8.5 14.5H5v-5Z" />
          <path d="M16.5 9.5l5 5" />
          <path d="M21.5 9.5l-5 5" />
        </>
      )}
      {name === 'loom' && (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M12 4v16" />
          <path d="M4 12h16" />
          <path d="M12 7l5 5-5 5-5-5 5-5Z" fill="#DF9D1F" stroke="none" />
        </>
      )}
    </svg>
  );
}

/* Geometric Kantha textile avatar tokens — distinct, crisp, non-emoji */
function LoomAvatar({ avatarKey, size = 34 }: { avatarKey: string; size?: number }) {
  const palettes: Record<string, { bg: string; a: string; b: string; shape: number }> = {
    p1: { bg: '#1F3054', a: '#DF9D1F', b: '#F4EDE0', shape: 0 },
    p2: { bg: '#8C2D23', a: '#F4EDE0', b: '#DF9D1F', shape: 1 },
    p3: { bg: '#19543B', a: '#F0B643', b: '#F4EDE0', shape: 2 },
    p4: { bg: '#3E2E52', a: '#E87D70', b: '#F4EDE0', shape: 3 },
    p5: { bg: '#7D4E07', a: '#F4EDE0', b: '#16233E', shape: 4 },
    p6: { bg: '#16233E', a: '#E87D70', b: '#DF9D1F', shape: 5 }
  };
  const p = palettes[avatarKey] ?? palettes.p1!;
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" style={{ flexShrink: 0, borderRadius: '9px' }}>
      <rect width="36" height="36" rx="9" fill={p.bg} />
      <rect x="3" y="3" width="30" height="30" rx="6" fill="none" stroke={p.a} stroke-width="1" stroke-dasharray="3 2.5" opacity="0.7" />
      {p.shape === 0 && (
        <>
          <polygon points="18,7 29,18 18,29 7,18" fill={p.a} />
          <polygon points="18,12 24,18 18,24 12,18" fill={p.b} />
        </>
      )}
      {p.shape === 1 && (
        <>
          <circle cx="18" cy="18" r="9" fill="none" stroke={p.a} stroke-width="2.4" />
          <polygon points="18,9 26,18 18,27 10,18" fill={p.b} />
          <circle cx="18" cy="18" r="3" fill={p.bg} />
        </>
      )}
      {p.shape === 2 && (
        <>
          <rect x="10" y="10" width="16" height="16" rx="2" fill={p.a} />
          <rect x="13" y="13" width="10" height="10" transform="rotate(45 18 18)" fill={p.b} />
        </>
      )}
      {p.shape === 3 && (
        <>
          <path d="M18 7 L22 14 L29 18 L22 22 L18 29 L14 22 L7 18 L14 14 Z" fill={p.a} />
          <circle cx="18" cy="18" r="3.2" fill={p.b} />
        </>
      )}
      {p.shape === 4 && (
        <>
          <polygon points="18,8 28,25 8,25" fill={p.a} />
          <polygon points="18,28 25,15 11,15" fill={p.b} opacity="0.88" />
        </>
      )}
      {p.shape === 5 && (
        <>
          <circle cx="18" cy="18" r="10" fill={p.a} />
          <path d="M18 8 V28 M8 18 H28" stroke={p.bg} stroke-width="2.2" />
          <circle cx="18" cy="18" r="4" fill={p.b} />
        </>
      )}
    </svg>
  );
}

function StitchDivider({ color = '#CDBE9F' }: { color?: string }) {
  return (
    <svg class="stitch-divider" viewBox="0 0 400 14" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" y1="7" x2="400" y2="7" stroke={color} stroke-width="1.4" stroke-dasharray="7 5" vector-effect="non-scaling-stroke" />
    </svg>
  );
}

function WoodblockCard({
  card,
  size = 'md',
  points,
  isLegal,
  isMuted,
  isSeventhSeal,
  onClick,
  className = ''
}: {
  card: Card;
  size?: 'sm' | 'md' | 'lg';
  points?: number;
  isLegal?: boolean;
  isMuted?: boolean;
  isSeventhSeal?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const isFace = card.rank === 'J' || card.rank === 'K' || card.rank === 'Q';
  const markSize = size === 'sm' ? 18 : size === 'md' ? 24 : 28;
  const cornerSuit = size === 'sm' ? 8 : 10;

  const classes = [
    'wc',
    `wc--${size}`,
    `wc--suit-${card.suit}`,
    onClick ? 'wc--hand' : '',
    isLegal ? 'wc--legal' : '',
    isMuted ? 'wc--muted' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  const inner = (
    <>
      <span class="wc-frame" aria-hidden="true" />
      <span class="wc-corner wc-corner--tl">
        <span class="wc-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={cornerSuit} />
      </span>
      <span class="wc-body" aria-hidden="true">
        <span class="wc-center-mark">
          {isFace ? (
            <svg width={markSize + 4} height={markSize + 4} viewBox="0 0 32 32">
              <polygon
                points="16,2 30,16 16,30 2,16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.4"
                stroke-dasharray="3 2"
                opacity="0.55"
              />
              <g transform="translate(7 7)">
                <SuitMark suit={card.suit} size={18} />
              </g>
            </svg>
          ) : (
            <SuitMark suit={card.suit} size={markSize} />
          )}
        </span>
      </span>
      {points !== undefined && points > 0 && !isSeventhSeal && <span class="wc-pts">{points}</span>}
      {isSeventhSeal && <span class="wc-seventh-seal">7</span>}
      <span class="wc-corner wc-corner--br" aria-hidden="true">
        <span class="wc-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={cornerSuit} />
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        class={classes}
        onClick={onClick}
        disabled={Boolean(isMuted)}
        aria-label={`${card.rank} of ${SUIT_NAMES[card.suit].en}${points ? `, ${points} points` : ''}`}
      >
        {inner}
      </button>
    );
  }
  return <div class={classes}>{inner}</div>;
}

const SAMPLE_TRICK_CARDS: readonly Card[] = [
  { id: 'KS', suit: 'S', rank: 'K' },
  { id: '9H', suit: 'H', rank: '9' },
  { id: 'AD', suit: 'D', rank: 'A' },
  { id: 'JS', suit: 'S', rank: 'J' }
];

function VariantApp() {
  const c = useGameController('Anika');
  const t = COPY[c.lang];
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [modal, setModal] = useState<null | 'help' | 'settings' | 'lastTrick' | 'log' | 'emotes'>(null);
  const [sweepKey, setSweepKey] = useState(0);
  const prevTrickCount = useRef(0);

  useEffect(() => {
    document.documentElement.lang = c.lang;
  }, [c.lang]);

  const hand = c.view?.hand ?? null;
  const completedCount = hand?.completedTricks.length ?? 0;

  useEffect(() => {
    if (completedCount > prevTrickCount.current) {
      setSweepKey((k) => k + 1);
    }
    prevTrickCount.current = completedCount;
  }, [completedCount]);

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(c.roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const seatPos = useMemo(
    () => ({
      top: c.partnerSeat,
      left: c.leftSeat,
      right: c.rightSeat,
      bottom: c.mySeat
    }),
    [c.partnerSeat, c.leftSeat, c.rightSeat, c.mySeat]
  );

  const slotOfSeat = (seat: Seat): 'top' | 'left' | 'right' | 'bottom' => {
    if (seat === seatPos.top) return 'top';
    if (seat === seatPos.left) return 'left';
    if (seat === seatPos.right) return 'right';
    return 'bottom';
  };

  const appClass = ['ka-app', c.fourColor ? 'four-color' : '', c.lang === 'bn' ? 'lang-bn' : ''].filter(Boolean).join(' ');

  const renderSeatPlaque = (seat: Seat, orientation: 'row' | 'side') => {
    const profile = c.seats.find((s) => s.seat === seat);
    const isTurn = hand?.turnSeat === seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER';
    const isDealer = hand?.dealer === seat;
    const isBidder = hand?.highestBidder === seat && hand.highestBid !== null;
    const speech = c.activeSpeech[seat];
    const cardCount = hand?.cardCounts[seat] ?? 0;
    const team = c.teamOfSeat(seat);
    return (
      <div
        class={[
          'seat-plaque',
          orientation === 'side' ? 'seat-plaque--side' : '',
          isTurn ? 'seat-plaque--active' : '',
          seat === c.mySeat ? 'seat-plaque--me' : ''
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {speech && <div class="speech-bubble">{speech}</div>}
        <LoomAvatar avatarKey={profile?.avatarKey ?? 'p1'} size={orientation === 'side' ? 38 : 34} />
        <div class="seat-plaque-info">
          <span class="seat-plaque-name">{profile?.name ?? c.seatLabel(seat)}</span>
          <span class="seat-plaque-meta">
            <span
              class="score-dot"
              style={{
                backgroundColor: team === 0 ? '#DF9D1F' : '#E87D70',
                display: 'inline-block'
              }}
            />
            <span>{cardCount}c</span>
            {isDealer && <span class="seat-tag seat-tag--dim">{t.dealerTag}</span>}
            {isBidder && <span class="seat-tag">{hand?.highestBid}</span>}
            {hand?.singleHandSeat === seat && <span class="seat-tag seat-tag--madder">1H</span>}
          </span>
        </div>
      </div>
    );
  };

  /* ---------------- HOME ---------------- */
  if (c.screen === 'home') {
    return (
      <div class={appClass}>
        <main class="home-shell">
          <section class="home-loom">
            {/* Geometric running-stitch perimeter border */}
            <svg class="home-loom-border" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <rect
                x="0.6"
                y="0.6"
                width="98.8"
                height="98.8"
                rx="1.6"
                fill="none"
                stroke="#DF9D1F"
                stroke-width="1.2"
                stroke-dasharray="6 5"
                vector-effect="non-scaling-stroke"
                opacity="0.48"
              />
            </svg>

            <div class="home-loom-inner">
              <header class="home-topbar">
                <div class="loom-brand-mark">
                  <KanthaIcon name="loom" size={20} />
                  <span>{t.brand}</span>
                </div>
                <button type="button" class="icon-btn icon-btn--indigo" onClick={c.toggleLang}>
                  {c.lang === 'en' ? 'বাংলা' : 'EN'}
                </button>
              </header>

              <div class="home-hero-grid">
                <div>
                  <h1 class="home-title">
                    {t.titlePre}
                    <span class="home-title-num">{t.titleNum}</span>
                  </h1>
                  <p class="home-subtitle">{t.subtitle}</p>

                  <div class="home-actions">
                    <button type="button" class="btn btn-saffron" onClick={c.startBotsMatch}>
                      <KanthaIcon name="play" size={16} />
                      <span>{t.playBots}</span>
                    </button>
                    <button type="button" class="btn btn-khadi" onClick={() => c.createLobby('online')}>
                      <KanthaIcon name="globe" size={16} />
                      <span>{t.hostOnline}</span>
                    </button>
                    <button type="button" class="btn btn-outline-light" onClick={() => c.createLobby('lan')}>
                      <KanthaIcon name="wifi" size={16} />
                      <span>{t.hostWifi}</span>
                    </button>
                  </div>

                  <form
                    class="home-join-row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      c.joinLobby(joinCode);
                    }}
                  >
                    <input
                      class="home-join-input"
                      type="text"
                      value={joinCode}
                      onInput={(e) => setJoinCode((e.target as HTMLInputElement).value)}
                      placeholder={t.joinPlaceholder}
                      aria-label={t.joinPlaceholder}
                    />
                    <button type="submit" class="btn btn-madder">
                      {t.joinBtn}
                    </button>
                  </form>
                </div>

                {/* Woven sample trick preview */}
                <aside class="loom-sample" aria-label={t.sampleCaption}>
                  <div class="loom-sample-canvas">
                    <svg class="loom-sample-svg" viewBox="0 0 244 224" aria-hidden="true">
                      <circle
                        cx="122"
                        cy="112"
                        r="94"
                        fill="none"
                        stroke="#344B7A"
                        stroke-width="1.2"
                        stroke-dasharray="5 4"
                      />
                      <polygon
                        points="122,12 222,112 122,212 22,112"
                        fill="none"
                        stroke="#DF9D1F"
                        stroke-width="1"
                        stroke-dasharray="4 3"
                        opacity="0.5"
                      />
                    </svg>
                    <div class="sample-card sample-card--top">
                      <WoodblockCard card={SAMPLE_TRICK_CARDS[0]!} size="md" points={0} />
                    </div>
                    <div class="sample-card sample-card--left">
                      <WoodblockCard card={SAMPLE_TRICK_CARDS[1]!} size="md" points={2} />
                    </div>
                    <div class="sample-card sample-card--right">
                      <WoodblockCard card={SAMPLE_TRICK_CARDS[2]!} size="md" points={1} />
                    </div>
                    <div class="sample-card sample-card--bottom">
                      <WoodblockCard card={SAMPLE_TRICK_CARDS[3]!} size="md" points={3} />
                    </div>
                  </div>
                  <div class="loom-sample-meta">
                    <SuitMark suit="S" size={14} color="#DF9D1F" />
                    <span>{t.sampleCaption}</span>
                  </div>
                </aside>
              </div>

              <footer class="loom-facts">
                <div class="loom-fact">
                  <strong>{t.factPts}</strong>
                  <span>{t.factPtsLabel}</span>
                </div>
                <div class="loom-fact">
                  <strong>{t.factCards}</strong>
                  <span>{t.factCardsLabel}</span>
                </div>
                <div class="loom-fact">
                  <strong>{t.factScore}</strong>
                  <span>{t.factScoreLabel}</span>
                </div>
              </footer>
            </div>
          </section>

          <aside class="home-khadi">
            <div class="khadi-util-row">
              <button
                type="button"
                class="icon-btn icon-btn--khadi"
                onClick={c.toggleSound}
                aria-label={t.sound}
                title={t.sound}
              >
                <KanthaIcon name={c.soundOn ? 'sound' : 'mute'} size={17} />
              </button>
              <button type="button" class="icon-btn icon-btn--khadi" onClick={() => setModal('help')}>
                <KanthaIcon name="help" size={16} />
                <span>{t.howToPlay}</span>
              </button>
              <button
                type="button"
                class="icon-btn icon-btn--khadi"
                onClick={() => setModal('settings')}
                aria-label={t.settings}
                title={t.settings}
              >
                <KanthaIcon name="settings" size={17} />
              </button>
            </div>

            <div class="khadi-section">
              <h2 class="khadi-heading">{t.playerCloth}</h2>
              <div>
                <label class="field-label" htmlFor="ka-nickname">
                  {t.nickname}
                </label>
                <input
                  id="ka-nickname"
                  class="khadi-input"
                  type="text"
                  maxLength={18}
                  value={c.nickname}
                  onInput={(e) => c.setNickname((e.target as HTMLInputElement).value)}
                  placeholder="Anika"
                />
              </div>

              <div>
                <span class="field-label">{t.avatar}</span>
                <div class="avatar-picker">
                  {AVATAR_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      class={['avatar-swatch', c.avatarKey === key ? 'avatar-swatch--active' : ''].filter(Boolean).join(' ')}
                      onClick={() => c.setAvatarKey(key)}
                      aria-label={`Token ${key}`}
                      aria-pressed={c.avatarKey === key}
                    >
                      <LoomAvatar avatarKey={key} size={32} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <StitchDivider color="#CDBE9F" />

            <div class="khadi-section">
              <h2 class="khadi-heading">{t.friends}</h2>
              <div class="friends-list">
                {c.friends.map((fr) => (
                  <div key={fr.id} class="friend-row">
                    <div class="friend-meta">
                      <span class={`status-dot status-dot--${fr.status}`} aria-hidden="true" />
                      <div>
                        <div class="friend-name">{fr.name}</div>
                        <div class="friend-sub">
                          {fr.status === 'online' ? t.online : fr.status === 'in_game' ? t.inGame : t.offline} · {fr.rating}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-dark"
                      disabled={fr.status === 'offline'}
                      onClick={() => c.createLobby('online')}
                    >
                      {t.invite}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </main>

        {modal === 'help' && renderHelpModal()}
        {modal === 'settings' && renderSettingsModal()}
      </div>
    );
  }

  /* ---------------- LOBBY ---------------- */
  if (c.screen === 'lobby') {
    return (
      <div class={appClass}>
        <div class="lobby-shell">
          <header class="lobby-header">
            <div class="lobby-title-group">
              <h1 class="lobby-heading">{t.lobbyTitle}</h1>
              <button type="button" class="room-code-pill" onClick={copyRoomCode}>
                <span>{c.roomCode}</span>
                <KanthaIcon name={copied ? 'check' : 'copy'} size={15} />
                <span style={{ fontSize: '0.72rem', letterSpacing: '0.02em' }}>
                  {copied ? t.copied : t.copyCode}
                </span>
              </button>
              <span class="lobby-mode-tag">{c.mode === 'lan' ? t.hostWifi : t.hostOnline}</span>
            </div>

            <div class="lobby-header-actions">
              <button
                type="button"
                class={['icon-btn', 'icon-btn--indigo', c.locked ? 'icon-btn--active' : ''].filter(Boolean).join(' ')}
                onClick={() => c.setLocked(!c.locked)}
              >
                <KanthaIcon name={c.locked ? 'lock' : 'unlock'} size={15} />
                <span>{c.locked ? t.locked : t.unlocked}</span>
              </button>
              <button type="button" class="btn btn-sm btn-outline-light" onClick={c.leaveToHome}>
                <KanthaIcon name="back" size={15} />
                <span>{t.leave}</span>
              </button>
            </div>
          </header>

          <div class="lobby-body">
            <section class="lobby-cloth">
              <div class="quadrant-board">
                {([0, 2, 1, 3] as Seat[]).map((seat) => {
                  const s = c.seats.find((item) => item.seat === seat)!;
                  const team = c.teamOfSeat(seat);
                  const isMine = seat === c.mySeat;
                  return (
                    <button
                      key={seat}
                      type="button"
                      class={['seat-quad', isMine ? 'seat-quad--mine' : ''].filter(Boolean).join(' ')}
                      onClick={() => c.moveToSeat(seat)}
                    >
                      <div class="seat-quad-top">
                        <span class={`team-pill ${team === 0 ? 'team-pill--a' : 'team-pill--b'}`}>
                          {team === 0 ? t.teamA : t.teamB}
                        </span>
                        {s.isHost && <KanthaIcon name="crown" size={15} />}
                      </div>
                      <div class="seat-quad-profile">
                        <LoomAvatar avatarKey={s.avatarKey} size={42} />
                        <div>
                          <div class="seat-quad-name">{s.name}</div>
                          <div class="seat-quad-role">
                            {isMine ? t.you : s.isBot ? t.bot : s.handle} · Seat {seat + 1}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p class="lobby-hint">{t.lobbyHint}</p>
            </section>

            <aside class="lobby-rules">
              <h2 class="khadi-heading">{t.rulesHeading}</h2>
              <div class="rules-grid">
                <div class="rule-row">
                  <div class="rule-label">
                    <strong>Minimum Bid</strong>
                    <span>Opening contract floor</span>
                  </div>
                  <div class="seg-group">
                    {([15, 16] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        class={['seg-btn', c.rules.minBid === val ? 'seg-btn--active' : ''].filter(Boolean).join(' ')}
                        onClick={() => c.updateRules({ minBid: val })}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="rule-row">
                  <div class="rule-label">
                    <strong>Match Target</strong>
                    <span>Game points to win</span>
                  </div>
                  <div class="seg-group">
                    {([6, 9, 12] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        class={['seg-btn', c.rules.matchTargetScore === val ? 'seg-btn--active' : ''].filter(Boolean).join(' ')}
                        onClick={() => c.updateRules({ matchTargetScore: val })}
                      >
                        ±{val}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="rule-row">
                  <div class="rule-label">
                    <strong>Turn Timer</strong>
                    <span>Seconds per move</span>
                  </div>
                  <div class="seg-group">
                    {([0, 20, 30, 45] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        class={['seg-btn', c.rules.turnTimerSeconds === val ? 'seg-btn--active' : ''].filter(Boolean).join(' ')}
                        onClick={() => c.updateRules({ turnTimerSeconds: val })}
                      >
                        {val === 0 ? 'Off' : `${val}s`}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="rule-row">
                  <div class="rule-label">
                    <strong>Play Direction</strong>
                    <span>Turn order around table</span>
                  </div>
                  <div class="seg-group">
                    {(['CCW', 'CW'] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        class={['seg-btn', c.rules.direction === val ? 'seg-btn--active' : ''].filter(Boolean).join(' ')}
                        onClick={() => c.updateRules({ direction: val })}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <RuleToggle
                  label="Last Trick Bonus (+1)"
                  sub="29 total card points"
                  checked={c.rules.lastTrickBonus}
                  onToggle={() => c.updateRules({ lastTrickBonus: !c.rules.lastTrickBonus })}
                />
                <RuleToggle
                  label="7th Card Trump"
                  sub="Lock bidder's 7th card as trump"
                  checked={c.rules.allowSeventhCardTrump}
                  onToggle={() => c.updateRules({ allowSeventhCardTrump: !c.rules.allowSeventhCardTrump })}
                />
                <RuleToggle
                  label="Single Hand"
                  sub="Play solo for ±3 game points"
                  checked={c.rules.allowSingleHand}
                  onToggle={() => c.updateRules({ allowSingleHand: !c.rules.allowSingleHand })}
                />
                <RuleToggle
                  label="Double & Redouble"
                  sub="Raise stakes ×2 and ×4"
                  checked={c.rules.allowDoubleRedouble}
                  onToggle={() => c.updateRules({ allowDoubleRedouble: !c.rules.allowDoubleRedouble })}
                />
                <RuleToggle
                  label="Auto-double High Bids"
                  sub="Automatically ×2 for bids ≥21"
                  checked={c.rules.autoDoubleHighBid}
                  onToggle={() => c.updateRules({ autoDoubleHighBid: !c.rules.autoDoubleHighBid })}
                />
                <RuleToggle
                  label="Must Overtrump"
                  sub="Beat active trump when possible"
                  checked={c.rules.mustOvertrump}
                  onToggle={() => c.updateRules({ mustOvertrump: !c.rules.mustOvertrump })}
                />
              </div>

              <button type="button" class="btn btn-saffron" style={{ width: '100%', marginTop: 'auto' }} onClick={c.startMatchFromLobby}>
                <KanthaIcon name="play" size={16} />
                <span>{t.startMatch}</span>
              </button>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- TABLE ---------------- */
  const teamScores = c.view?.teamScores ?? [0, 0];
  const cardPts = hand?.teamCardPoints ?? [0, 0];
  const trumpSuit = hand?.visibleTrumpSuit ?? null;
  const multiplier = hand?.doubleLevel ?? 1;
  const isOutcomeOpen = hand && (hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER');

  const playedBySlot: Partial<Record<'top' | 'left' | 'right' | 'bottom', { card: Card; seat: Seat }>> = {};
  if (hand) {
    for (const play of hand.currentTrick.plays) {
      playedBySlot[slotOfSeat(play.seat)] = { card: play.card, seat: play.seat };
    }
  }

  return (
    <div class={appClass}>
      <div class="table-shell">
        <header class="table-hud">
          <div class="hud-scores">
            <div class="score-chip score-chip--a">
              <span class="score-dot" />
              <span>{t.teamA}</span>
              <span class="score-val">{teamScores[0]}</span>
              <span class="score-pts">({cardPts[0]} pts)</span>
            </div>
            <div class="score-chip score-chip--b">
              <span class="score-dot" />
              <span>{t.teamB}</span>
              <span class="score-val">{teamScores[1]}</span>
              <span class="score-pts">({cardPts[1]} pts)</span>
            </div>
          </div>

          <div class="hud-center">
            <span class="contract-pill">
              {t.hand} #{hand?.handNumber ?? 1}
              {hand?.highestBid ? ` · ${t.bid} ${hand.highestBid}` : ''}
              {hand?.effectiveTarget && hand.effectiveTarget !== hand.highestBid ? ` → ${hand.effectiveTarget}` : ''}
              {multiplier > 1 ? ` · ×${multiplier}` : ''}
            </span>

            <span class={['trump-pill', !trumpSuit ? 'trump-pill--hidden' : ''].filter(Boolean).join(' ')}>
              {trumpSuit ? (
                <>
                  <SuitMark
                    suit={trumpSuit}
                    size={13}
                    color={trumpSuit === 'H' || trumpSuit === 'D' ? '#F0B643' : '#F4EDE0'}
                  />
                  <span>
                    {SUIT_NAMES[trumpSuit][c.lang]}
                    {!hand?.trumpRevealed ? ' · hidden' : ''}
                  </span>
                </>
              ) : (
                <span>{hand?.isSeventhCardTrump ? '7th Card' : t.trumpHidden}</span>
              )}
            </span>

            {c.rules.turnTimerSeconds > 0 && !isOutcomeOpen && (
              <span class={['timer-pill', c.turnSecondsLeft <= 8 ? 'timer-pill--low' : ''].filter(Boolean).join(' ')}>
                <KanthaIcon name="clock" size={13} />
                <span>{c.turnSecondsLeft}s</span>
              </span>
            )}
          </div>

          <div class="hud-tools">
            <button
              type="button"
              class="icon-btn icon-btn--indigo"
              onClick={() => setModal('lastTrick')}
              title={t.lastTrick}
              aria-label={t.lastTrick}
            >
              <KanthaIcon name="cards" size={16} />
            </button>
            <button
              type="button"
              class="icon-btn icon-btn--indigo"
              onClick={() => setModal('log')}
              title={t.log}
              aria-label={t.log}
            >
              <KanthaIcon name="list" size={16} />
            </button>
            <button
              type="button"
              class="icon-btn icon-btn--indigo"
              onClick={() => setModal('emotes')}
              title={t.emotes}
              aria-label={t.emotes}
            >
              <KanthaIcon name="chat" size={16} />
            </button>
            <button
              type="button"
              class="icon-btn icon-btn--indigo"
              onClick={() => setModal('settings')}
              title={t.settings}
              aria-label={t.settings}
            >
              <KanthaIcon name="settings" size={16} />
            </button>
            <button
              type="button"
              class="icon-btn icon-btn--indigo"
              onClick={c.leaveToHome}
              title={t.leave}
              aria-label={t.leave}
            >
              <KanthaIcon name="back" size={16} />
            </button>
          </div>
        </header>

        <main class="table-stage">
          <div class="seat-top-slot">{renderSeatPlaque(seatPos.top, 'row')}</div>

          <div class="table-middle-grid">
            <div class="seat-side-left">{renderSeatPlaque(seatPos.left, 'side')}</div>

            <section class="trick-arena" aria-label="Trick Arena">
              {/* Geometric running-stitch compass lines */}
              <svg class="arena-stitch-svg" viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true">
                <ellipse
                  cx="300"
                  cy="160"
                  rx="276"
                  ry="140"
                  fill="none"
                  stroke="#344B7A"
                  stroke-width="1.3"
                  stroke-dasharray="7 5"
                  vector-effect="non-scaling-stroke"
                />
                <ellipse
                  cx="300"
                  cy="160"
                  rx="252"
                  ry="120"
                  fill="none"
                  stroke="#DF9D1F"
                  stroke-width="1"
                  stroke-dasharray="4 6"
                  vector-effect="non-scaling-stroke"
                  opacity="0.45"
                />
                <line x1="300" y1="20" x2="300" y2="300" stroke="#344B7A" stroke-width="1" stroke-dasharray="4 6" vector-effect="non-scaling-stroke" opacity="0.5" />
                <line x1="40" y1="160" x2="560" y2="160" stroke="#344B7A" stroke-width="1" stroke-dasharray="4 6" vector-effect="non-scaling-stroke" opacity="0.5" />
              </svg>

              {sweepKey > 0 && <div key={sweepKey} class="thread-sweep" aria-hidden="true" />}

              <div class="arena-cards-grid">
                {(['top', 'left', 'right', 'bottom'] as const).map((slot) => {
                  const entry = playedBySlot[slot];
                  return (
                    <div key={slot} class={`trick-slot--${slot}`}>
                      {entry ? (
                        <div class="trick-card-anim">
                          <WoodblockCard card={entry.card} size="md" points={c.pointsOf(entry.card)} />
                        </div>
                      ) : (
                        <div class="trick-empty-node" aria-hidden="true" />
                      )}
                    </div>
                  );
                })}
                <div class="trick-slot--center">
                  {hand && hand.currentTrick.plays.length > 0 && (
                    <span class="trick-pts-badge">
                      +{hand.currentTrick.plays.reduce((acc, p) => acc + c.pointsOf(p.card), 0)} pts
                    </span>
                  )}
                  {hand?.currentTrick.ledSuit && (
                    <span class="trick-led-label">
                      <SuitMark
                        suit={hand.currentTrick.ledSuit}
                        size={12}
                        color={hand.currentTrick.ledSuit === 'H' || hand.currentTrick.ledSuit === 'D' ? '#E87D70' : '#CDD5E3'}
                      />
                    </span>
                  )}
                  {!hand?.currentTrick.ledSuit && (
                    <span class="trick-led-label">
                      {t.trickPts} {(hand?.completedTricks.length ?? 0) + 1}/8
                    </span>
                  )}
                </div>
              </div>
            </section>

            <div class="seat-side-right">{renderSeatPlaque(seatPos.right, 'side')}</div>
          </div>

          <section class="player-dock">
            {/* Contextual Stitched Khadi Bidding / Trump / Double Slip */}
            {hand?.phase === 'BIDDING' && c.isMyTurn && (c.canBidAmounts.length > 0 || c.canPassBid) && (
              <div class="action-slip">
                <span class="action-slip-label">{t.chooseBid}:</span>
                <div class="bid-grid">
                  {c.canBidAmounts.map((amt) => (
                    <button key={amt} type="button" class="bid-btn" onClick={() => c.placeBid(amt)}>
                      {amt}
                    </button>
                  ))}
                  {c.canPassBid && (
                    <button type="button" class="btn btn-sm btn-outline-dark" onClick={c.passBid}>
                      {t.pass}
                    </button>
                  )}
                </div>
              </div>
            )}

            {c.canChooseTrump && (
              <div class="action-slip">
                <span class="action-slip-label">{t.chooseTrump}:</span>
                <div class="bid-grid">
                  {SUITS.map((suit) => (
                    <button key={suit} type="button" class="suit-pick-btn" onClick={() => c.chooseTrump(suit)}>
                      <SuitMark
                        suit={suit}
                        size={16}
                        color={suit === 'H' || suit === 'D' ? '#B83227' : '#16233E'}
                      />
                      <span>{SUIT_NAMES[suit][c.lang]}</span>
                    </button>
                  ))}
                  {c.canSeventhCard && (
                    <button type="button" class="btn btn-sm btn-madder" onClick={c.chooseSeventhCardTrump}>
                      {t.seventhCard}
                    </button>
                  )}
                </div>
              </div>
            )}

            {(c.canDouble || c.canPassDouble || c.canRedouble || c.canPassRedouble || c.canSingleHand) && (
              <div class="action-slip">
                <span class="action-slip-label">{t.doubleQuestion}</span>
                <div class="bid-grid">
                  {c.canSingleHand && (
                    <button type="button" class="btn btn-sm btn-madder" onClick={() => c.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                      {t.singleHand}
                    </button>
                  )}
                  {c.canDouble && (
                    <button type="button" class="btn btn-sm btn-saffron" onClick={() => c.dispatch({ type: 'DOUBLE' })}>
                      {t.double}
                    </button>
                  )}
                  {c.canPassDouble && (
                    <button type="button" class="btn btn-sm btn-outline-dark" onClick={() => c.dispatch({ type: 'PASS_DOUBLE' })}>
                      {t.pass}
                    </button>
                  )}
                  {c.canRedouble && (
                    <button type="button" class="btn btn-sm btn-saffron" onClick={() => c.dispatch({ type: 'REDOUBLE' })}>
                      {t.redouble}
                    </button>
                  )}
                  {c.canPassRedouble && (
                    <button type="button" class="btn btn-sm btn-outline-dark" onClick={() => c.dispatch({ type: 'PASS_REDOUBLE' })}>
                      {t.pass}
                    </button>
                  )}
                </div>
              </div>
            )}

            {!isOutcomeOpen &&
              hand &&
              !c.isMyTurn &&
              !c.canDouble &&
              !c.canPassDouble &&
              !c.canRedouble &&
              !c.canPassRedouble &&
              !c.canSingleHand && (
                <div class="wait-bar">
                  {t.waiting} <strong>{c.seatLabel(hand.turnSeat)}</strong>
                </div>
              )}

            <div class="quick-actions-row">
              {renderSeatPlaque(seatPos.bottom, 'row')}
              {c.canRevealTrump && (
                <button type="button" class="btn btn-sm btn-madder" onClick={c.revealTrump}>
                  <KanthaIcon name="eye" size={15} />
                  <span>{t.revealTrump}</span>
                </button>
              )}
              {c.canDeclarePair && (
                <button type="button" class="btn btn-sm btn-saffron" onClick={c.declarePair}>
                  <KanthaIcon name="pair" size={15} />
                  <span>{t.declarePair}</span>
                </button>
              )}
            </div>

            <div class="hand-tray" aria-label="Your Hand">
              {c.sortedHand.map((card) => {
                const isLegal = c.legalPlayableIds.has(card.id);
                const isPlayPhase = hand?.phase === 'PLAYING' && c.isMyTurn;
                const isSeventh = hand?.myHiddenSeventhCardId === card.id;
                return (
                  <div key={card.id} class="hand-card-wrap">
                    <WoodblockCard
                      card={card}
                      size="lg"
                      points={c.pointsOf(card)}
                      isLegal={isPlayPhase && isLegal}
                      isMuted={isPlayPhase && !isLegal}
                      isSeventhSeal={isSeventh}
                      onClick={isPlayPhase && isLegal ? () => c.playCard(card.id) : undefined}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      </div>

      {/* Hand Over / Match Over Outcome Slip */}
      {isOutcomeOpen && hand?.outcome && (
        <div class="modal-backdrop">
          <div class="modal-slip" role="dialog" aria-modal="true" aria-labelledby="outcome-title">
            <div class="modal-header">
              <h2 id="outcome-title" class="modal-title">
                {hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver}
              </h2>
            </div>

            {hand.outcome.type === 'REDEAL' ? (
              <>
                <span class="outcome-verdict outcome-verdict--lost">{t.redeal}</span>
                <p class="modal-body-text">Reason: {hand.outcome.reason.replace(/_/g, ' ')}</p>
              </>
            ) : (
              <>
                <span
                  class={`outcome-verdict ${hand.outcome.madeContract ? 'outcome-verdict--won' : 'outcome-verdict--lost'}`}
                >
                  {hand.outcome.madeContract ? t.contractMade : t.contractFailed}
                  {hand.outcome.isSingleHand ? ' · Single Hand' : ''}
                </span>
                <div class="outcome-stats">
                  <div class="outcome-stat">
                    <strong>
                      {hand.outcome.bidderPoints}/{hand.outcome.effectiveTarget}
                    </strong>
                    <span>{t.bidderPts}</span>
                  </div>
                  <div class="outcome-stat">
                    <strong>{hand.outcome.defenderPoints}</strong>
                    <span>{t.defenderPts}</span>
                  </div>
                  <div class="outcome-stat">
                    <strong>
                      {hand.outcome.gamePointsDelta > 0 ? `+${hand.outcome.gamePointsDelta}` : hand.outcome.gamePointsDelta}
                    </strong>
                    <span>{t.delta}</span>
                  </div>
                </div>
                {hand.phase === 'MATCH_OVER' && c.view?.winnerTeam !== null && c.view?.winnerTeam !== undefined && (
                  <p class="modal-body-text">
                    {t.winner}: <strong>{c.view.winnerTeam === 0 ? t.teamA : t.teamB}</strong> ({teamScores[0]} – {teamScores[1]})
                  </p>
                )}
              </>
            )}

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {hand.phase === 'MATCH_OVER' ? (
                <button type="button" class="btn btn-saffron" style={{ flex: 1 }} onClick={c.rematch}>
                  {t.rematch}
                </button>
              ) : (
                <button type="button" class="btn btn-saffron" style={{ flex: 1 }} onClick={c.nextHand}>
                  {t.nextHand}
                </button>
              )}
              <button type="button" class="btn btn-outline-dark" onClick={c.leaveToHome}>
                {t.leave}
              </button>
            </div>
          </div>
        </div>
      )}

      {modal === 'help' && renderHelpModal()}
      {modal === 'settings' && renderSettingsModal()}

      {modal === 'lastTrick' && (
        <div class="modal-backdrop" onClick={() => setModal(null)}>
          <div class="modal-slip" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">{t.lastTrick}</h2>
              <button type="button" class="icon-btn icon-btn--khadi" onClick={() => setModal(null)} aria-label={t.close}>
                <KanthaIcon name="close" size={16} />
              </button>
            </div>
            {hand?.lastCompletedTrick ? (
              <>
                <div class="last-trick-row">
                  {hand.lastCompletedTrick.plays.map((p) => (
                    <div key={p.seat} class="last-trick-cell">
                      <WoodblockCard card={p.card} size="sm" points={c.pointsOf(p.card)} />
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        {c.seatLabel(p.seat)}
                        {hand.lastCompletedTrick?.winner === p.seat && (
                          <span class="seat-tag seat-tag--won">W</span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
                <p class="modal-body-text">
                  Winner: <strong>{c.seatLabel(hand.lastCompletedTrick.winner ?? 0)}</strong> (+{hand.lastCompletedTrick.points} pts)
                </p>
              </>
            ) : (
              <p class="modal-body-text">{t.noTrickYet}</p>
            )}
          </div>
        </div>
      )}

      {modal === 'log' && (
        <div class="modal-backdrop" onClick={() => setModal(null)}>
          <div class="modal-slip" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">{t.log}</h2>
              <button type="button" class="icon-btn icon-btn--khadi" onClick={() => setModal(null)} aria-label={t.close}>
                <KanthaIcon name="close" size={16} />
              </button>
            </div>
            {c.eventLog.length === 0 ? (
              <p class="modal-body-text">{t.noLogYet}</p>
            ) : (
              <div class="log-list">
                {c.eventLog.map((line, i) => (
                  <div key={`${i}-${line}`} class="log-item">
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {modal === 'emotes' && (
        <div class="modal-backdrop" onClick={() => setModal(null)}>
          <div class="modal-slip" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">{t.emotes}</h2>
              <button type="button" class="icon-btn icon-btn--khadi" onClick={() => setModal(null)} aria-label={t.close}>
                <KanthaIcon name="close" size={16} />
              </button>
            </div>
            <div class="emote-grid">
              {(c.lang === 'bn' ? EMOTES_BN : EMOTES_EN).map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  class="btn btn-sm btn-outline-dark"
                  onClick={() => {
                    c.sendEmote(phrase);
                    setModal(null);
                  }}
                >
                  {phrase}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  function renderHelpModal() {
    return (
      <div class="modal-backdrop" onClick={() => setModal(null)}>
        <div class="modal-slip" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
          <div class="modal-header">
            <h2 class="modal-title">{t.howToPlay}</h2>
            <button type="button" class="icon-btn icon-btn--khadi" onClick={() => setModal(null)} aria-label={t.close}>
              <KanthaIcon name="close" size={16} />
            </button>
          </div>
          <p class="modal-body-text">
            Four players form two partnerships sitting opposite. Rank order from strongest to weakest: J, 9, A, 10, K, Q, 8, 7.
          </p>
          <ul class="help-list">
            <li>Card values: Jack = 3, Nine = 2, Ace = 1, Ten = 1, all others = 0. Last trick adds +1 bonus (29 total).</li>
            <li>After 4 cards are dealt, players bid for the contract (default 16–28). The highest bidder sets a secret trump suit (or locks their 7th card).</li>
            <li>Follow the led suit if able. When void, you may ask to reveal trump and cut the trick.</li>
            <li>Holding both King and Queen of the revealed trump suit lets you declare a Pair to shift the contract target by 4.</li>
            <li>Meet your target to gain game points (+1, ×2 doubled, ×4 redoubled); miss it and lose the stake. First team to ±{c.rules.matchTargetScore} finishes the match.</li>
          </ul>
        </div>
      </div>
    );
  }

  function renderSettingsModal() {
    return (
      <div class="modal-backdrop" onClick={() => setModal(null)}>
        <div class="modal-slip" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
          <div class="modal-header">
            <h2 class="modal-title">{t.settings}</h2>
            <button type="button" class="icon-btn icon-btn--khadi" onClick={() => setModal(null)} aria-label={t.close}>
              <KanthaIcon name="close" size={16} />
            </button>
          </div>
          <div class="rules-grid">
            <div class="rule-row">
              <div class="rule-label">
                <strong>{t.language}</strong>
                <span>English / বাংলা</span>
              </div>
              <div class="seg-group">
                <button
                  type="button"
                  class={['seg-btn', c.lang === 'en' ? 'seg-btn--active' : ''].filter(Boolean).join(' ')}
                  onClick={() => c.lang !== 'en' && c.toggleLang()}
                >
                  EN
                </button>
                <button
                  type="button"
                  class={['seg-btn', c.lang === 'bn' ? 'seg-btn--active' : ''].filter(Boolean).join(' ')}
                  onClick={() => c.lang !== 'bn' && c.toggleLang()}
                >
                  বাংলা
                </button>
              </div>
            </div>
            <RuleToggle label={t.sound} sub="Audio cues for cards and bids" checked={c.soundOn} onToggle={c.toggleSound} />
            <RuleToggle label={t.vibrate} sub="Tactile vibration feedback" checked={c.vibrateOn} onToggle={c.toggleVibrate} />
            <RuleToggle
              label={t.fourColor}
              sub="Ochre diamonds and leaf clubs"
              checked={c.fourColor}
              onToggle={c.toggleFourColor}
            />
          </div>
        </div>
      </div>
    );
  }
}

function RuleToggle({
  label,
  sub,
  checked,
  onToggle
}: {
  label: string;
  sub: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div class="rule-row">
      <div class="rule-label">
        <strong>{label}</strong>
        <span>{sub}</span>
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} class="toggle-switch" onClick={onToggle} />
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
