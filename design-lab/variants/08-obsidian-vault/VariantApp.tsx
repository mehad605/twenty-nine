import { render } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useGameController, type LabLang } from '@lab/shared/useGameController';
import type { Card, GameRules, Seat, Suit, Team } from '@twenty9/engine';

const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];
const CARD_POINTS: Record<Card['rank'], number> = {
  J: 3,
  '9': 2,
  A: 1,
  '10': 1,
  K: 0,
  Q: 0,
  '8': 0,
  '7': 0
};

const AVATAR_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const;

const EMOTES = [
  'Nice play!',
  'Good luck',
  'Watch trump',
  'Well bid',
  'Sorry!',
  'Thanks!'
] as const;

function getCopy(lang: LabLang) {
  if (lang === 'bn') {
    return {
      title: 'টুয়েন্টি-নাইন',
      tagline: 'সুইস ক্রোনোগ্রাফের নির্ভুলতায় চার জনের ক্লাসিক ট্রিক-টেকিং খেলা।',
      salonControls: 'সালন নিয়ন্ত্রণ',
      nickname: 'নাম',
      nicknamePlaceholder: 'আপনার নাম লিখুন',
      playBots: 'বটদের সাথে খেলুন',
      hostOnline: 'অনলাইন রুম খুলুন',
      hostLan: 'লোকাল ওয়াই-ফাই রুম',
      joinRoom: 'যোগ দিন',
      joinPlaceholder: 'রুম কোড',
      friends: 'বন্ধুরা',
      howToPlay: 'খেলার নিয়ম',
      settings: 'সেটিংস',
      sound: 'শব্দ',
      vibrate: 'ভাইব্রেশন',
      fourColor: '৪-রঙ ডেক',
      lobby: 'লবি',
      leave: 'বের হন',
      copy: 'কপি',
      copied: 'কপি হয়েছে',
      lock: 'লক',
      unlock: 'আনলক',
      seatHint: 'যে কোনো সিটে ক্লিক করে বসুন',
      rulesTitle: 'টেবিলের নিয়মাবলি',
      startMatch: 'খেলা শুরু করুন',
      teamA: 'টিম A',
      teamB: 'টিম B',
      hand: 'হাত',
      bid: 'বিড',
      target: 'টার্গেট',
      trump: 'ট্রাম্প',
      hidden: 'লুকানো',
      seventhCard: '৭ম কার্ড ট্রাম্প',
      yourTurn: 'আপনার চাল',
      waiting: 'অপেক্ষা করুন',
      pass: 'পাস',
      chooseTrump: 'ট্রাম্প বেছে নিন',
      double: 'ডাবল ×২',
      redouble: 'রিডাবল ×৪',
      singleHand: 'সিঙ্গেল হ্যান্ড',
      revealTrump: 'ট্রাম্প দেখান',
      declarePair: 'পেয়ার (K+Q)',
      lastTrick: 'শেষ ট্রিক',
      log: 'লগ',
      emotes: 'বার্তা',
      handOver: 'হাত শেষ',
      matchOver: 'ম্যাচ শেষ',
      redeal: 'পুনরায় ডিল',
      made: 'কনট্রাক্ট সফল',
      failed: 'কনট্রাক্ট ব্যর্থ',
      nextHand: 'পরবর্তী হাত',
      rematch: 'আবার খেলুন',
      home: 'হোম',
      close: 'বন্ধ করুন',
      dealHand: 'কার্ড ডিল করুন'
    };
  }
  return {
    title: 'Twenty-Nine',
    tagline: 'Four-player South Asian trick-taking, framed as a precision mechanical chronograph.',
    salonControls: 'Salon Controls',
    nickname: 'Player Name',
    nicknamePlaceholder: 'Enter nickname',
    playBots: 'Play vs Bots',
    hostOnline: 'Host Online Room',
    hostLan: 'Host Local Wi-Fi',
    joinRoom: 'Join',
    joinPlaceholder: 'ROOM CODE',
    friends: 'Friends',
    howToPlay: 'How to Play',
    settings: 'Settings',
    sound: 'Sound',
    vibrate: 'Haptics',
    fourColor: '4-Color Deck',
    lobby: 'Salon Lobby',
    leave: 'Leave',
    copy: 'Copy',
    copied: 'Copied',
    lock: 'Locked',
    unlock: 'Open',
    seatHint: 'Click any engraved plate to take that seat',
    rulesTitle: 'Calibre Rules',
    startMatch: 'Start Match',
    teamA: 'Team A',
    teamB: 'Team B',
    hand: 'Hand',
    bid: 'Bid',
    target: 'Target',
    trump: 'Trump',
    hidden: 'Hidden',
    seventhCard: '7th Card',
    yourTurn: 'Your Turn',
    waiting: 'Waiting',
    pass: 'Pass',
    chooseTrump: 'Select Hidden Trump Suit',
    double: 'Double ×2',
    redouble: 'Redouble ×4',
    singleHand: 'Single Hand',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare Pair (K+Q)',
    lastTrick: 'Last Trick',
    log: 'Log',
    emotes: 'Emotes',
    handOver: 'Hand Complete',
    matchOver: 'Match Complete',
    redeal: 'Redeal',
    made: 'Contract Made',
    failed: 'Contract Failed',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    home: 'Home',
    close: 'Close',
    dealHand: 'Deal Hand'
  };
}

function suitColor(suit: Suit, fourColor: boolean): string {
  if (suit === 'H') return 'var(--suit-heart)';
  if (suit === 'D') return fourColor ? 'var(--suit-diamond-4c)' : 'var(--suit-diamond)';
  if (suit === 'C') return fourColor ? 'var(--suit-club-4c)' : 'var(--suit-club)';
  return 'var(--suit-spade)';
}

function suitName(suit: Suit): string {
  switch (suit) {
    case 'S': return 'Spades';
    case 'H': return 'Hearts';
    case 'D': return 'Diamonds';
    case 'C': return 'Clubs';
  }
}

/* Engraved geometric SVG suit marks */
function SuitMark({
  suit,
  size = 16,
  color
}: {
  suit: Suit;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      class="hb-suit-svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color ?? 'currentColor'}
      aria-hidden="true"
    >
      {suit === 'S' && (
        <path d="M12 2.2C9.5 6.3 4.2 9.4 4.2 13.7c0 2.5 1.9 4.3 4.3 4.3 1.2 0 2.2-.5 2.8-1.2-.2 1.8-.9 3.4-2.1 4.4h5.6c-1.2-1-1.9-2.6-2.1-4.4.6.7 1.6 1.2 2.8 1.2 2.4 0 4.3-1.8 4.3-4.3 0-4.3-5.3-7.4-7.8-11.5z" />
      )}
      {suit === 'H' && (
        <path d="M12 20.6l-1.2-1.1C5.9 15.1 2.8 12.2 2.8 8.6 2.8 5.7 5 3.6 7.8 3.6c1.6 0 3.2.8 4.2 2.1 1-1.3 2.6-2.1 4.2-2.1 2.8 0 5 2.1 5 5 0 3.6-3.1 6.5-8 10.9L12 20.6z" />
      )}
      {suit === 'D' && (
        <path d="M12 2.3L20.2 12 12 21.7 3.8 12 12 2.3z" />
      )}
      {suit === 'C' && (
        <path d="M12 3a3.7 3.7 0 0 0-3.3 5.3 3.7 3.7 0 1 0 .6 7.2c.6-.1 1.1-.4 1.6-.7-.1 2.3-.8 4.1-2 5.4h6.2c-1.2-1.3-1.9-3.1-2-5.4.5.3 1 .6 1.6.7a3.7 3.7 0 1 0 .6-7.2A3.7 3.7 0 0 0 12 3z" />
      )}
    </svg>
  );
}

/* Watchmaker stroke SVG icons (consistent 1.6 stroke weight, no emojis) */
function Icon({
  name,
  size = 16
}: {
  name:
    | 'arrow-right'
    | 'back'
    | 'copy'
    | 'check'
    | 'lock'
    | 'unlock'
    | 'users'
    | 'book'
    | 'sliders'
    | 'volume'
    | 'volume-off'
    | 'wifi'
    | 'globe'
    | 'cpu'
    | 'log'
    | 'clock'
    | 'message'
    | 'close'
    | 'eye'
    | 'cards'
    | 'award'
    | 'vibrate';
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {name === 'arrow-right' && (
        <>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </>
      )}
      {name === 'back' && (
        <>
          <path d="M19 12H5" />
          <path d="m11 6-6 6 6 6" />
        </>
      )}
      {name === 'copy' && (
        <>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </>
      )}
      {name === 'check' && <path d="M20 6 9 17l-5-5" />}
      {name === 'lock' && (
        <>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </>
      )}
      {name === 'unlock' && (
        <>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 7.5-1.9" />
        </>
      )}
      {name === 'users' && (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="3.5" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.85" />
          <path d="M16 3.2a3.5 3.5 0 0 1 0 6.8" />
        </>
      )}
      {name === 'book' && (
        <>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </>
      )}
      {name === 'sliders' && (
        <>
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="18" x2="20" y2="18" />
          <circle cx="9" cy="6" r="2" fill="var(--bg-recess)" />
          <circle cx="15" cy="12" r="2" fill="var(--bg-recess)" />
          <circle cx="10" cy="18" r="2" fill="var(--bg-recess)" />
        </>
      )}
      {name === 'volume' && (
        <>
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 5a9.5 9.5 0 0 1 0 14" />
        </>
      )}
      {name === 'volume-off' && (
        <>
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </>
      )}
      {name === 'wifi' && (
        <>
          <path d="M5 12.6a10 10 0 0 1 14 0" />
          <path d="M8.5 16a5 5 0 0 1 7 0" />
          <path d="M2 9a14.5 14.5 0 0 1 20 0" />
          <circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none" />
        </>
      )}
      {name === 'globe' && (
        <>
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19" />
          <path d="M12 2.5a14 14 0 0 1 0 19" />
          <path d="M12 2.5a14 14 0 0 0 0 19" />
        </>
      )}
      {name === 'cpu' && (
        <>
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <rect x="9.5" y="9.5" width="5" height="5" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </>
      )}
      {name === 'log' && (
        <>
          <path d="M8 6h13M8 12h13M8 18h13" />
          <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
        </>
      )}
      {name === 'clock' && (
        <>
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 7v5l3.5 2" />
        </>
      )}
      {name === 'message' && (
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      )}
      {name === 'close' && (
        <>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </>
      )}
      {name === 'eye' && (
        <>
          <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
      {name === 'cards' && (
        <>
          <rect x="7" y="4" width="12" height="16" rx="2" />
          <path d="M5 7v11a2 2 0 0 0 2 2h9" />
        </>
      )}
      {name === 'award' && (
        <>
          <circle cx="12" cy="9" r="5.5" />
          <path d="M8.5 14 7 21l5-2.6L17 21l-1.5-7" />
        </>
      )}
      {name === 'vibrate' && (
        <>
          <rect x="8" y="4" width="8" height="16" rx="1.5" />
          <path d="M4.5 8v8M19.5 8v8M2 10.5v3M22 10.5v3" />
        </>
      )}
    </svg>
  );
}

/* Engraved geometric horology emblems used as avatars */
function HorologyAvatar({ avatarKey, size = 26 }: { avatarKey: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      {avatarKey === 'p1' && (
        <>
          <circle cx="16" cy="16" r="11" stroke="#D4A853" stroke-width="1.6" />
          <polygon points="16,7 22,16 16,25 10,16" stroke="#EFE9DA" stroke-width="1.4" />
          <circle cx="16" cy="16" r="2.2" fill="#C94A4A" />
        </>
      )}
      {avatarKey === 'p2' && (
        <>
          <circle cx="16" cy="16" r="10.5" stroke="#D4A853" stroke-width="1.5" stroke-dasharray="3 2.2" />
          <path d="M16 8v8l5 3" stroke="#EFE9DA" stroke-width="1.8" stroke-linecap="round" />
          <circle cx="16" cy="16" r="2" fill="#D4A853" />
        </>
      )}
      {avatarKey === 'p3' && (
        <>
          <rect x="7" y="7" width="18" height="18" rx="4" stroke="#E06A6A" stroke-width="1.6" />
          <circle cx="16" cy="16" r="5" stroke="#EFE9DA" stroke-width="1.5" />
          <circle cx="16" cy="16" r="1.8" fill="#E06A6A" />
        </>
      )}
      {avatarKey === 'p4' && (
        <>
          <polygon points="16,5 26,11 26,21 16,27 6,21 6,11" stroke="#D4A853" stroke-width="1.5" />
          <path d="M16 10l3.5 6-3.5 6-3.5-6z" fill="#EFE9DA" />
        </>
      )}
      {avatarKey === 'p5' && (
        <>
          <circle cx="16" cy="16" r="11" stroke="#E06A6A" stroke-width="1.4" />
          <path d="M10 16h12M16 10v12" stroke="#D4A853" stroke-width="1.6" stroke-linecap="round" />
          <circle cx="16" cy="16" r="3" fill="#141618" stroke="#EFE9DA" stroke-width="1.4" />
        </>
      )}
      {avatarKey === 'p6' && (
        <>
          <circle cx="16" cy="16" r="10.5" stroke="#EFE9DA" stroke-width="1.4" />
          <path d="M16 5.5A10.5 10.5 0 0 1 26.5 16H16V5.5z" fill="#D4A853" fill-opacity="0.32" />
          <circle cx="16" cy="16" r="2.2" fill="#D4A853" />
        </>
      )}
      {!AVATAR_KEYS.includes(avatarKey as (typeof AVATAR_KEYS)[number]) && (
        <>
          <circle cx="16" cy="16" r="10.5" stroke="#D4A853" stroke-width="1.5" />
          <circle cx="16" cy="16" r="3" fill="#EFE9DA" />
        </>
      )}
    </svg>
  );
}

/* Home Centerpiece SVG Watch Dial */
function ChronographHeroDial() {
  const ticks = useMemo(() => {
    const arr: { angle: number; major: boolean }[] = [];
    for (let i = 0; i < 60; i++) {
      arr.push({ angle: i * 6, major: i % 5 === 0 });
    }
    return arr;
  }, []);

  const romanPositions = [
    { label: '12', x: 200, y: 66 },
    { label: '3', x: 334, y: 206 },
    { label: '6', x: 200, y: 344 },
    { label: '9', x: 66, y: 206 }
  ];

  return (
    <svg
      class="hb-home-dial"
      viewBox="0 0 400 400"
      role="img"
      aria-label="Precision brass chronograph dial"
    >
      <defs>
        <radialGradient id="hb-dial-face" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stop-color="#262A31" />
          <stop offset="68%" stop-color="#191C21" />
          <stop offset="100%" stop-color="#101215" />
        </radialGradient>
      </defs>

      {/* Outer machined bezel */}
      <circle cx="200" cy="200" r="192" fill="#1C1F24" stroke="#D4A853" stroke-width="2" />
      <circle cx="200" cy="200" r="181" fill="url(#hb-dial-face)" stroke="rgba(212,168,83,0.38)" stroke-width="1" />

      {/* Subtle counter-rotating escapement rings */}
      <g class="hb-dial-gear" opacity="0.34">
        <circle cx="200" cy="200" r="118" fill="none" stroke="#D4A853" stroke-width="1" stroke-dasharray="6 8" />
        <circle cx="200" cy="200" r="88" fill="none" stroke="#EFE9DA" stroke-width="0.8" stroke-dasharray="2 10" />
      </g>
      <g class="hb-dial-gear-rev" opacity="0.28">
        <circle cx="200" cy="200" r="144" fill="none" stroke="#D4A853" stroke-width="0.8" stroke-dasharray="14 22" />
      </g>

      {/* Engraved minute/hour chapter ticks */}
      {ticks.map((t) => {
        const rad = ((t.angle - 90) * Math.PI) / 180;
        const r1 = t.major ? 156 : 165;
        const r2 = 175;
        return (
          <line
            key={t.angle}
            x1={200 + Math.cos(rad) * r1}
            y1={200 + Math.sin(rad) * r1}
            x2={200 + Math.cos(rad) * r2}
            y2={200 + Math.sin(rad) * r2}
            stroke={t.major ? '#D4A853' : 'rgba(239,233,218,0.4)'}
            stroke-width={t.major ? 2.4 : 1}
            stroke-linecap="round"
          />
        );
      })}

      {/* Cardinal brass numerals */}
      {romanPositions.map((p) => (
        <text
          key={p.label}
          x={p.x}
          y={p.y}
          text-anchor="middle"
          font-family="DM Mono, monospace"
          font-size="16"
          font-weight="500"
          fill="#EFE9DA"
        >
          {p.label}
        </text>
      ))}

      {/* Suit cardinal sub-markers */}
      <g transform="translate(200 104)" fill="#D4A853" opacity="0.85">
        <polygon points="0,-7 6,0 0,7 -6,0" />
      </g>
      <g transform="translate(200 296)" fill="#C94A4A" opacity="0.85">
        <polygon points="0,-7 6,0 0,7 -6,0" />
      </g>

      {/* Central numeral 29 */}
      <text
        x="200"
        y="217"
        text-anchor="middle"
        font-family="Sora, sans-serif"
        font-size="52"
        font-weight="700"
        letter-spacing="-2"
        fill="#EFE9DA"
      >
        29
      </text>

      {/* Static hour/minute baton hands framing 29 */}
      <line x1="200" y1="200" x2="146" y2="148" stroke="rgba(239,233,218,0.72)" stroke-width="4" stroke-linecap="round" />
      <line x1="200" y1="200" x2="278" y2="152" stroke="rgba(212,168,83,0.9)" stroke-width="2.6" stroke-linecap="round" />

      {/* Live sweeping oxblood ruby seconds hand */}
      <g class="hb-dial-seconds">
        <line x1="200" y1="232" x2="200" y2="42" stroke="#C94A4A" stroke-width="1.8" stroke-linecap="round" />
        <circle cx="200" cy="232" r="3.5" fill="#C94A4A" />
      </g>

      {/* Center brass pinion */}
      <circle cx="200" cy="200" r="8" fill="#141618" stroke="#D4A853" stroke-width="2.4" />
      <circle cx="200" cy="200" r="3" fill="#C94A4A" />
    </svg>
  );
}

/* Playing Card Component */
function PlayingCard({
  card,
  variant = 'hand',
  fourColor,
  isLegal = false,
  isDimmed = false,
  isHiddenSeventh = false,
  onClick
}: {
  card: Card;
  variant?: 'hand' | 'trick' | 'mini';
  fourColor: boolean;
  isLegal?: boolean;
  isDimmed?: boolean;
  isHiddenSeventh?: boolean;
  onClick?: () => void;
}) {
  const color = suitColor(card.suit, fourColor);
  const pts = CARD_POINTS[card.rank];
  const centerSize = variant === 'hand' ? 28 : variant === 'trick' ? 20 : 16;
  const cornerSize = variant === 'hand' ? 12 : variant === 'trick' ? 10 : 9;

  const classes = [
    'hb-card',
    variant === 'hand' ? 'hb-card-hand' : variant === 'trick' ? 'hb-card-trick' : 'hb-card-mini',
    isLegal ? 'is-legal' : '',
    isDimmed ? 'is-dimmed' : '',
    isHiddenSeventh ? 'is-hidden-seventh' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {isHiddenSeventh && (
        <span class="hb-card-lock-tag" title="Hidden 7th-card trump">
          <Icon name="lock" size={9} />
        </span>
      )}
      <div class="hb-card-corner" style={{ color }}>
        <span class="hb-card-rank">{card.rank}</span>
        <SuitMark suit={card.suit} size={cornerSize} color={color} />
      </div>
      <div class="hb-card-center" style={{ color, opacity: 0.92 }}>
        <SuitMark suit={card.suit} size={centerSize} color={color} />
      </div>
      <div class="hb-card-bottom">
        <span />
        {pts > 0 && variant !== 'mini' && <span class="hb-card-pt">+{pts}</span>}
      </div>
    </>
  );

  if (variant === 'hand' && onClick) {
    return (
      <button
        type="button"
        class={classes}
        onClick={onClick}
        disabled={!isLegal}
        aria-label={`${card.rank} of ${suitName(card.suit)}${pts > 0 ? `, ${pts} points` : ''}${isLegal ? ', playable' : ''}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      class={classes}
      aria-label={`${card.rank} of ${suitName(card.suit)}`}
    >
      {content}
    </div>
  );
}

/* Circular Chronograph Arena Bezel Ring */
function ArenaBezel({
  turnSecondsLeft,
  totalSeconds,
  isMyTurn
}: {
  turnSecondsLeft: number;
  totalSeconds: number;
  isMyTurn: boolean;
}) {
  const radius = 162;
  const circumference = 2 * Math.PI * radius;
  const denom = totalSeconds > 0 ? totalSeconds : 30;
  const ratio = Math.max(0, Math.min(1, turnSecondsLeft / denom));
  const dashOffset = circumference * (1 - ratio);
  const urgent = totalSeconds > 0 && turnSecondsLeft <= 7;

  const bezelTicks = useMemo(() => {
    const out: { angle: number; major: boolean }[] = [];
    for (let i = 0; i < 60; i++) out.push({ angle: i * 6, major: i % 5 === 0 });
    return out;
  }, []);

  return (
    <svg class="hb-bezel-svg" viewBox="0 0 360 360" aria-hidden="true">
      <defs>
        <radialGradient id="hb-well-bg" cx="50%" cy="46%" r="55%">
          <stop offset="0%" stop-color="#22262D" />
          <stop offset="76%" stop-color="#171A1F" />
          <stop offset="100%" stop-color="#101215" />
        </radialGradient>
      </defs>

      {/* Outer machined case */}
      <circle cx="180" cy="180" r="175" fill="url(#hb-well-bg)" stroke="rgba(212,168,83,0.3)" stroke-width="1.5" />
      <circle cx="180" cy="180" r="150" fill="none" stroke="rgba(239,233,218,0.09)" stroke-width="1" />

      {/* Degree ticks */}
      {bezelTicks.map((t) => {
        const rad = ((t.angle - 90) * Math.PI) / 180;
        const r1 = t.major ? 142 : 146;
        const r2 = 150;
        return (
          <line
            key={t.angle}
            x1={180 + Math.cos(rad) * r1}
            y1={180 + Math.sin(rad) * r1}
            x2={180 + Math.cos(rad) * r2}
            y2={180 + Math.sin(rad) * r2}
            stroke={t.major ? 'rgba(212,168,83,0.62)' : 'rgba(239,233,218,0.2)'}
            stroke-width={t.major ? 1.6 : 0.9}
          />
        );
      })}

      {/* Crosshair hairlines dividing trick compass */}
      <line x1="180" y1="36" x2="180" y2="324" stroke="rgba(239,233,218,0.05)" stroke-width="1" />
      <line x1="36" y1="180" x2="324" y2="180" stroke="rgba(239,233,218,0.05)" stroke-width="1" />

      {/* Countdown track */}
      <circle
        cx="180"
        cy="180"
        r={radius}
        fill="none"
        stroke="rgba(239,233,218,0.09)"
        stroke-width="3.5"
      />

      {/* Active sweeping progress arc */}
      {totalSeconds > 0 && (
        <circle
          class="hb-timer-arc"
          cx="180"
          cy="180"
          r={radius}
          fill="none"
          stroke={urgent ? '#C94A4A' : isMyTurn ? '#E8C474' : '#9C7630'}
          stroke-width="3.5"
          stroke-linecap="round"
          stroke-dasharray={circumference}
          stroke-dashoffset={dashOffset}
          transform="rotate(-90 180 180)"
        />
      )}
    </svg>
  );
}

function RuleSwitch({
  label,
  sub,
  checked,
  onChange
}: {
  label: string;
  sub?: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div class="hb-rule-row">
      <div>
        <span class="hb-rule-label">{label}</span>
        {sub && <span class="hb-rule-sub">{sub}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        class={`hb-switch ${checked ? 'is-on' : ''}`}
        onClick={onChange}
      >
        <span class="hb-switch-thumb" />
      </button>
    </div>
  );
}

function VariantApp() {
  const game = useGameController('Horologist');
  const t = getCopy(game.lang);

  const [joinCode, setJoinCode] = useState('');
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [homeModal, setHomeModal] = useState<'none' | 'friends' | 'howto' | 'settings'>('none');
  const [tableModal, setTableModal] = useState<'none' | 'lastTrick' | 'log' | 'settings'>('none');
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setHomeModal('none');
        setTableModal('none');
        setAvatarOpen(false);
        setEmotesOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleCopyCode = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(game.roomCode).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleJoin = (e: Event) => {
    e.preventDefault();
    game.joinLobby(joinCode);
  };

  const seatPos = (seat: Seat): 'north' | 'west' | 'east' | 'south' => {
    if (seat === game.mySeat) return 'south';
    if (seat === game.partnerSeat) return 'north';
    if (seat === game.leftSeat) return 'west';
    return 'east';
  };

  const renderSettingsBody = () => (
    <div class="hb-rule-list">
      <RuleSwitch
        label={game.lang === 'bn' ? 'বাংলা ইন্টারফেস' : 'Bengali Language (EN / BN)'}
        checked={game.lang === 'bn'}
        onChange={game.toggleLang}
      />
      <RuleSwitch label={t.sound} checked={game.soundOn} onChange={game.toggleSound} />
      <RuleSwitch label={t.vibrate} checked={game.vibrateOn} onChange={game.toggleVibrate} />
      <RuleSwitch
        label={t.fourColor}
        sub="Blued-steel diamonds & emerald clubs"
        checked={game.fourColor}
        onChange={game.toggleFourColor}
      />
    </div>
  );

  /* =========================================
     HOME SCREEN
     ========================================= */
  if (game.screen === 'home') {
    return (
      <main class="hb-root">
        <section class="hb-home">
          <div class="hb-home-stage">
            <div class="hb-dial-wrap">
              <ChronographHeroDial />
            </div>
            <div class="hb-home-copy">
              <h1 class="hb-home-title">{t.title}</h1>
              <p class="hb-home-desc">{t.tagline}</p>
              <div class="hb-home-utilities">
                <button
                  type="button"
                  class="hb-btn hb-btn-ghost hb-btn-sm"
                  onClick={() => setHomeModal('friends')}
                >
                  <Icon name="users" size={14} />
                  {t.friends}
                </button>
                <button
                  type="button"
                  class="hb-btn hb-btn-ghost hb-btn-sm"
                  onClick={() => setHomeModal('howto')}
                >
                  <Icon name="book" size={14} />
                  {t.howToPlay}
                </button>
                <button
                  type="button"
                  class="hb-btn hb-btn-ghost hb-btn-sm"
                  onClick={() => setHomeModal('settings')}
                >
                  <Icon name="sliders" size={14} />
                  {t.settings}
                </button>
              </div>
            </div>
          </div>

          <aside class="hb-command-panel" aria-label={t.salonControls}>
            <div class="hb-panel-header">
              <h2 class="hb-panel-title">{t.salonControls}</h2>
              <div class="hb-lang-toggle" role="group" aria-label="Language">
                <button
                  type="button"
                  class={`hb-lang-btn ${game.lang === 'en' ? 'is-active' : ''}`}
                  onClick={() => game.lang !== 'en' && game.toggleLang()}
                >
                  EN
                </button>
                <button
                  type="button"
                  class={`hb-lang-btn ${game.lang === 'bn' ? 'is-active' : ''}`}
                  onClick={() => game.lang !== 'bn' && game.toggleLang()}
                >
                  BN
                </button>
              </div>
            </div>

            <div class="hb-identity-box">
              <button
                type="button"
                class="hb-avatar-trigger"
                onClick={() => setAvatarOpen((v) => !v)}
                aria-label="Choose emblem avatar"
                aria-expanded={avatarOpen}
              >
                <HorologyAvatar avatarKey={game.avatarKey} size={30} />
              </button>
              <div class="hb-identity-fields">
                <label class="hb-field-label" for="hb-nickname-input">
                  {t.nickname}
                </label>
                <input
                  id="hb-nickname-input"
                  class="hb-input"
                  type="text"
                  maxLength={18}
                  value={game.nickname}
                  placeholder={t.nicknamePlaceholder}
                  onInput={(e) => game.setNickname((e.currentTarget as HTMLInputElement).value)}
                />
              </div>
            </div>

            {avatarOpen && (
              <div class="hb-avatar-grid" role="group" aria-label="Avatar emblems">
                {AVATAR_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    class={`hb-avatar-choice ${game.avatarKey === key ? 'is-selected' : ''}`}
                    onClick={() => {
                      game.setAvatarKey(key);
                      setAvatarOpen(false);
                    }}
                    aria-label={`Select emblem ${key.toUpperCase()}`}
                  >
                    <HorologyAvatar avatarKey={key} size={28} />
                  </button>
                ))}
              </div>
            )}

            <div class="hb-actions-stack">
              <button
                type="button"
                class="hb-btn hb-btn-primary hb-btn-hero"
                onClick={game.startBotsMatch}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Icon name="cpu" size={17} />
                  {t.playBots}
                </span>
                <Icon name="arrow-right" size={16} />
              </button>

              <button
                type="button"
                class="hb-btn hb-btn-hero"
                onClick={() => game.createLobby('online')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Icon name="globe" size={17} />
                  {t.hostOnline}
                </span>
                <Icon name="arrow-right" size={15} />
              </button>

              <button
                type="button"
                class="hb-btn hb-btn-hero"
                onClick={() => game.createLobby('lan')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Icon name="wifi" size={17} />
                  {t.hostLan}
                </span>
                <Icon name="arrow-right" size={15} />
              </button>
            </div>

            <div class="hb-divider" />

            <form class="hb-join-row" onSubmit={handleJoin}>
              <input
                class="hb-input mono"
                type="text"
                value={joinCode}
                placeholder={t.joinPlaceholder}
                aria-label={t.joinPlaceholder}
                onInput={(e) => setJoinCode((e.currentTarget as HTMLInputElement).value)}
              />
              <button type="submit" class="hb-btn">
                {t.joinRoom}
              </button>
            </form>

            <div class="hb-quick-prefs">
              <button
                type="button"
                class={`hb-pill-toggle ${game.soundOn ? 'is-on' : ''}`}
                onClick={game.toggleSound}
              >
                <Icon name={game.soundOn ? 'volume' : 'volume-off'} size={13} />
                {t.sound}
              </button>
              <button
                type="button"
                class={`hb-pill-toggle ${game.vibrateOn ? 'is-on' : ''}`}
                onClick={game.toggleVibrate}
              >
                <Icon name="vibrate" size={13} />
                {t.vibrate}
              </button>
              <button
                type="button"
                class={`hb-pill-toggle ${game.fourColor ? 'is-on' : ''}`}
                onClick={game.toggleFourColor}
              >
                <Icon name="cards" size={13} />
                {t.fourColor}
              </button>
            </div>
          </aside>
        </section>

        {homeModal !== 'none' && (
          <div class="hb-backdrop" onClick={() => setHomeModal('none')}>
            <div
              class="hb-sheet hb-sheet-shadow"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div class="hb-sheet-head">
                <h2 class="hb-sheet-title">
                  {homeModal === 'friends'
                    ? t.friends
                    : homeModal === 'howto'
                      ? t.howToPlay
                      : t.settings}
                </h2>
                <button
                  type="button"
                  class="hb-btn hb-btn-ghost hb-btn-icon"
                  aria-label={t.close}
                  onClick={() => setHomeModal('none')}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>

              {homeModal === 'friends' && (
                <div class="hb-rule-list">
                  {game.friends.map((f) => (
                    <div key={f.id} class="hb-friend-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span class={`hb-status-dot ${f.status}`} />
                        <div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{f.name}</div>
                          <div class="mono" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                            {f.status.replace('_', ' ')} · {f.rating}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        class="hb-btn hb-btn-sm"
                        disabled={f.status !== 'online'}
                        onClick={() => {
                          setHomeModal('none');
                          game.createLobby('online');
                        }}
                      >
                        Invite
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {homeModal === 'howto' && (
                <ol class="hb-howto-list">
                  <li>
                    <strong>32-card deck:</strong> Eight ranks per suit — J (3 pts), 9 (2 pts), A (1 pt), 10 (1 pt), plus K, Q, 8, 7 (0 pts). With the last-trick bonus, 29 points are in play.
                  </li>
                  <li>
                    <strong>Auction & hidden trump:</strong> After 4 cards are dealt, players bid 16–28 (or pass). The winner locks a secret trump suit — or hides their 7th card — before the remaining 4 cards are dealt.
                  </li>
                  <li>
                    <strong>Doubles & pairs:</strong> Defenders may double (×2) and the bidding side may redouble (×4). Holding K+Q of trump after reveal lets a team declare a Marriage pair, shifting the target by ±4.
                  </li>
                  <li>
                    <strong>Win the contract:</strong> Follow suit when able. When void, ask to reveal trump. First team to +6 match points wins; −6 loses.
                  </li>
                </ol>
              )}

              {homeModal === 'settings' && renderSettingsBody()}
            </div>
          </div>
        )}
      </main>
    );
  }

  /* =========================================
     LOBBY SCREEN
     ========================================= */
  if (game.screen === 'lobby') {
    const updateRule = <K extends keyof GameRules>(key: K, value: GameRules[K]) => {
      game.updateRules({ [key]: value });
    };

    return (
      <main class="hb-root">
        <section class="hb-lobby">
          <header class="hb-topbar">
            <div class="hb-topbar-left">
              <button type="button" class="hb-btn hb-btn-ghost hb-btn-sm" onClick={game.leaveToHome}>
                <Icon name="back" size={14} />
                {t.leave}
              </button>
              <h1 class="hb-page-title">{t.lobby}</h1>
              <span class="hb-stat-pill">
                <Icon name={game.mode === 'lan' ? 'wifi' : 'globe'} size={13} />
                {game.mode === 'lan' ? 'Local Wi-Fi' : 'Online'}
              </span>
            </div>
            <div class="hb-topbar-right">
              <span class="hb-room-code-chip mono">{game.roomCode}</span>
              <button type="button" class="hb-btn hb-btn-sm" onClick={handleCopyCode}>
                <Icon name={copied ? 'check' : 'copy'} size={14} />
                {copied ? t.copied : t.copy}
              </button>
              <button
                type="button"
                class={`hb-btn hb-btn-sm ${game.locked ? 'hb-btn-ruby' : ''}`}
                onClick={() => game.setLocked(!game.locked)}
              >
                <Icon name={game.locked ? 'lock' : 'unlock'} size={14} />
                {game.locked ? t.lock : t.unlock}
              </button>
            </div>
          </header>

          <div class="hb-lobby-grid">
            <div class="hb-seat-bench">
              <div class="hb-bench-head">
                <h2 class="hb-panel-title">Table Seating</h2>
                <span class="hb-bench-note">{t.seatHint}</span>
              </div>

              <div class="hb-seat-compass">
                {game.seats.map((s) => {
                  const team = game.teamOfSeat(s.seat);
                  const isMe = s.seat === game.mySeat;
                  return (
                    <button
                      key={s.seat}
                      type="button"
                      class={`hb-seat-plate ${isMe ? 'is-me' : ''}`}
                      onClick={() => game.moveToSeat(s.seat)}
                    >
                      <div class="hb-seat-plate-avatar">
                        <HorologyAvatar avatarKey={s.avatarKey} size={28} />
                      </div>
                      <div class="hb-seat-plate-body">
                        <span class="hb-seat-plate-name">{s.name}</span>
                        <span class="hb-seat-plate-meta">
                          <span class={`hb-team-dot team-${team}`} />
                          <span>{team === 0 ? t.teamA : t.teamB}</span>
                          <span class="mono">Seat {s.seat + 1}</span>
                          {s.isHost && <span>· Host</span>}
                          {s.isBot && <span>· Bot</span>}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div class="hb-divider" />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                <span class="hb-bench-note">
                  Partner: <strong style={{ color: 'var(--ivory)' }}>{game.seatLabel(game.partnerSeat)}</strong>
                </span>
                <button
                  type="button"
                  class="hb-btn hb-btn-primary"
                  onClick={game.startMatchFromLobby}
                >
                  {t.startMatch}
                  <Icon name="arrow-right" size={16} />
                </button>
              </div>
            </div>

            <aside class="hb-rules-panel">
              <h2 class="hb-panel-title">{t.rulesTitle}</h2>
              <div class="hb-rule-list">
                <div class="hb-rule-row">
                  <span class="hb-rule-label">Minimum Bid</span>
                  <div class="hb-seg-group">
                    {([15, 16] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        class={`hb-seg-btn mono ${game.rules.minBid === v ? 'is-active' : ''}`}
                        onClick={() => updateRule('minBid', v)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="hb-rule-row">
                  <span class="hb-rule-label">Turn Timer</span>
                  <div class="hb-seg-group">
                    {([0, 20, 30, 45] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        class={`hb-seg-btn mono ${game.rules.turnTimerSeconds === v ? 'is-active' : ''}`}
                        onClick={() => updateRule('turnTimerSeconds', v)}
                      >
                        {v === 0 ? 'Off' : `${v}s`}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="hb-rule-row">
                  <span class="hb-rule-label">Direction</span>
                  <div class="hb-seg-group">
                    {(['CCW', 'CW'] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        class={`hb-seg-btn mono ${game.rules.direction === dir ? 'is-active' : ''}`}
                        onClick={() => updateRule('direction', dir)}
                      >
                        {dir}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="hb-rule-row">
                  <span class="hb-rule-label">Target Score</span>
                  <div class="hb-seg-group">
                    {[4, 6, 8].map((score) => (
                      <button
                        key={score}
                        type="button"
                        class={`hb-seg-btn mono ${game.rules.matchTargetScore === score ? 'is-active' : ''}`}
                        onClick={() => updateRule('matchTargetScore', score)}
                      >
                        ±{score}
                      </button>
                    ))}
                  </div>
                </div>

                <RuleSwitch
                  label="7th Card Trump"
                  checked={game.rules.allowSeventhCardTrump}
                  onChange={() => updateRule('allowSeventhCardTrump', !game.rules.allowSeventhCardTrump)}
                />
                <RuleSwitch
                  label="Single Hand"
                  checked={game.rules.allowSingleHand}
                  onChange={() => updateRule('allowSingleHand', !game.rules.allowSingleHand)}
                />
                <RuleSwitch
                  label="Double / Redouble"
                  checked={game.rules.allowDoubleRedouble}
                  onChange={() => updateRule('allowDoubleRedouble', !game.rules.allowDoubleRedouble)}
                />
                <RuleSwitch
                  label="Last Trick +1 Bonus"
                  checked={game.rules.lastTrickBonus}
                  onChange={() => updateRule('lastTrickBonus', !game.rules.lastTrickBonus)}
                />
                <RuleSwitch
                  label="Must Reveal When Void"
                  checked={game.rules.mustRevealWhenVoid}
                  onChange={() => updateRule('mustRevealWhenVoid', !game.rules.mustRevealWhenVoid)}
                />
                <RuleSwitch
                  label="Must Overtrump"
                  checked={game.rules.mustOvertrump}
                  onChange={() => updateRule('mustOvertrump', !game.rules.mustOvertrump)}
                />
              </div>
            </aside>
          </div>
        </section>
      </main>
    );
  }

  /* =========================================
     TABLE SCREEN
     ========================================= */
  const view = game.view;
  const hand = view?.hand ?? null;
  const myTeam: Team = game.teamOfSeat(game.mySeat);
  const timerTotal = game.rules.turnTimerSeconds || 0;

  const trickCardByPos: Partial<Record<'north' | 'west' | 'east' | 'south', { seat: Seat; card: Card }>> = {};
  if (hand) {
    for (const p of hand.currentTrick.plays) {
      trickCardByPos[seatPos(p.seat)] = p;
    }
  }

  const renderSeatPlate = (seat: Seat, posClass: string, bubbleBelow = false) => {
    const profile = game.seats.find((s) => s.seat === seat);
    const team = game.teamOfSeat(seat);
    const isActive = Boolean(hand && hand.turnSeat === seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER');
    const isDealer = Boolean(hand && hand.dealer === seat);
    const isBidder = Boolean(hand && hand.highestBidder === seat);
    const isPassed = Boolean(hand && hand.phase === 'BIDDING' && hand.passedBidders.includes(seat));
    const count = hand ? hand.cardCounts[seat] : 0;
    const speech = game.activeSpeech[seat];

    return (
      <div class={`hb-table-seat ${posClass} ${isActive ? 'is-active' : ''}`}>
        {speech && (
          <div class={`hb-speech-bubble ${bubbleBelow ? 'is-below' : ''}`}>{speech}</div>
        )}
        <div class="hb-table-seat-avatar">
          <HorologyAvatar avatarKey={profile?.avatarKey ?? 'p2'} size={24} />
          {isDealer && <span class="hb-dealer-pin" title="Dealer">D</span>}
        </div>
        <div style={{ minWidth: 0 }}>
          <div class="hb-seat-name-row">
            <span class={`hb-team-dot team-${team}`} />
            <span class="hb-seat-name-text">{profile?.name ?? `Seat ${seat + 1}`}</span>
          </div>
          <div class="hb-seat-sub-row mono">
            <span>{count}c</span>
            {isBidder && hand?.highestBid != null && (
              <span style={{ color: 'var(--brass-bright)' }}>B{hand.highestBid}</span>
            )}
            {isPassed && <span>Pass</span>}
            {hand?.singleHandSeat === seat && <span style={{ color: 'var(--ruby-text)' }}>1H</span>}
          </div>
        </div>
      </div>
    );
  };

  return (
    <main class="hb-root">
      <section class="hb-table">
        {/* Top Instrument Bar */}
        <header class="hb-table-bar">
          <div class="hb-bar-group">
            <button type="button" class="hb-btn hb-btn-ghost hb-btn-sm" onClick={game.leaveToHome}>
              <Icon name="back" size={14} />
              {t.leave}
            </button>

            <div class="hb-score-caliper">
              <div class="hb-score-side">
                <span class="hb-team-dot team-0" />
                <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>A</span>
                <span class="hb-score-num mono">{view ? view.teamScores[0] : 0}</span>
                {hand && <span class="hb-score-pts mono">({hand.teamCardPoints[0]}pt)</span>}
              </div>
              <span class="hb-score-sep" />
              <div class="hb-score-side">
                <span class="hb-team-dot team-1" />
                <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>B</span>
                <span class="hb-score-num mono">{view ? view.teamScores[1] : 0}</span>
                {hand && <span class="hb-score-pts mono">({hand.teamCardPoints[1]}pt)</span>}
              </div>
            </div>
          </div>

          <div class="hb-bar-group">
            {hand && (
              <>
                <span class="hb-stat-pill mono">
                  #{hand.handNumber}
                </span>
                <span class="hb-stat-pill mono is-brass">
                  {hand.effectiveTarget ?? hand.highestBid ?? game.rules.minBid}
                  {hand.doubleLevel > 1 ? ` ×${hand.doubleLevel}` : ''}
                </span>
                <span class={`hb-stat-pill ${hand.trumpRevealed ? 'is-ruby' : ''}`}>
                  {hand.visibleTrumpSuit ? (
                    <>
                      <SuitMark
                        suit={hand.visibleTrumpSuit}
                        size={13}
                        color={hand.visibleTrumpSuit === 'H' || hand.visibleTrumpSuit === 'D' ? '#E67272' : '#EFE9DA'}
                      />
                      <span>{hand.trumpRevealed ? suitName(hand.visibleTrumpSuit) : `${suitName(hand.visibleTrumpSuit)}`}</span>
                    </>
                  ) : hand.isSeventhCardTrump ? (
                    <>
                      <Icon name="lock" size={12} />
                      <span>{t.seventhCard}</span>
                    </>
                  ) : (
                    <>
                      <Icon name="eye" size={12} />
                      <span>{t.hidden}</span>
                    </>
                  )}
                </span>
              </>
            )}

            <button
              type="button"
              class="hb-btn hb-btn-ghost hb-btn-sm"
              disabled={!hand?.lastCompletedTrick}
              onClick={() => setTableModal('lastTrick')}
            >
              <Icon name="clock" size={13} />
              {t.lastTrick}
            </button>
            <button
              type="button"
              class="hb-btn hb-btn-ghost hb-btn-sm"
              onClick={() => setTableModal('log')}
            >
              <Icon name="log" size={13} />
              {t.log}
            </button>
            <button
              type="button"
              class="hb-btn hb-btn-ghost hb-btn-icon"
              aria-label={t.settings}
              onClick={() => setTableModal('settings')}
            >
              <Icon name="sliders" size={14} />
            </button>
          </div>
        </header>

        {/* Circular Chronograph Arena */}
        <div class="hb-arena">
          {renderSeatPlate(game.partnerSeat, 'hb-seat-north', true)}
          {renderSeatPlate(game.leftSeat, 'hb-seat-west')}
          {renderSeatPlate(game.rightSeat, 'hb-seat-east')}

          <div class="hb-center-wrap">
            <ArenaBezel
              turnSecondsLeft={game.turnSecondsLeft}
              totalSeconds={timerTotal}
              isMyTurn={game.isMyTurn}
            />

            {timerTotal > 0 && hand && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
              <div class={`hb-timer-readout mono ${game.turnSecondsLeft <= 7 ? 'is-urgent' : ''}`}>
                {String(game.turnSecondsLeft).padStart(2, '0')}s
              </div>
            )}

            <div class="hb-trick-well">
              <div class="hb-trick-slot slot-north">
                {trickCardByPos.north && (
                  <PlayingCard card={trickCardByPos.north.card} variant="trick" fourColor={game.fourColor} />
                )}
              </div>
              <div class="hb-trick-slot slot-west">
                {trickCardByPos.west && (
                  <PlayingCard card={trickCardByPos.west.card} variant="trick" fourColor={game.fourColor} />
                )}
              </div>
              <div class="hb-trick-slot slot-center">
                {hand && hand.currentTrick.plays.length > 0 && hand.currentTrick.points > 0 ? (
                  <span class="hb-trick-points-badge mono">+{hand.currentTrick.points}</span>
                ) : hand && hand.phase === 'PLAYING' ? (
                  <span class="hb-arena-status mono">
                    T{hand.completedTricks.length + 1}/8
                  </span>
                ) : hand ? (
                  <span class="hb-arena-status">
                    {hand.phase.replace('_', ' ')}
                  </span>
                ) : null}
              </div>
              <div class="hb-trick-slot slot-east">
                {trickCardByPos.east && (
                  <PlayingCard card={trickCardByPos.east.card} variant="trick" fourColor={game.fourColor} />
                )}
              </div>
              <div class="hb-trick-slot slot-south">
                {trickCardByPos.south && (
                  <PlayingCard card={trickCardByPos.south.card} variant="trick" fourColor={game.fourColor} />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Phase Action Console */}
        {hand && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
          <div class="hb-console">
            {hand.phase === 'WAITING_DEAL' && (
              <div class="hb-console-row">
                <span class="hb-console-title">Ready to deal next hand</span>
                <button
                  type="button"
                  class="hb-btn hb-btn-primary hb-btn-sm"
                  onClick={() => game.dispatch({ type: 'START_HAND' })}
                >
                  {t.dealHand}
                </button>
              </div>
            )}

            {hand.phase === 'BIDDING' && (
              <>
                <div class="hb-console-row">
                  <div>
                    <span class="hb-console-title">
                      {game.isMyTurn ? t.yourTurn : game.seatLabel(hand.turnSeat)} · {t.bid}
                    </span>
                    <span class="hb-console-sub" style={{ marginLeft: '10px' }}>
                      High: <strong class="mono">{hand.highestBid ?? '—'}</strong>
                      {hand.highestBidder != null ? ` (${game.seatLabel(hand.highestBidder)})` : ''}
                    </span>
                  </div>
                  {game.canPassBid && (
                    <button type="button" class="hb-btn hb-btn-ghost hb-btn-sm" onClick={game.passBid}>
                      {t.pass}
                    </button>
                  )}
                </div>
                {game.canBidAmounts.length > 0 && (
                  <div class="hb-bid-strip" role="group" aria-label="Bid amounts">
                    {game.canBidAmounts.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        class="hb-bid-chip"
                        onClick={() => game.placeBid(amt)}
                      >
                        {amt}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {hand.phase === 'CHOOSE_TRUMP' && (
              <>
                <div class="hb-console-row">
                  <span class="hb-console-title">
                    {game.canChooseTrump ? t.chooseTrump : `${game.seatLabel(hand.turnSeat)} choosing trump`}
                  </span>
                  {game.canSeventhCard && (
                    <button
                      type="button"
                      class="hb-btn hb-btn-primary hb-btn-sm"
                      onClick={game.chooseSeventhCardTrump}
                    >
                      <Icon name="lock" size={13} />
                      {t.seventhCard}
                    </button>
                  )}
                </div>
                {game.canChooseTrump && (
                  <div class="hb-suit-grid">
                    {SUITS.map((suit) => {
                      const col = suitColor(suit, game.fourColor);
                      return (
                        <button
                          key={suit}
                          type="button"
                          class="hb-suit-choice"
                          style={{ color: col }}
                          onClick={() => game.chooseTrump(suit)}
                        >
                          <SuitMark suit={suit} size={18} color={col} />
                          <span>{suitName(suit)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {hand.phase === 'DOUBLE_REDOUBLE' && (
              <div class="hb-console-row">
                <span class="hb-console-title">
                  {game.isMyTurn
                    ? 'Declare Stakes'
                    : `${game.seatLabel(hand.turnSeat)} reviewing multiplier`}
                </span>
                <div class="hb-bar-group">
                  {game.canSingleHand && (
                    <button
                      type="button"
                      class="hb-btn hb-btn-primary hb-btn-sm"
                      onClick={() => game.dispatch({ type: 'DECLARE_SINGLE_HAND' })}
                    >
                      {t.singleHand}
                    </button>
                  )}
                  {game.canDouble && (
                    <button
                      type="button"
                      class="hb-btn hb-btn-ruby hb-btn-sm"
                      onClick={() => game.dispatch({ type: 'DOUBLE' })}
                    >
                      {t.double}
                    </button>
                  )}
                  {game.canPassDouble && (
                    <button
                      type="button"
                      class="hb-btn hb-btn-ghost hb-btn-sm"
                      onClick={() => game.dispatch({ type: 'PASS_DOUBLE' })}
                    >
                      {t.pass}
                    </button>
                  )}
                  {game.canRedouble && (
                    <button
                      type="button"
                      class="hb-btn hb-btn-ruby hb-btn-sm"
                      onClick={() => game.dispatch({ type: 'REDOUBLE' })}
                    >
                      {t.redouble}
                    </button>
                  )}
                  {game.canPassRedouble && (
                    <button
                      type="button"
                      class="hb-btn hb-btn-ghost hb-btn-sm"
                      onClick={() => game.dispatch({ type: 'PASS_REDOUBLE' })}
                    >
                      {t.pass}
                    </button>
                  )}
                </div>
              </div>
            )}

            {hand.phase === 'PLAYING' && (
              <div class="hb-console-row">
                <div>
                  <span class="hb-console-title" style={{ color: game.isMyTurn ? 'var(--brass-bright)' : 'var(--ivory)' }}>
                    {game.isMyTurn ? t.yourTurn : `${game.seatLabel(hand.turnSeat)}`}
                  </span>
                  {hand.pairDeclaredByTeam !== null && (
                    <span class="hb-console-sub" style={{ marginLeft: '10px' }}>
                      Pair declared (Team {hand.pairDeclaredByTeam === 0 ? 'A' : 'B'})
                    </span>
                  )}
                </div>
                <div class="hb-bar-group">
                  {game.canSingleHand && (
                    <button
                      type="button"
                      class="hb-btn hb-btn-sm"
                      onClick={() => game.dispatch({ type: 'DECLARE_SINGLE_HAND' })}
                    >
                      {t.singleHand}
                    </button>
                  )}
                  {game.canRevealTrump && (
                    <button type="button" class="hb-btn hb-btn-ruby hb-btn-sm" onClick={game.revealTrump}>
                      <Icon name="eye" size={13} />
                      {t.revealTrump}
                    </button>
                  )}
                  {game.canDeclarePair && (
                    <button type="button" class="hb-btn hb-btn-primary hb-btn-sm" onClick={game.declarePair}>
                      <Icon name="award" size={13} />
                      {t.declarePair}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Player Hand Dock */}
        <footer class="hb-hand-dock">
          <div class="hb-south-bar">
            {renderSeatPlate(game.mySeat, 'is-south')}

            <div class="hb-bar-group">
              {emotesOpen && (
                <div class="hb-emote-strip">
                  {EMOTES.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      class="hb-btn hb-btn-sm"
                      onClick={() => {
                        game.sendEmote(phrase);
                        setEmotesOpen(false);
                      }}
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                class={`hb-btn hb-btn-ghost hb-btn-sm ${emotesOpen ? 'hb-btn-primary' : ''}`}
                onClick={() => setEmotesOpen((v) => !v)}
              >
                <Icon name="message" size={13} />
                {t.emotes}
              </button>
            </div>
          </div>

          <div class="hb-hand-row" aria-label="Your cards">
            {game.sortedHand.map((card) => {
              const isLegal = Boolean(hand && hand.phase === 'PLAYING' && game.legalPlayableIds.has(card.id));
              const shouldDim = Boolean(hand && hand.phase === 'PLAYING' && game.isMyTurn && !isLegal);
              const isHiddenSeventh = Boolean(hand && hand.myHiddenSeventhCardId === card.id);
              return (
                <div key={card.id} class="hb-hand-card-wrap">
                  <PlayingCard
                    card={card}
                    variant="hand"
                    fourColor={game.fourColor}
                    isLegal={isLegal}
                    isDimmed={shouldDim}
                    isHiddenSeventh={isHiddenSeventh}
                    onClick={() => game.playCard(card.id)}
                  />
                </div>
              );
            })}
          </div>
        </footer>

        {/* Last Trick / Log / Settings Modals */}
        {tableModal !== 'none' && (
          <div class="hb-backdrop" onClick={() => setTableModal('none')}>
            <div
              class="hb-sheet hb-sheet-shadow"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div class="hb-sheet-head">
                <h2 class="hb-sheet-title">
                  {tableModal === 'lastTrick'
                    ? t.lastTrick
                    : tableModal === 'log'
                      ? t.log
                      : t.settings}
                </h2>
                <button
                  type="button"
                  class="hb-btn hb-btn-ghost hb-btn-icon"
                  aria-label={t.close}
                  onClick={() => setTableModal('none')}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>

              {tableModal === 'lastTrick' && hand?.lastCompletedTrick && (
                <>
                  <div class="hb-last-trick-grid">
                    {hand.lastCompletedTrick.plays.map((p) => {
                      const isWinner = p.seat === hand.lastCompletedTrick?.winner;
                      return (
                        <div key={p.seat} class={`hb-last-trick-item ${isWinner ? 'is-winner' : ''}`}>
                          <PlayingCard card={p.card} variant="mini" fourColor={game.fourColor} />
                          <span>{game.seatLabel(p.seat)}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div class="hb-console-sub mono" style={{ textAlign: 'center' }}>
                    Trick #{hand.lastCompletedTrick.index + 1} · Won by{' '}
                    {hand.lastCompletedTrick.winner != null
                      ? game.seatLabel(hand.lastCompletedTrick.winner)
                      : '—'}{' '}
                    (+{hand.lastCompletedTrick.points} pts)
                  </div>
                </>
              )}

              {tableModal === 'log' && (
                <div class="hb-log-list">
                  {game.eventLog.length === 0 ? (
                    <div class="hb-log-item">No events yet.</div>
                  ) : (
                    game.eventLog.map((line, i) => (
                      <div key={i} class="hb-log-item">
                        {line}
                      </div>
                    ))
                  )}
                </div>
              )}

              {tableModal === 'settings' && renderSettingsBody()}
            </div>
          </div>
        )}

        {/* Hand Over / Match Over Plaque */}
        {hand && (hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') && (
          <div class="hb-backdrop">
            <div class="hb-sheet" role="dialog" aria-modal="true">
              <div class="hb-sheet-head">
                <h2 class="hb-sheet-title">
                  {hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver}
                </h2>
                <span class="hb-stat-pill mono">#{hand.handNumber}</span>
              </div>

              {hand.outcome?.type === 'REDEAL' && (
                <div class="hb-console-sub">
                  <strong>{t.redeal}:</strong> {hand.outcome.reason.replace(/_/g, ' ')}
                </div>
              )}

              {hand.outcome?.type === 'SCORED' && (
                <>
                  <div
                    style={{
                      fontSize: '0.96rem',
                      fontWeight: 600,
                      color: hand.outcome.madeContract === (hand.outcome.biddingTeam === myTeam)
                        ? 'var(--brass-bright)'
                        : 'var(--ruby-text)'
                    }}
                  >
                    {hand.outcome.madeContract ? t.made : t.failed} · Team{' '}
                    {hand.outcome.biddingTeam === 0 ? 'A' : 'B'}
                    {hand.outcome.isSingleHand ? ' (Single Hand)' : ''}
                  </div>

                  <div class="hb-outcome-metrics">
                    <div class="hb-metric-box">
                      <div class="hb-metric-val">{hand.outcome.bidderPoints}</div>
                      <div class="hb-metric-lbl">Bidder Pts</div>
                    </div>
                    <div class="hb-metric-box">
                      <div class="hb-metric-val">{hand.outcome.effectiveTarget}</div>
                      <div class="hb-metric-lbl">{t.target}</div>
                    </div>
                    <div class="hb-metric-box">
                      <div class="hb-metric-val">
                        {hand.outcome.gamePointsDelta > 0 ? `+${hand.outcome.gamePointsDelta}` : hand.outcome.gamePointsDelta}
                      </div>
                      <div class="hb-metric-lbl">Game Delta</div>
                    </div>
                  </div>
                </>
              )}

              {hand.phase === 'MATCH_OVER' && view && (
                <>
                  {view.winnerTeam !== null && (
                    <div
                      style={{
                        fontSize: '0.95rem',
                        fontWeight: 600,
                        color: view.winnerTeam === myTeam ? 'var(--brass-bright)' : 'var(--ruby-text)'
                      }}
                    >
                      {view.winnerTeam === 0 ? t.teamA : t.teamB} wins the match
                    </div>
                  )}
                  <div class="hb-outcome-metrics" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div class="hb-metric-box">
                      <div class="hb-metric-val">{view.teamScores[0]}</div>
                      <div class="hb-metric-lbl">{t.teamA}</div>
                    </div>
                    <div class="hb-metric-box">
                      <div class="hb-metric-val">{view.teamScores[1]}</div>
                      <div class="hb-metric-lbl">{t.teamB}</div>
                    </div>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" class="hb-btn hb-btn-ghost" onClick={game.leaveToHome}>
                  {t.home}
                </button>
                {hand.phase === 'MATCH_OVER' ? (
                  <button type="button" class="hb-btn hb-btn-primary" onClick={game.rematch}>
                    {t.rematch}
                  </button>
                ) : (
                  <button type="button" class="hb-btn hb-btn-primary" onClick={game.nextHand}>
                    {t.nextHand}
                    <Icon name="arrow-right" size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

render(<VariantApp />, document.getElementById('app')!);
