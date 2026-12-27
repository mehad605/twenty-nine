import { render, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useGameController, type LabLang } from '@lab/shared/useGameController';
import type { Card, GameRules, Seat, Suit } from '@twenty9/engine';

type Ctrl = ReturnType<typeof useGameController>;

/* ------------------------------------------------------------------ */
/*  Language helper                                                    */
/* ------------------------------------------------------------------ */

function pick(lang: LabLang, en: string, bn: string): string {
  return lang === 'bn' ? bn : en;
}

const SUIT_NAME: Record<Suit, [string, string]> = {
  S: ['Spades', 'ইশ্কাপন'],
  H: ['Hearts', 'রুইতন'],
  D: ['Diamonds', 'চড়কি'],
  C: ['Clubs', 'কোই']
};

const SUIT_ORDER: Suit[] = ['S', 'H', 'D', 'C'];

const AVATARS: { key: string; bg: string; fg: string }[] = [
  { key: 'p1', bg: '#143f47', fg: '#f6ecd4' },
  { key: 'p2', bg: '#b03a2a', fg: '#fff3df' },
  { key: 'p3', bg: '#1b2a3a', fg: '#f4e7cd' },
  { key: 'p4', bg: '#8a5a12', fg: '#fff4dc' },
  { key: 'p5', bg: '#5a2f55', fg: '#fbeeda' },
  { key: 'p6', bg: '#3f5a24', fg: '#f7f0d8' },
  { key: 'p7', bg: '#8a4420', fg: '#fff1de' },
  { key: 'p8', bg: '#2c4a66', fg: '#f2ecd9' }
];

function avatarStyle(key: string): { '--m-bg': string; '--m-fg': string } {
  const found = AVATARS.find((a) => a.key === key);
  if (found) return { '--m-bg': found.bg, '--m-fg': found.fg };
  const idx = Math.abs([...key].reduce((n, ch) => n + ch.charCodeAt(0), 0)) % AVATARS.length;
  const pickAvatar = AVATARS[idx] ?? AVATARS[0]!;
  return { '--m-bg': pickAvatar.bg, '--m-fg': pickAvatar.fg };
}

function initialOf(name: string): string {
  const ch = name.trim().replace(/^@/, '').charAt(0);
  return ch ? ch.toUpperCase() : '·';
}

/* ------------------------------------------------------------------ */
/*  Authored icon set (one stroke weight, 24 grid)                     */
/* ------------------------------------------------------------------ */

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 1.7,
    'stroke-linecap': 'round' as const,
    'stroke-linejoin': 'round' as const,
    'aria-hidden': true
  };
  switch (name) {
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z" />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3.5 19.5v-1.3a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v1.3M16 5.2a3.1 3.1 0 0 1 0 5.9M17.5 14.4a3.9 3.9 0 0 1 3 3.8v1.3" />
        </svg>
      );
    case 'wifi':
      return (
        <svg {...common}>
          <path d="M2.8 9.4a15 15 0 0 1 18.4 0M6.2 12.9a10 10 0 0 1 11.6 0M9.5 16.3a5 5 0 0 1 5 0" />
          <circle cx="12" cy="19.4" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <ellipse cx="12" cy="12" rx="4" ry="9" />
          <path d="M3.2 12h17.6" />
        </svg>
      );
    case 'link':
      return (
        <svg {...common}>
          <path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.8-2.8a4.2 4.2 0 0 0-5.9-5.9l-1 1M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.8 2.8a4.2 4.2 0 0 0 5.9 5.9l1-1" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common}>
          <path d="M7.5 4.8v14.4L19 12z" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2.4" />
          <path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9M12 14.6v2.4" />
        </svg>
      );
    case 'unlock':
      return (
        <svg {...common}>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2.4" />
          <path d="M8 10.5V7.6a4 4 0 0 1 7.6-1.7M12 14.6v2.4" />
        </svg>
      );
    case 'copy':
      return (
        <svg {...common}>
          <rect x="9" y="9" width="11" height="11" rx="2.2" />
          <path d="M5 15V6.2A2.2 2.2 0 0 1 7.2 4H16" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path d="M4.5 12.6l5 5 10-11" />
        </svg>
      );
    case 'sound':
      return (
        <svg {...common}>
          <path d="M4 9.6h3l4.6-3.8v12.4L7 14.4H4z" />
          <path d="M15.4 9.2a4.2 4.2 0 0 1 0 5.6M18 6.5a8 8 0 0 1 0 11" />
        </svg>
      );
    case 'mute':
      return (
        <svg {...common}>
          <path d="M4 9.6h3l4.6-3.8v12.4L7 14.4H4zM15.5 9.5l5 5M20.5 9.5l-5 5" />
        </svg>
      );
    case 'vibrate':
      return (
        <svg {...common}>
          <rect x="8.2" y="5" width="7.6" height="14" rx="1.6" />
          <path d="M4.4 9.5v5M2.2 10.8v2.4M19.6 9.5v5M21.8 10.8v2.4" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...common}>
          <path d="M2.6 12S6.2 5.6 12 5.6 21.4 12 21.4 12 17.8 18.4 12 18.4 2.6 12 2.6 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'exit':
      return (
        <svg {...common}>
          <path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10M15 8l4 4-4 4M19 12H9.5" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.2v5l3.4 2" />
        </svg>
      );
    case 'cards':
      return (
        <svg {...common}>
          <rect x="4.2" y="8.6" width="9.6" height="12.4" rx="2" />
          <path d="M8.6 5.4h8.2a2 2 0 0 1 2 2v9.4" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path d="M4 18.5h16M4.2 18.5L3 9.6l5 3.8L12 6.4l4 7 5-3.8-1.2 8.9" />
        </svg>
      );
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5.2" />
          <circle cx="12" cy="7.8" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'wind':
      return (
        <svg {...common}>
          <path d="M3 8h10.5a2.8 2.8 0 1 0-2.7-3.3M3 12.2h14.5a2.8 2.8 0 1 1-2.7 3.2M3 16.3h6.5" />
        </svg>
      );
    case 'sliders':
      return (
        <svg {...common}>
          <path d="M4 7h8.5M17.5 7H20M4 17h3M12 17h8" />
          <circle cx="15" cy="7" r="2.2" />
          <circle cx="9.5" cy="17" r="2.2" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'anchor':
      return (
        <svg {...common}>
          <circle cx="12" cy="4.6" r="2.1" />
          <path d="M12 6.8V21M5 13a7 7 0 0 0 14 0M8.6 10.4h6.8" />
        </svg>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Suit marks & card                                                  */
/* ------------------------------------------------------------------ */

function SuitPip({ suit }: { suit: Suit }) {
  return (
    <svg class={`pip pip-${suit}`} viewBox="0 0 24 24" aria-hidden="true">
      {suit === 'S' && (
        <path d="M12 2.2C9.2 6 3 10.2 3 14.3c0 2.5 1.9 4.2 4.1 4.2 1.5 0 2.7-.6 3.4-1.5-.2 1.9-.9 3.4-2.3 4.9h7.6c-1.4-1.5-2.1-3-2.3-4.9.7.9 1.9 1.5 3.4 1.5 2.2 0 4.1-1.7 4.1-4.2 0-4.1-6.2-8.3-9-12.1z" />
      )}
      {suit === 'H' && (
        <path d="M12 20.6C8.4 18 3 14.2 3 9.4 3 6.6 5.1 4.5 7.8 4.5c1.7 0 3.2.8 4.2 2.2 1-1.4 2.5-2.2 4.2-2.2C18.9 4.5 21 6.6 21 9.4c0 4.8-5.4 8.6-9 11.2z" />
      )}
      {suit === 'D' && <path d="M12 2.2L21.2 12 12 21.8 2.8 12z" />}
      {suit === 'C' && (
        <>
          <circle cx="12" cy="6.9" r="3.2" />
          <circle cx="6.8" cy="13.6" r="3" />
          <circle cx="17.2" cy="13.6" r="3" />
          <path d="M12 10.4c1.1 3.5 2.6 6.3 4.8 9.6H7.2c2.2-3.3 3.7-6.1 4.8-9.6z" />
        </>
      )}
    </svg>
  );
}

function CardView(props: {
  card: Card;
  points?: number;
  size?: 'mini' | 'hand' | 'tiny';
  playable?: boolean;
  dim?: boolean;
  onClick?: () => void;
  delay?: number;
  label?: string;
}) {
  const { card, points, size = 'mini', playable, dim, onClick, delay = 0, label } = props;
  const cls = [
    'card',
    `s-${card.suit}`,
    size === 'hand' ? '' : size,
    playable ? 'playable settle' : 'static',
    dim ? 'unplayable' : ''
  ]
    .filter(Boolean)
    .join(' ');
  const inner = (
    <>
      <span class="corner tl">
        <span>{card.rank}</span>
        <SuitPip suit={card.suit} />
      </span>
      <span class="corner br" aria-hidden="true">
        <span>{card.rank}</span>
        <SuitPip suit={card.suit} />
      </span>
      <span class="body">
        <SuitPip suit={card.suit} />
        <span class="rank-mark">{card.rank}</span>
      </span>
      {points && points > 0 ? <span class="pts">{points}</span> : null}
    </>
  );
  if (onClick && playable) {
    return (
      <button
        type="button"
        class={cls}
        style={{ '--tilt': `${(card.rank.length % 2 ? -1 : 1) * 4}deg`, '--rest': playable ? '-10px' : '0px', 'animation-delay': `${delay}ms` } as never}
        onClick={onClick}
        aria-label={label ?? `${card.rank} of ${SUIT_NAME[card.suit][0]}`}
      >
        {inner}
      </button>
    );
  }
  return (
    <div
      class={cls}
      style={{ '--tilt': `${(card.rank.length % 2 ? -1 : 1) * 4}deg`, '--rest': playable ? '-10px' : '0px', 'animation-delay': `${delay}ms` } as never}
      aria-label={label ?? `${card.rank} of ${SUIT_NAME[card.suit][0]}`}
    >
      {inner}
    </div>
  );
}

function Medallion({ name, avatarKey, size }: { name: string; avatarKey: string; size?: number }) {
  const style = avatarStyle(avatarKey);
  return (
    <span
      class="medallion"
      style={{ ...style, ...(size ? { '--m': `${size}px` } : {}) } as never}
      aria-hidden="true"
    >
      {initialOf(name)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  The chart: drawn river survey behind every screen                  */
/* ------------------------------------------------------------------ */

const SOUNDINGS: [number, number, string][] = [
  [180, 610, '7'], [255, 548, '12'], [330, 505, '9'], [430, 448, '14'], [520, 425, '11'],
  [612, 372, '16'], [700, 352, '8'], [790, 288, '12'], [870, 262, '6'], [960, 205, '15'],
  [1050, 182, '9'], [1140, 122, '11'], [1235, 92, '5'], [1320, 40, '8'], [740, 470, '10'], [880, 408, '7']
];

const GRATICULE_X = [120, 240, 360, 480, 600, 720, 840, 960, 1080, 1200, 1320];
const GRATICULE_Y = [90, 180, 270, 360, 450, 540, 630, 720, 810];

function ChartLayer() {
  return (
    <svg
      class="chart-layer"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {/* graticule */}
      <g stroke="currentColor" stroke-opacity="0.1" stroke-width="1" fill="none">
        {GRATICULE_X.map((x) => (
          <line key={`x${x}`} x1={x} y1="0" x2={x} y2="900" />
        ))}
        {GRATICULE_Y.map((y) => (
          <line key={`y${y}`} x1="0" y1={y} x2="1440" y2={y} />
        ))}
      </g>

      {/* river channel: banks, shoals, fairway */}
      <g fill="none" stroke="#1d5f63" stroke-linecap="round">
        <path
          d="M-40 640 C 180 560, 300 470, 470 400 S 820 330, 980 220 S 1260 90, 1500 -20 L 1500 70 C 1300 190, 1180 260, 1040 330 S 880 440, 520 520 S 190 690, -40 770 Z"
          fill="#1d5f63"
          fill-opacity="0.075"
          stroke-opacity="0.42"
          stroke-width="1.4"
        />
        <path
          d="M-40 706 C 185 626, 316 536, 496 461 S 851 386, 1011 276 S 1281 141, 1500 26"
          stroke-opacity="0.5"
          stroke-width="1.2"
          stroke-dasharray="14 12"
          class="drift"
        />
        <path
          d="M-40 662 C 180 582, 306 492, 478 420 S 832 352, 992 242 S 1268 108, 1500 -8"
          stroke-opacity="0.26"
          stroke-width="1"
        />
        <path
          d="M-40 748 C 196 668, 340 578, 532 545 S 890 470, 1050 362 S 1308 214, 1500 96"
          stroke-opacity="0.26"
          stroke-width="1"
        />
        {/* shoals & islands */}
        <path d="M620 452 C 660 432, 720 436, 742 456 C 720 474, 664 478, 620 452 Z" fill="#c99a45" fill-opacity="0.16" stroke-opacity="0.3" />
        <path d="M646 454 C 672 444, 706 446, 722 456 C 704 466, 670 468, 646 454 Z" stroke-opacity="0.3" stroke-width="0.9" />
        <path d="M236 638 C 282 614, 330 604, 366 606 C 344 634, 288 650, 236 638 Z" fill="#c99a45" fill-opacity="0.16" stroke-opacity="0.3" />
        <path d="M1104 236 C 1150 208, 1200 186, 1236 174 C 1222 208, 1168 238, 1104 236 Z" fill="#c99a45" fill-opacity="0.16" stroke-opacity="0.3" />
        <path d="M474 398 C 520 388, 560 372, 596 352" stroke-opacity="0.22" />
        <path d="M960 226 C 1010 214, 1050 196, 1090 172" stroke-opacity="0.22" />
      </g>

      {/* soundings */}
      <g fill="#1b2a3a" fill-opacity="0.42" font-family="'IBM Plex Mono', monospace" font-size="12">
        {SOUNDINGS.map(([x, y, v], i) => (
          <text key={i} x={x} y={y}>
            {v}
          </text>
        ))}
      </g>

      {/* compass rose */}
      <g transform="translate(1216 690)" opacity="0.4" fill="none" stroke="#1b2a3a">
        <circle r="76" stroke-width="1.2" />
        <circle r="62" stroke-width="0.8" stroke-opacity="0.7" />
        <circle r="24" stroke-width="0.8" />
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={i} x1="0" y1="-76" x2="0" y2={i % 4 === 0 ? -62 : -68} stroke-width="1" transform={`rotate(${i * 22.5})`} />
        ))}
        <path d="M0 -62 L11 -11 L0 0 Z" fill="#b03a2a" stroke="none" />
        <path d="M0 -62 L-11 -11 L0 0 Z" fill="#1b2a3a" stroke="none" />
        <path d="M62 0 L11 11 L0 0 Z" fill="#1b2a3a" stroke="none" />
        <path d="M0 62 L-11 11 L0 0 Z" fill="#1b2a3a" stroke="none" />
        <path d="M-62 0 L-11 -11 L0 0 Z" fill="#1b2a3a" stroke="none" />
        <path d="M-43 43 L-11 11 L0 0 Z" fill="#1d5f63" stroke="none" />
        <path d="M43 -43 L11 -11 L0 0 Z" fill="#1d5f63" stroke="none" />
        <path d="M-43 -43 L-11 -11 L0 0 Z" fill="#a2732a" stroke="none" />
        <path d="M43 43 L11 11 L0 0 Z" fill="#a2732a" stroke="none" />
        <text x="0" y="-84" text-anchor="middle" fill="#1b2a3a" stroke="none" font-family="'Cormorant Garamond', serif" font-size="18" font-weight="700">
          N
        </text>
      </g>

      {/* scale bar */}
      <g transform="translate(70 846)" opacity="0.5" stroke="#1b2a3a" fill="#1b2a3a">
        <line x1="0" y1="0" x2="180" y2="0" stroke-width="1.4" />
        {[0, 45, 90, 135, 180].map((x) => (
          <line key={x} x1={x} y1="-6" x2={x} y2="0" stroke-width="1.2" />
        ))}
        <rect x="0" y="-4" width="45" height="4" stroke="none" />
        <rect x="90" y="-4" width="45" height="4" stroke="none" />
        <text x="0" y="18" stroke="none" font-family="'IBM Plex Mono', monospace" font-size="10" letter-spacing="1.6">
          SURVEY OF THE HOOGHLY · 1847
        </text>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Top bar                                                            */
/* ------------------------------------------------------------------ */

function TopBar({ c }: { c: Ctrl }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  return (
    <header class="topbar">
      <button
        type="button"
        class="brand"
        onClick={() => {
          if (c.screen !== 'home') c.leaveToHome();
        }}
        aria-label={tr('Hooghly Chartroom — back to the landing', 'হুগলি চার্টরুম — প্রচ্ছদে ফিরুন')}
      >
        <svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor">
          <circle cx="24" cy="24" r="21" stroke-width="1.6" />
          <circle cx="24" cy="24" r="16" stroke-width="1" stroke-opacity="0.55" />
          <path d="M24 6.5v5M24 36.5v5M6.5 24h5M36.5 24h5" stroke-width="1.4" />
          <path d="M31.5 16.5l-4.4 10.6-10.6 4.4 4.4-10.6z" fill="currentColor" stroke="none" />
          <circle cx="24" cy="24" r="2.6" fill="#f3e8cf" stroke="currentColor" stroke-width="1.4" />
        </svg>
        <span class="brand-name">
          <strong>Hooghly Chartroom</strong>
          <span>Twenty-Nine · Est. on the river</span>
        </span>
      </button>

      <div class="topbar-tools">
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          onClick={c.toggleLang}
          aria-label={tr('Switch language to Bangla', 'ভাষা ইংরেজিতে বদলান')}
        >
          <Icon name="globe" size={17} />
          <span>{c.lang === 'en' ? 'বাংলা' : 'English'}</span>
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          onClick={c.toggleSound}
          aria-pressed={c.soundOn}
          aria-label={tr(c.soundOn ? 'Mute sound' : 'Turn sound on', c.soundOn ? 'শব্দ বন্ধ করুন' : 'শব্দ চালু করুন')}
        >
          <Icon name={c.soundOn ? 'sound' : 'mute'} size={17} />
          <span>{tr(c.soundOn ? 'Sound on' : 'Muted', c.soundOn ? 'শব্দ চালু' : 'নীরব')}</span>
        </button>
        {c.screen === 'table' && (
          <button type="button" class="btn btn-sm" onClick={c.leaveToHome}>
            <Icon name="exit" size={16} />
            <span>{tr('Leave table', 'টেবিল ছাড়ুন')}</span>
          </button>
        )}
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/*  Home                                                               */
/* ------------------------------------------------------------------ */

function HomeScreen({ c, notify }: { c: Ctrl; notify: (msg: string) => void }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');

  const submitJoin = (e: Event) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      setJoinError(tr('That code is too short. Type the full room code from your host.', 'কোডটি খুব ছোট। হোস্টের কাছ থেকে পাওয়া পুরো রুম কোডটি লিখুন।'));
      return;
    }
    setJoinError('');
    c.joinLobby(code);
  };

  const howSteps: [string, string][] = [
    [
      tr('Bid 16 to 28.', '১৬ থেকে ২৮ পর্যন্ত ডাক।'),
      tr('Every player bids or passes once, starting left of the dealer. The highest bidder names a trump.', 'ডিলারের বাঁ দিক থেকে প্রত্যেকে একবার ডাক দেয় বা পাশ করে। সর্বোচ্চ ডাকদাতা তুরুপ ঠিক করে।')
    ],
    [
      tr('Name your trump.', 'তুরুপ ডাকুন।'),
      tr('Pick a suit, or turn the seventh card face up, and the bidding side must take that many points in tricks.', 'একটি রং বাছুন, অথবা সপ্তম কার্ডটি উল্টে দেখান। ডাকদাতা পক্ষকে তত পয়েন্টের কৌশল জিততে হবে।')
    ],
    [
      tr('Play in pairs.', 'জোড়ায় খেলুন।'),
      tr('Follow suit, beat the trick if you can. Your partner sits across the chart from you.', 'রং মিলিয়ে কার্ড ফেলুন, পারলে কৌশল ছাড়িয়ে যান। আপনার সঙ্গী আপনার বিপরীত আসনে বসে।')
    ],
    [
      tr('Points win hands.', 'পয়েন্টেই হাত জেতা।'),
      tr('Jacks are 3, nines 2, aces and tens 1. Make the contract to bank the game points; break it and defenders bank them.', 'জ্যাক ৩, নাইন ২, এক্কা ও দশ ১। ডাকের শর্ত পূরণ হলে ডাকদাতা পক্ষ গেম পয়েন্ট পায়, নাহলে প্রতিপক্ষ।')
    ]
  ];

  return (
    <main class="home">
      <section class="home-hero">
        <div class="hero-copy unfurl">
          <h1 class="hero-title">
            Twenty-Nine
            <span class="line-two">plotted on the Hooghly.</span>
          </h1>
          <p class="hero-lede">
            {tr(
              'A four-player card room set in an old Calcutta chartroom: partners across the table, parchment under lamplight, and one contract to make before the tide turns.',
              'পুরনো কলকাতার এক চার্টরুমে চারজনের তাসের আসর: Opposite পক্ষ, টেবিলে হলদে কাগজ, আর জোয়ার ফেরার আগেই পূরণ করতে হবে একটি ডাক।'
            )}
          </p>
          <div class="hero-marks">
            <span>
              <Icon name="users" size={16} /> {tr('4 players · 2 teams', '৪ খেলোয়াড় · ২ দল')}
            </span>
            <i class="sep" aria-hidden="true" />
            <span>
              <Icon name="anchor" size={16} /> {tr('32 cards · 8 per hand', '৩২ কার্ড · হাতে ৮টি')}
            </span>
            <i class="sep" aria-hidden="true" />
            <span>
              <Icon name="wind" size={16} /> {tr('First to 6 game points', 'আগে ৬ গেম পয়েন্ট যে')}
            </span>
          </div>
        </div>

        <section class="panel berth unfurl d1" aria-labelledby="berth-title">
          <div>
            <h2 id="berth-title">{tr('Take a berth at the table', 'টেবিলে একটি আসন নিন')}</h2>
          </div>

          <div class="berth-row">
            <label class="field">
              <span class="label">{tr('Your name on the chart', 'চার্টে আপনার নাম')}</span>
              <input
                class="input"
                type="text"
                maxLength={18}
                value={c.nickname}
                placeholder={tr('e.g. Meera', 'যেমন: মীরা')}
                onInput={(e) => c.setNickname((e.target as HTMLInputElement).value)}
              />
            </label>
          </div>

          <div class="field">
            <span class="label" id="avatar-label">
              {tr('Pick your seal', 'আপনার সিল বাছুন')}
            </span>
            <div class="avatar-row" role="group" aria-labelledby="avatar-label">
              {AVATARS.map((a) => {
                const name = c.nickname.trim() || tr('You', 'আপনি');
                return (
                  <button
                    key={a.key}
                    type="button"
                    class="avatar-btn"
                    aria-pressed={c.avatarKey === a.key}
                    aria-label={tr(`Seal ${a.key.replace('p', '')}`, `সিল ${a.key.replace('p', '')}`)}
                    onClick={() => c.setAvatarKey(a.key)}
                  >
                    <span class="medallion" style={{ '--m-bg': a.bg, '--m-fg': a.fg, '--m': '34px' } as never} aria-hidden="true">
                      {initialOf(name)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div class="berth-actions">
            <button type="button" class="btn btn-primary btn-lg span-2" onClick={c.startBotsMatch}>
              <Icon name="play" size={18} />
              {tr('Deal a bots match', 'বটদের সঙ্গে খেলা শুরু')}
            </button>
            <button type="button" class="btn" onClick={() => c.createLobby('online')}>
              <Icon name="globe" size={17} />
              {tr('Host online', 'অনলাইনে হোস্ট')}
            </button>
            <button type="button" class="btn" onClick={() => c.createLobby('lan')}>
              <Icon name="wifi" size={17} />
              {tr('Host local Wi-Fi', 'লোকাল ওয়াই-ফাই')}
            </button>
          </div>

          <form class="field" onSubmit={submitJoin} noValidate>
            <label class="label" for="join-code">
              {tr('Or join with a room code', 'অথবা রুম কোড দিয়ে যোগ দিন')}
            </label>
            <div class="join-row">
              <input
                id="join-code"
                class="input input-code"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellcheck={false}
                maxLength={8}
                placeholder="K7P2QX"
                value={joinCode}
                aria-invalid={joinError ? 'true' : 'false'}
                aria-describedby={joinError ? 'join-error' : undefined}
                onInput={(e) => {
                  setJoinCode((e.target as HTMLInputElement).value.toUpperCase());
                  if (joinError) setJoinError('');
                }}
              />
              <button type="submit" class="btn btn-seal">
                <Icon name="link" size={17} />
                {tr('Join', 'যোগ দিন')}
              </button>
            </div>
            {joinError && (
              <p id="join-error" role="alert" style={{ color: 'var(--vermilion-deep)', 'font-size': '0.86rem' }}>
                {joinError}
              </p>
            )}
          </form>
        </section>
      </section>

      <section class="home-lower">
        <section class="panel unfurl d1" aria-labelledby="friends-title">
          <div class="panel-head">
            <h2 id="friends-title" style={{ 'font-size': '1.5rem' }}>
              {tr('Friends at the ghat', 'ঘাটে বন্ধুরা')}
            </h2>
            <span class="chip chip-river">
              {c.friends.filter((f) => f.status === 'online').length} {tr('free', 'খালি')}
            </span>
          </div>
          {c.friends.length === 0 ? (
            <p class="friend-empty">
              {tr('No one on your list yet. Host a room and share the code to bring friends aboard.', 'তালিকায় এখনো কেউ নেই। রুম খুলে কোড শেয়ার করলে বন্ধুরা যোগ দেবে।')}
            </p>
          ) : (
            <ul class="friend-list">
              {c.friends.map((f) => (
                <li class="friend" key={f.id}>
                  <Medallion name={f.name} avatarKey={f.id} size={34} />
                  <div style={{ 'min-width': 0 }}>
                    <div class="friend-name">{f.name}</div>
                    <div class="friend-meta">
                      <span class={`dot ${f.status}`} aria-hidden="true" />
                      <span>
                        {f.status === 'online'
                          ? tr('At the ghat', 'ঘাটে আছে')
                          : f.status === 'in_game'
                            ? tr('In a hand', 'খেলায় ব্যস্ত')
                            : tr('Away', 'অনুপস্থিত')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{f.rating}</span>
                    </div>
                  </div>
                  {f.status === 'online' ? (
                    <button
                      type="button"
                      class="btn btn-sm"
                      onClick={() =>
                        notify(pick(c.lang, `Invite sent to ${f.name}.`, `${f.name}-কে নিমন্ত্রণ পাঠানো হয়েছে।`))
                      }
                    >
                      {tr('Invite', 'ডাকুন')}
                    </button>
                  ) : (
                    <span class="chip">{f.status === 'in_game' ? tr('Busy', 'ব্যস্ত') : tr('Away', 'দূরে')}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section class="panel unfurl d2" aria-labelledby="how-title">
          <div class="panel-head">
            <h2 id="how-title" style={{ 'font-size': '1.5rem' }}>
              {tr('How a hand runs', 'এক হাত যেভাবে চলে')}
            </h2>
          </div>
          <ol class="how-list">
            {howSteps.map(([title, body], i) => (
              <li key={i}>
                <span class="how-n" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>
                  <strong>{title}</strong> {body}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section class="panel panel-settings unfurl d3" aria-labelledby="settings-title">
          <div class="panel-head">
            <h2 id="settings-title" style={{ 'font-size': '1.5rem' }}>
              {tr('Table settings', 'টেবিলের সেটিংস')}
            </h2>
          </div>
          <span class="label" id="lang-label">
            {tr('Table language', 'টেবিলের ভাষা')}
          </span>
          <div class="lang-seg" role="group" aria-labelledby="lang-label">
            <button type="button" aria-pressed={c.lang === 'en'} onClick={() => c.lang !== 'en' && c.toggleLang()}>
              English
            </button>
            <button type="button" aria-pressed={c.lang === 'bn'} onClick={() => c.lang !== 'bn' && c.toggleLang()}>
              বাংলা
            </button>
          </div>

          <div style={{ height: '16px' }} />
          <span class="label">{tr('Sound, touch & deck', 'শব্দ, স্পর্শ ও ডেক')}</span>
          <div class="settings-grid" style={{ 'margin-top': '8px' }}>
            <button type="button" class="setting" aria-pressed={c.soundOn} onClick={c.toggleSound}>
              <span style={{ display: 'inline-flex', 'align-items': 'center', gap: '8px' }}>
                <Icon name={c.soundOn ? 'sound' : 'mute'} size={16} />
                {tr('Sound', 'শব্দ')}
              </span>
              <span class="state">{c.soundOn ? tr('On', 'চালু') : tr('Off', 'বন্ধ')}</span>
            </button>
            <button type="button" class="setting" aria-pressed={c.vibrateOn} onClick={c.toggleVibrate}>
              <span style={{ display: 'inline-flex', 'align-items': 'center', gap: '8px' }}>
                <Icon name="vibrate" size={16} />
                {tr('Vibrate', 'কম্পন')}
              </span>
              <span class="state">{c.vibrateOn ? tr('On', 'চালু') : tr('Off', 'বন্ধ')}</span>
            </button>
            <button
              type="button"
              class="setting"
              aria-pressed={c.fourColor}
              onClick={c.toggleFourColor}
              style={{ 'grid-column': '1 / -1' }}
            >
              <span style={{ display: 'inline-flex', 'align-items': 'center', gap: '8px' }}>
                <Icon name="cards" size={16} />
                {tr('Four-colour deck', 'চার রঙের ডেক')}
              </span>
              <span class="state">{c.fourColor ? tr('On', 'চালু') : tr('Off', 'বন্ধ')}</span>
            </button>
          </div>
        </section>
      </section>

      <footer class="home-foot">
        <span>{tr('Serverless rooms · no account · plays on 2G', 'সার্ভারহীন রুম · অ্যাকাউন্ট লাগে না · ২জি-তেও চলে')}</span>
        <span>{tr('Evenings on the Hooghly', 'হুগলির সন্ধ্যা')}</span>
      </footer>
    </main>
  );
}

// __APPEND_LOBBY__

/* ------------------------------------------------------------------ */
/*  Lobby                                                              */
/* ------------------------------------------------------------------ */

function ToggleRule(props: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div class="rule-row">
      <span>{props.label}</span>
      <button
        type="button"
        role="switch"
        class="switch"
        aria-checked={props.checked}
        aria-label={props.label}
        onClick={() => props.onChange(!props.checked)}
      />
    </div>
  );
}

function SelectRule<T extends string | number>(props: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div class="rule-row">
      <span>{props.label}</span>
      <select
        class="input"
        aria-label={props.label}
        value={String(props.value)}
        onChange={(e) => {
          const raw = (e.target as HTMLSelectElement).value;
          const match = props.options.find(([v]) => String(v) === raw);
          if (match) props.onChange(match[0]);
        }}
      >
        {props.options.map(([v, l]) => (
          <option key={String(v)} value={String(v)}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

function LobbyScreen({ c, notify }: { c: Ctrl; notify: (msg: string) => void }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  const seats = useMemo(() => [...c.seats].sort((a, b) => a.seat - b.seat), [c.seats]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(c.roomCode);
      notify(tr(`Room code ${c.roomCode} copied.`, `রুম কোড ${c.roomCode} কপি হয়েছে।`));
    } catch {
      notify(tr(`Copy failed — share this code by hand: ${c.roomCode}`, `কপি হয়নি — কোডটি নিজে শেয়ার করুন: ${c.roomCode}`));
    }
  };

  const modeLabel =
    c.mode === 'lan'
      ? tr('Local Wi-Fi table', 'লোকাল ওয়াই-ফাই টেবিল')
      : c.mode === 'online'
        ? tr('Online table', 'অনলাইন টেবিল')
        : tr('Bots table', 'বট টেবিল');

  return (
    <main class="lobby">
      <div class="lobby-top unfurl">
        <div>
          <h1 class="lobby-title">
            {tr('Settle round the', 'টেবিলের চারপাশে')} <em>{tr('chart table.', 'আসন নিন।')}</em>
          </h1>
          <p style={{ color: 'var(--ink-soft)', 'margin-top': '8px', 'max-width': '54ch' }}>
            {tr(
              'Four seats, two partnerships. Take an open berth, settle the house rules, then cast off.',
              'চারটি আসন, দুই জুটি। খালি আসনে বসুন, নিয়ম ঠিক করুন, তারপর খেলা শুরু।'
            )}
          </p>
        </div>

        <div class="room-plate" aria-label={tr('Room code', 'রুম কোড')}>
          <div>
            <span class="plate-label">{tr('Room code', 'রুম কোড')}</span>
            <span class="plate-code" style={{ 'user-select': 'all' }}>
              {c.roomCode || '——————'}
            </span>
          </div>
          <button
            type="button"
            class="btn btn-sm"
            onClick={copyCode}
            disabled={!c.roomCode}
            aria-label={tr('Copy room code', 'রুম কোড কপি করুন')}
          >
            <Icon name="copy" size={16} />
            {tr('Copy', 'কপি')}
          </button>
        </div>
      </div>

      <div class="lobby-grid">
        <section class="panel unfurl d1" aria-labelledby="seats-title">
          <div class="panel-head">
            <h2 id="seats-title" style={{ 'font-size': '1.6rem' }}>
              {tr('Seats at the table', 'টেবিলের আসন')}
            </h2>
            <div class="action-group">
              <span class="chip chip-brass">{modeLabel}</span>
              <button
                type="button"
                class="btn btn-sm"
                aria-pressed={c.locked}
                onClick={() => {
                  c.setLocked(!c.locked);
                  notify(
                    !c.locked
                      ? tr('Table locked — new players cannot take a seat.', 'টেবিল লক হয়েছে — নতুন খেলোয়াড় আসন নিতে পারবে না।')
                      : tr('Table unlocked — friends can join again.', 'টেবিল খুলে দেওয়া হয়েছে — বন্ধুরা আবার যোগ দিতে পারবে।')
                  );
                }}
              >
                <Icon name={c.locked ? 'lock' : 'unlock'} size={16} />
                {c.locked ? tr('Locked', 'লক') : tr('Open table', 'খোলা')}
              </button>
            </div>
          </div>

          <div class="table-plan">
            <svg class="plan-centre" viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3">
              <circle cx="40" cy="40" r="34" />
              <circle cx="40" cy="40" r="26" />
              <path d="M40 6v8M40 66v8M6 40h8M66 40h8" />
              <path d="M52 28l-7 17-17 7 7-17z" fill="currentColor" stroke="none" />
            </svg>

            {seats.map((s) => {
              const isMe = s.seat === c.mySeat;
              const canMove = !isMe && (s.isBot || !s.connected);
              const tags = [
                isMe ? <span class="tag tag-me">{tr('You', 'আপনি')}</span> : null,
                s.isHost ? <span class="tag tag-host">{tr('Host', 'হোস্ট')}</span> : null,
                s.isBot && !isMe ? <span class="tag tag-bot">{tr('Bot', 'বট')}</span> : null,
                !s.connected ? <span class="tag">{tr('Disconnected', 'বিচ্ছিন্ন')}</span> : null
              ];
              return (
                <button
                  key={s.seat}
                  type="button"
                  class={`seat-slip${isMe ? ' is-me' : ''}${!isMe && !s.isBot && !s.connected ? ' is-empty' : ''}`}
                  disabled={!canMove && !isMe}
                  aria-current={isMe ? 'true' : undefined}
                  aria-label={
                    isMe
                      ? tr(`Seat ${s.seat + 1}, your seat, ${s.name}`, `আসন ${s.seat + 1}, আপনার আসন, ${s.name}`)
                      : canMove
                        ? tr(`Move to seat ${s.seat + 1}, ${s.isBot ? 'bot seat' : 'open seat'}`, `আসন ${s.seat + 1}-এ যান, ${s.isBot ? 'বট আসন' : 'খালি আসন'}`)
                        : tr(`Seat ${s.seat + 1}, taken by ${s.name}`, `আসন ${s.seat + 1}, ${s.name}-এর দখলে`)
                  }
                  onClick={() => {
                    if (canMove) {
                      c.moveToSeat(s.seat);
                      notify(pick(c.lang, `You moved to seat ${s.seat + 1}.`, `আপনি ${s.seat + 1} নম্বর আসনে গেলেন।`));
                    }
                  }}
                >
                  <Medallion name={s.name} avatarKey={s.avatarKey} size={44} />
                  <span style={{ 'min-width': 0 }}>
                    <span class="seat-name">{isMe ? c.nickname.trim() || s.name : s.name}</span>
                    <span class="seat-meta">
                      <span>{tr('Seat', 'আসন')} {s.seat + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{s.handle}</span>
                    </span>
                    <span class="seat-tags">
                      {tags}
                      {canMove && <span class="tag">{tr('Move here', 'এখানে বসুন')}</span>}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <p class="lobby-note">
            <Icon name="info" size={16} />
            <span>
              {c.locked
                ? tr('The table is locked. Unlock it before sharing the room code with new players.', 'টেবিল লক আছে। নতুন খেলোয়াড়দের কোড শেয়ার করার আগে আনলক করুন।')
                : tr('Partners sit opposite each other: seats 1 and 3 against seats 2 and 4. Tap a bot or open seat to switch berths.', 'সঙ্গীরা আড়াআড়ি আসনে বসে: আসন ১ ও ৩ বনাম আসন ২ ও ৪। বট বা খালি আসনে ট্যাপ করে জায়গা বদলান।')}
            </span>
          </p>
        </section>

        <section class="panel rules-panel unfurl d2" aria-labelledby="rules-title">
          <div class="panel-head">
            <h2 id="rules-title" style={{ 'font-size': '1.6rem' }}>
              {tr('House rules', 'ঘরের নিয়ম')}
            </h2>
            <span class="chip">{tr('Applies to the next deal', 'পরের হাত থেকে কার্যকর')}</span>
          </div>

          <div class="rules-list">
            <SelectRule<GameRules['direction']>
              label={tr('Play direction', 'খেলার দিক')}
              value={c.rules.direction}
              options={[
                ['CCW', tr('Anti-clockwise', 'ঘড়ির উল্টো')],
                ['CW', tr('Clockwise', 'ঘড়ির দিকে')]
              ]}
              onChange={(v) => c.updateRules({ direction: v })}
            />
            <SelectRule<GameRules['minBid']>
              label={tr('Opening bid', 'প্রথম ডাক')}
              value={c.rules.minBid}
              options={[
                [15, '15'],
                [16, '16']
              ]}
              onChange={(v) => c.updateRules({ minBid: v })}
            />
            <SelectRule<GameRules['matchTargetScore']>
              label={tr('Match target', 'ম্যাচের লক্ষ্য')}
              value={c.rules.matchTargetScore}
              options={[
                [3, '3'],
                [6, '6'],
                [9, '9'],
                [12, '12'],
                [15, '15']
              ]}
              onChange={(v) => c.updateRules({ matchTargetScore: v })}
            />
            <SelectRule<GameRules['turnTimerSeconds']>
              label={tr('Turn timer', 'পালার সময়')}
              value={c.rules.turnTimerSeconds}
              options={[
                [0, tr('No timer', 'সময়সীমা নেই')],
                [20, '20s'],
                [30, '30s'],
                [45, '45s']
              ]}
              onChange={(v) => c.updateRules({ turnTimerSeconds: v })}
            />
            <SelectRule<GameRules['allPassAction']>
              label={tr('If everyone passes', 'সবাই পাশ করলে')}
              value={c.rules.allPassAction}
              options={[
                ['REDEAL', tr('Redeal', 'নতুন হাত')],
                ['FORCED_DEALER_MIN_BID', tr('Dealer bids minimum', 'ডিলার ন্যূনতম ডাক')]
              ]}
              onChange={(v) => c.updateRules({ allPassAction: v })}
            />
            <SelectRule<GameRules['pairTiming']>
              label={tr('Declare a pair', 'জোড়া ঘোষণা')}
              value={c.rules.pairTiming}
              options={[
                ['AFTER_TEAM_TRICK_WIN', tr('After a trick win', 'কৌশল জেতার পরে')],
                ['ANY_TIME_AFTER_REVEAL', tr('Any time after reveal', 'তুরুপ খোলার পরে যখনই')]
              ]}
              onChange={(v) => c.updateRules({ pairTiming: v })}
            />
            <ToggleRule label={tr('Last trick bonus', 'শেষ কৌশলে বোনাস')} checked={c.rules.lastTrickBonus} onChange={(v) => c.updateRules({ lastTrickBonus: v })} />
            <ToggleRule label={tr('Double & redouble', 'ডাবল ও রিডাবল')} checked={c.rules.allowDoubleRedouble} onChange={(v) => c.updateRules({ allowDoubleRedouble: v })} />
            <ToggleRule label={tr('Auto-double bids of 21+', '২১+ ডাকে অটো-ডাবল')} checked={c.rules.autoDoubleHighBid} onChange={(v) => c.updateRules({ autoDoubleHighBid: v })} />
            <ToggleRule label={tr('Single hand', 'সিঙ্গেল হ্যান্ড')} checked={c.rules.allowSingleHand} onChange={(v) => c.updateRules({ allowSingleHand: v })} />
            <ToggleRule label={tr('Seventh-card trump', 'সপ্তম কার্ডে তুরুপ')} checked={c.rules.allowSeventhCardTrump} onChange={(v) => c.updateRules({ allowSeventhCardTrump: v })} />
            <ToggleRule label={tr('Redeal on four jacks', 'চার জ্যাকেই নতুন হাত')} checked={c.rules.redealFourJacks} onChange={(v) => c.updateRules({ redealFourJacks: v })} />
            <ToggleRule label={tr('Redeal on pointless hand', 'পয়েন্টহীন হাতে নতুন হাত')} checked={c.rules.redealZeroPointInitialHand} onChange={(v) => c.updateRules({ redealZeroPointInitialHand: v })} />
            <ToggleRule label={tr('Redeal if bidder has no trump', 'তুরুপহীন ডাকে নতুন হাত')} checked={c.rules.redealBidderNoTrump} onChange={(v) => c.updateRules({ redealBidderNoTrump: v })} />
            <ToggleRule label={tr('Reveal when void', 'রং না থাকলে তুরুপ খুলুন')} checked={c.rules.mustRevealWhenVoid} onChange={(v) => c.updateRules({ mustRevealWhenVoid: v })} />
            <ToggleRule label={tr('Must overtrump', 'বড় তুরুপ দিতে হবে')} checked={c.rules.mustOvertrump} onChange={(v) => c.updateRules({ mustOvertrump: v })} />
            <ToggleRule label={tr('Voice chat', 'ভয়েস চ্যাট')} checked={c.rules.voiceAllowed} onChange={(v) => c.updateRules({ voiceAllowed: v })} />
          </div>
        </section>
      </div>

      <div class="lobby-foot unfurl d2">
        <p class="hint">
          {tr('Only the host can start the deal. Everyone else sees the table turn when the first card is led.', 'শুধু হোস্ট খেলা শুরু করতে পারেন। শুরু হলেই সবার টেবিলে কার্ড নামতে শুরু করবে।')}
        </p>
        <div class="actions">
          <button type="button" class="btn btn-ghost" onClick={c.leaveToHome}>
            <Icon name="exit" size={17} />
            {tr('Leave lobby', 'লবি ছাড়ুন')}
          </button>
          <button type="button" class="btn btn-primary btn-lg" onClick={c.startMatchFromLobby}>
            <Icon name="play" size={18} />
            {tr('Start the match', 'ম্যাচ শুরু করুন')}
          </button>
        </div>
      </div>
    </main>
  );
}

// __APPEND_TABLE__

/* ------------------------------------------------------------------ */
/*  Table: seat pods                                                   */
/* ------------------------------------------------------------------ */

function shortName(name: string): string {
  const clean = name.replace(/\s*\(Bot\)\s*/i, '').trim();
  return clean.split(/\s+/)[0] || clean || '—';
}

function Pod({ c, seat, pos }: { c: Ctrl; seat: Seat; pos: 'north' | 'west' | 'east' | 'south' }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  const hand = c.view?.hand;
  const profile = c.seats.find((s) => s.seat === seat);
  if (!hand || !profile) return null;
  const isMe = seat === c.mySeat;
  const name = isMe ? c.nickname.trim() || profile.name : profile.name;
  const active =
    hand.turnSeat === seat &&
    hand.phase !== 'HAND_OVER' &&
    hand.phase !== 'MATCH_OVER' &&
    hand.phase !== 'WAITING_DEAL';
  const speech = c.activeSpeech[seat];
  const team = c.teamOfSeat(seat);
  const bidder = hand.highestBidder === seat && (hand.highestBid ?? 0) > 0;

  return (
    <div
      class={`pod ${pos}${active ? ' is-turn' : ''}${hand.dealer === seat ? ' is-dealer' : ''}${bidder ? ' is-bidder' : ''}`}
      aria-label={tr(`${name}, team ${team + 1}, ${hand.cardCounts[seat]} cards`, `${name}, দল ${team + 1}, ${hand.cardCounts[seat]}টি কার্ড`)}
    >
      <div class="pod-main">
        <Medallion name={name} avatarKey={profile.avatarKey} />
        <div class="pod-info">
          <div class="pod-name">
            <span style={{ 'overflow': 'hidden', 'text-overflow': 'ellipsis', 'white-space': 'nowrap' }}>{name}</span>
            {active && <span class="turn-dot" aria-hidden="true" />}
          </div>
          <div class="pod-sub">
            <span>
              {tr('Team', 'দল')} {team + 1}
            </span>
            <span class="mini-cards">
              <Icon name="cards" size={13} />
              {hand.cardCounts[seat]}
            </span>
            {bidder && <span class="bid-flag">{tr('Bid', 'ডাক')} {hand.highestBid}</span>}
            {hand.singleHandSeat === seat && <span class="bid-flag">{tr('Single', 'সিঙ্গেল')}</span>}
            {hand.pairDeclaredBySeat === seat && <span class="bid-flag">{tr('Pair', 'জোড়া')}</span>}
            {isMe && <span>{tr('You', 'আপনি')}</span>}
          </div>
        </div>
      </div>
      {speech && (
        <span class="speech" role="status">
          {speech}
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Table: trick arena                                                 */
/* ------------------------------------------------------------------ */

function TrickZone({ c }: { c: Ctrl }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  const hand = c.view?.hand;
  if (!hand) return null;
  const trick = hand.currentTrick;
  const playMap = new Map<Seat, Card>();
  if (trick) for (const p of trick.plays) playMap.set(p.seat, p.card);
  const plays = trick ? trick.plays.length : 0;
  const trickNo = Math.min(hand.completedTricks.length + 1, 8);
  const trickPoints = trick ? trick.plays.reduce((sum, p) => sum + c.pointsOf(p.card), 0) : 0;
  const turnName = c.seatLabel(hand.turnSeat);
  const slots: { seat: Seat; pos: 'n' | 'w' | 'e' | 's' }[] = [
    { seat: c.partnerSeat, pos: 'n' },
    { seat: c.leftSeat, pos: 'w' },
    { seat: c.rightSeat, pos: 'e' },
    { seat: c.mySeat, pos: 's' }
  ];

  let message = '';
  if (hand.phase === 'WAITING_DEAL') message = tr('Dealing the cards…', 'কার্ড বাঁটছি…');
  else if (hand.phase === 'BIDDING') message = c.isMyTurn ? tr('Place your bid in the bar below.', 'নিচের বার থেকে ডাক দিন।') : tr(`Waiting for ${turnName} to bid.`, `${turnName} ডাক দিচ্ছেন।`);
  else if (hand.phase === 'CHOOSE_TRUMP') message = c.isMyTurn ? tr('Name your trump in the bar below.', 'নিচের বার থেকে তুরুপ ঠিক করুন।') : tr(`Waiting for ${turnName} to name trump.`, `${turnName} তুরুপ ঠিক করছেন।`);
  else if (hand.phase === 'DOUBLE_REDOUBLE') message = c.isMyTurn ? tr('Double, redouble, or play on.', 'ডাবল, রিডাবল, নাকি খেলা শুরু।') : tr(`Waiting for ${turnName} to double or pass.`, `${turnName} ডাবল না পাশ করছেন।`);
  else if (hand.phase === 'PLAYING' && plays === 0) message = c.isMyTurn ? tr('Your lead — play a card from your hand.', 'আপনার পালা — হাত থেকে একটি কার্ড নামান।') : tr(`Waiting for ${turnName} to lead.`, `${turnName} কার্ড নামাচ্ছেন।`);
  else if (hand.phase === 'PLAYING') message = c.isMyTurn ? tr('Your turn — follow suit if you can.', 'আপনার পালা — পারলে রং মিলিয়ে খেলুন।') : tr(`Waiting for ${turnName}.`, `${turnName} ভাবছেন।`);
  else if (hand.phase === 'HAND_OVER') message = tr('Hand complete.', 'হাত শেষ।');
  else if (hand.phase === 'MATCH_OVER') message = tr('Match complete.', 'ম্যাচ শেষ।');

  return (
    <div class="trick-zone">
      <div class="trick-meta">
        <span class="chip chip-river">
          {tr('Trick', 'কৌশল')} {trickNo} / 8
        </span>
        {trick && trick.ledSuit && plays > 0 && (
          <span class="chip">
            {tr('Led', 'রং')} <SuitPip suit={trick.ledSuit} /> {pick(c.lang, SUIT_NAME[trick.ledSuit][0], SUIT_NAME[trick.ledSuit][1])}
          </span>
        )}
        {hand.phase === 'PLAYING' && hand.trumpRevealed && hand.visibleTrumpSuit && plays > 0 && (
          <span class="chip chip-brass">{tr('Trump open', 'তুরুপ খোলা')}</span>
        )}
      </div>

      <div class="trick-grid">
        {slots.map(({ seat, pos }) => {
          const card = playMap.get(seat);
          return (
            <div key={pos} class={`slot ${pos}${card ? ' filled' : ''}`}>
              {card && <CardView card={card} size="mini" delay={0} />}
            </div>
          );
        })}
        <div class="slot c">
          <div class="trick-purse" aria-label={plays > 0 ? tr(`${trickPoints} points in this trick`, `এই কৌশলে ${trickPoints} পয়েন্ট`) : tr(`Trick ${trickNo}`, `কৌশল ${trickNo}`)}>
            <b>{plays > 0 ? trickPoints : trickNo}</b>
            <span>{plays > 0 ? tr('points', 'পয়েন্ট') : tr('trick', 'কৌশল')}</span>
          </div>
        </div>
      </div>

      {message && (plays === 0 || hand.phase !== 'PLAYING') && (
        <p class="trick-empty" aria-live="polite">
          {message}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Table: action bar                                                  */
/* ------------------------------------------------------------------ */

function ActionBar({ c }: { c: Ctrl }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  const view = c.view;
  const hand = view?.hand;
  if (!hand) return null;

  const phase = hand.phase;
  const myTurn = c.isMyTurn;
  const turnName = c.seatLabel(hand.turnSeat);
  const mult = hand.doubleLevel;

  let title = '';
  let sub = '';
  let controls: ComponentChildren[] = [];

  if (phase === 'WAITING_DEAL') {
    title = tr('Dealing', 'বাঁটছি');
    sub = tr('Cards are on the way', 'কার্ড আসছে');
    controls = [<p class="action-hint">{tr('The dealer is cutting the deck…', 'ডিলার ডেক কাটছেন…')}</p>];
  } else if (phase === 'BIDDING') {
    title = myTurn ? tr('Your bid', 'আপনার ডাক') : tr('Auction open', 'নিলাম চলছে');
    sub = `${tr('Highest', 'সর্বোচ্চ')} ${hand.highestBid || '—'} · ${tr('min', 'ন্যূনতম')} ${c.rules.minBid}`;
    if (myTurn) {
      const amounts = c.canBidAmounts;
      if (amounts.length === 0) {
        controls.push(<p class="action-hint">{tr('No raise is left for you — pass the bid.', 'আর বাড়ানোর কিছু নেই — পাশ করুন।')}</p>);
      } else {
        controls.push(
          ...amounts.map((n) => (
            <button key={n} type="button" class="bid-btn" onClick={() => c.placeBid(n)} aria-label={tr(`Bid ${n}`, `${n} ডাক`)}>
              {n}
            </button>
          ))
        );
      }
      controls.push(
        <button type="button" class="bid-btn pass" onClick={c.passBid} disabled={!c.canPassBid}>
          {tr('Pass', 'পাশ')}
        </button>
      );
    } else {
      controls.push(<p class="action-hint">{tr(`Waiting for ${turnName} to bid or pass.`, `${turnName} ডাক দেবেন কি পাশ করবেন, অপেক্ষা করুন।`)}</p>);
    }
  } else if (phase === 'CHOOSE_TRUMP') {
    title = myTurn ? tr('Name your trump', 'তুরুপ ডাকুন') : tr('Trump call', 'তুরুপ ডাক');
    sub = myTurn
      ? tr('Pick a suit, or turn the seventh card', 'রং বাছুন, অথবা সপ্তম কার্ড খুলুন')
      : tr(`${turnName} is choosing…`, `${turnName} বাছছেন…`);
    if (myTurn) {
      if (c.canChooseTrump) {
        controls.push(
          ...SUIT_ORDER.map((s) => (
            <button key={s} type="button" class={`suit-btn s-${s}`} onClick={() => c.chooseTrump(s)} aria-label={tr(`Trump: ${SUIT_NAME[s][0]}`, `তুরুপ: ${SUIT_NAME[s][1]}`)}>
              <SuitPip suit={s} />
              {pick(c.lang, SUIT_NAME[s][0], SUIT_NAME[s][1])}
            </button>
          ))
        );
      }
      if (c.canSeventhCard) {
        controls.push(
          <button type="button" class="bid-btn special" onClick={c.chooseSeventhCardTrump}>
            {tr('Turn the seventh card', 'সপ্তম কার্ড খুলুন')}
          </button>
        );
      }
      if (c.canSingleHand) {
        controls.push(
          <button type="button" class="bid-btn special" onClick={() => c.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
            {tr('Call single hand', 'সিঙ্গেল হ্যান্ড ডাকুন')}
          </button>
        );
      }
      if (controls.length === 0) {
        controls.push(<p class="action-hint">{tr('No trump call is open to you.', 'আপনার জন্য কোনো তুরুপের সুযোগ নেই।')}</p>);
      }
    } else {
      controls.push(<p class="action-hint">{tr(`Waiting for ${turnName} to name trump.`, `${turnName} তুরুপ ঠিক করছেন।`)}</p>);
    }
  } else if (phase === 'DOUBLE_REDOUBLE') {
    title = tr('Double or play on', 'ডাবল, নাকি খেলা');
    sub = `${tr('Stakes', 'দাঁড়')} ×${mult}`;
    if (myTurn) {
      if (c.canDouble) {
        controls.push(
          <button type="button" class="bid-btn special" onClick={() => c.dispatch({ type: 'DOUBLE' })}>
            {tr('Double', 'ডাবল')}
          </button>
        );
      }
      if (c.canRedouble) {
        controls.push(
          <button type="button" class="bid-btn special" onClick={() => c.dispatch({ type: 'REDOUBLE' })}>
            {tr('Redouble', 'রিডাবল')}
          </button>
        );
      }
      if (c.canPassDouble) {
        controls.push(
          <button type="button" class="bid-btn pass" onClick={() => c.dispatch({ type: 'PASS_DOUBLE' })}>
            {tr('Play on', 'খেলা শুরু')}
          </button>
        );
      }
      if (c.canPassRedouble) {
        controls.push(
          <button type="button" class="bid-btn pass" onClick={() => c.dispatch({ type: 'PASS_REDOUBLE' })}>
            {tr('Decline redouble', 'রিডাবল নয়')}
          </button>
        );
      }
      if (controls.length === 0) {
        controls.push(<p class="action-hint">{tr('Waiting for the other side to answer.', 'অপর পক্ষের উত্তরের অপেক্ষা।')}</p>);
      }
    } else {
      controls.push(<p class="action-hint">{tr(`Waiting for ${turnName} to double or pass.`, `${turnName} ডাবল করবেন কি পাশ, অপেক্ষা করুন।`)}</p>);
    }
  } else if (phase === 'PLAYING') {
    title = myTurn ? tr('Your play', 'আপনার পালা') : tr('Trick in play', 'কৌশল চলছে');
    sub = myTurn ? tr('Follow suit if you can', 'পারলে রং মিলিয়ে খেলুন') : tr(`${turnName} is thinking`, `${turnName} ভাবছেন`);
    const extras: ComponentChildren[] = [];
    if (c.canRevealTrump) {
      extras.push(
        <button key="reveal" type="button" class="bid-btn special" onClick={c.revealTrump}>
          <Icon name="eye" size={15} /> {tr('Reveal trump', 'তুরুপ খুলুন')}
        </button>
      );
    }
    if (c.canDeclarePair) {
      extras.push(
        <button key="pair" type="button" class="bid-btn special" onClick={c.declarePair}>
          {tr('Declare pair', 'জোড়া ঘোষণা')}
        </button>
      );
    }
    if (c.canSingleHand) {
      extras.push(
        <button key="single" type="button" class="bid-btn special" onClick={() => c.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
          {tr('Call single hand', 'সিঙ্গেল হ্যান্ড')}
        </button>
      );
    }
    controls = extras;
    if (myTurn) {
      controls.push(<p class="action-hint">{tr('Tap a raised card in your hand to play it.', 'হাতের উঁচু করা কার্ডে ট্যাপ করে খেলুন।')}</p>);
    } else if (extras.length === 0) {
      controls.push(<p class="action-hint">{tr(`Waiting for ${turnName} to play.`, `${turnName} কার্ড নামানোর অপেক্ষা।`)}</p>);
    }
  } else if (phase === 'HAND_OVER') {
    title = tr('Hand complete', 'হাত শেষ');
    sub = tr('The result is stamped on the card', 'ফলাফল কার্ডে ছাপা হয়েছে');
    controls = [<p class="action-hint">{tr('Deal the next hand to keep the match moving.', 'ম্যাচ এগোতে পরের হাত বাঁটুন।')}</p>];
  } else if (phase === 'MATCH_OVER') {
    title = tr('Match complete', 'ম্যাচ শেষ');
    sub = tr('Count the game points', 'গেম পয়েন্ট গুনুন');
    controls = [<p class="action-hint">{tr('Order a rematch or leave the table.', 'রিম্যাচ খেলুন অথবা টেবিল ছাড়ুন।')}</p>];
  }

  return (
    <section class="actionbar" aria-label={tr('Turn actions', 'পালার কাজ')}>
      <div class="action-lead">
        <strong aria-live="polite">{title}</strong>
        <span>{sub}</span>
      </div>
      <div class="action-group">{controls}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Table: log, last trick, emotes                                     */
/* ------------------------------------------------------------------ */

const EMOTES: [string, string][] = [
  ['Well played', 'সুন্দর খেলা'],
  ['Good bid', 'ভালো ডাক'],
  ['Hmm…', 'হুম…'],
  ['Your turn', 'আপনার পালা'],
  ['Sorry!', 'দুঃখিত!'],
  ['Bravo!', 'বাহবা!']
];

function TableFoot({ c }: { c: Ctrl }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  const hand = c.view?.hand;
  const logRef = useRef<HTMLOListElement>(null);
  const logCount = c.eventLog.length;
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logCount]);
  if (!hand) return null;
  const last = hand.lastCompletedTrick;

  return (
    <div class="table-foot">
      <section class="foot-card foot-log" aria-labelledby="log-title">
        <h4 id="log-title">{tr('Table log', 'টেবিলের বিবরণ')}</h4>
        {logCount === 0 ? (
          <p class="log-empty">{tr('The log fills as cards are called.', 'কার্ড পড়লেই এখানে লেখা হবে।')}</p>
        ) : (
          <ol class="log" ref={logRef} aria-live="polite">
            {c.eventLog.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ol>
        )}
      </section>

      <section class="foot-card" aria-labelledby="last-title">
        <h4 id="last-title">{tr('Last trick', 'শেষ কৌশল')}</h4>
        {last && last.plays.length > 0 ? (
          <div class="last-trick">
            {last.plays.map((p) => (
              <CardView key={`${p.seat}-${p.card.id}`} card={p.card} size="tiny" label={`${c.seatLabel(p.seat)}: ${p.card.rank}`} />
            ))}
            <span class="lt-pts">
              {last.points} {tr('pts', 'পয়েন্ট')} · {shortName(c.seatLabel(last.winner))}
            </span>
          </div>
        ) : (
          <p class="log-empty">{tr('No trick finished yet.', 'এখনো কোনো কৌশল শেষ হয়নি।')}</p>
        )}
      </section>

      <section class="foot-card" aria-labelledby="emote-title">
        <h4 id="emote-title">{tr('Call across the table', 'টেবিলে ডাক')}</h4>
        <div class="emotes">
          {EMOTES.map(([en, bn]) => (
            <button key={en} type="button" class="emote" onClick={() => c.sendEmote(pick(c.lang, en, bn))}>
              {pick(c.lang, en, bn)}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

// __APPEND_VEIL__

/* ------------------------------------------------------------------ */
/*  Table: result veil (hand over / match over)                        */
/* ------------------------------------------------------------------ */

function redealReasonText(reason: string, lang: LabLang): string {
  switch (reason) {
    case 'ZERO_POINT_INITIAL_HAND':
      return pick(lang, 'Nobody held a point card in the first eight, so the cards go back to the dealer.', 'প্রথম আট কার্ডে কারও হাতে পয়েন্ট কার্ড ছিল না, তাই কার্ড আবার ডিলারের কাছে ফিরল।');
    case 'ALL_PASS':
      return pick(lang, 'Every player passed the bid, so the hand is void.', 'সব খেলোয়াড় পাশ করেছেন, তাই হাতটি বাতিল।');
    case 'FOUR_JACKS':
      return pick(lang, 'One player was dealt all four jacks.', 'একজন খেলোয়াড়ই চারটি জ্যাক পেয়ে গেছেন।');
    case 'BIDDER_NO_TRUMP':
      return pick(lang, 'The winning bidder held no card of any suit to name as trump.', 'ডাক জেতা খেলোয়াড়ের হাতে তুরুপ ঘোষণার মতো কোনো রং ছিল না।');
    case 'SEVENTH_CARD_NO_OTHER_TRUMP_POINT':
      return pick(lang, 'The turned seventh card left no trump point in hand.', 'সপ্তম কার্ড খুলে হাতে তুরুপ পয়েন্ট পাওয়া গেল না।');
    default:
      return reason;
  }
}

type StatItem = { k: string; v: string; small?: string };

function ResultVeil({ c }: { c: Ctrl }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  const view = c.view;
  const hand = view?.hand;
  const open = !!hand && (hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER');
  const primaryRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) primaryRef.current?.focus();
  }, [open, hand?.phase]);

  if (!view || !hand || !open) return null;

  let sealClass = '';
  let sealText = '';
  let title = '';
  let sub = '';
  let stats: StatItem[] = [];
  let primaryLabel = tr('Next hand', 'পরের হাত');
  let primaryAction: () => void = () => c.nextHand();
  let primarySeal: 'primary' | 'seal' = 'primary';

  const myTeam = c.teamOfSeat(c.mySeat);
  const mult = hand.doubleLevel;

  if (hand.phase === 'MATCH_OVER') {
    const won = view.winnerTeam === myTeam;
    const other = myTeam === 0 ? 1 : 0;
    sealClass = won ? '' : 'river';
    sealText = won ? tr('Match won', 'ম্যাচ জয়') : tr('Match lost', 'ম্যাচ হার');
    title = won ? tr('The table is yours.', 'বাজি আপনার।') : tr('The river ran the other way.', 'নদী এবার অন্যদিকে বইল।');
    sub = tr(
      `Team ${(view.winnerTeam ?? 0) + 1} crossed ${view.rules.matchTargetScore} game points first, after ${hand.handNumber} hands.`,
      `দল ${(view.winnerTeam ?? 0) + 1} ${hand.handNumber} হাত শেষে আগে ${view.rules.matchTargetScore} গেম পয়েন্টে পৌঁছেছে।`
    );
    stats = [
      { k: tr('Your team', 'আপনার দল'), v: String(view.teamScores[myTeam]) },
      { k: tr('Opponents', 'প্রতিপক্ষ'), v: String(view.teamScores[other]) },
      { k: tr('Target', 'লক্ষ্য'), v: String(view.rules.matchTargetScore) }
    ];
    primaryLabel = tr('Order a rematch', 'রিম্যাচ খেলুন');
    primaryAction = () => c.rematch();
    primarySeal = 'seal';
  } else if (hand.outcome?.type === 'REDEAL') {
    sealClass = 'brass';
    sealText = tr('Redeal', 'নতুন হাত');
    title = tr('No contract — deal again.', 'ডাক ছাড়াই নতুন হাত।');
    sub = redealReasonText(hand.outcome.reason, c.lang);
    stats = [
      { k: tr('Hand', 'হাত'), v: `#${hand.handNumber}` },
      { k: tr('Dealer', 'ডিলার'), v: shortName(c.seatLabel(hand.dealer)) },
      { k: tr('Target', 'লক্ষ্য'), v: String(view.rules.matchTargetScore) }
    ];
  } else if (hand.outcome?.type === 'SCORED') {
    const o = hand.outcome;
    const biddingIsMine = o.biddingTeam === myTeam;
    const made = o.madeContract;
    const weWon = biddingIsMine ? made : !made;
    sealClass = weWon ? '' : 'river';
    sealText = made ? tr('Contract made', 'শর্ত পূরণ') : tr('Contract broken', 'শর্ত ভাঙা');
    title = made
      ? weWon
        ? tr('You made the contract.', 'আপনি ডাক রক্ষা করেছেন।')
        : tr('The bidding side made it.', 'ডাকদাতা পক্ষ শর্ত পূরণ করেছে।')
      : weWon
        ? tr('You broke the contract.', 'আপনি ডাক ভেঙে দিয়েছেন।')
        : tr('The contract slipped.', 'ডাক রাখা যায়নি।');
    sub = tr(
      `Team ${o.biddingTeam + 1} bid ${hand.highestBid}${mult > 1 ? ` ×${mult}` : ''} and needed ${o.effectiveTarget} points. They took ${o.bidderPoints}; defenders took ${o.defenderPoints}.${o.isSingleHand ? ' Single hand was called.' : ''}`,
      `দল ${o.biddingTeam + 1} ডেকেছিল ${hand.highestBid}${mult > 1 ? ` ×${mult}` : ''}, দরকার ছিল ${o.effectiveTarget} পয়েন্ট। ডাকদাতা পেয়েছে ${o.bidderPoints}, প্রতিপক্ষ ${o.defenderPoints}।${o.isSingleHand ? ' সিঙ্গেল হ্যান্ড ডাকা হয়েছিল।' : ''}`
    );
    stats = [
      { k: tr('Bidding points', 'ডাকদাতার পয়েন্ট'), v: String(o.bidderPoints) },
      { k: tr('Needed', 'লক্ষ্য'), v: String(o.effectiveTarget) },
      {
        k: `${tr('Game points', 'গেম পয়েন্ট')} · ${tr('Team', 'দল')} ${o.biddingTeam + 1}`,
        v: `${o.gamePointsDelta > 0 ? '+' : ''}${o.gamePointsDelta}`
      }
    ];
  }

  return (
    <div class="veil" role="dialog" aria-modal="true" aria-labelledby="result-title" aria-describedby="result-sub">
      <div class="veil-card">
        <div class={`seal-stamp ${sealClass}`} aria-hidden="true">
          {sealText}
        </div>
        <h2 id="result-title" class="veil-title">
          {title}
        </h2>
        <p id="result-sub" class="veil-sub">
          {sub}
        </p>
        {stats.length > 0 && (
          <div class="veil-stats">
            {stats.map((s, i) => (
              <div class="veil-stat" key={i}>
                <span class="k">{s.k}</span>
                <span class="v">{s.v}</span>
              </div>
            ))}
          </div>
        )}
        <div class="veil-actions">
          <button
            ref={primaryRef}
            type="button"
            class={`btn btn-lg ${primarySeal === 'seal' ? 'btn-seal' : 'btn-primary'}`}
            onClick={primaryAction}
          >
            <Icon name="play" size={17} />
            {primaryLabel}
          </button>
          <button type="button" class="btn btn-lg btn-ghost" onClick={c.leaveToHome}>
            <Icon name="exit" size={17} />
            {tr('Leave table', 'টেবিল ছাড়ুন')}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Table screen                                                       */
/* ------------------------------------------------------------------ */

function TableScreen({ c }: { c: Ctrl }) {
  const tr = (en: string, bn: string) => pick(c.lang, en, bn);
  const view = c.view;
  const hand = view?.hand;

  const teamNames = useMemo(() => {
    const build = (team: 0 | 1) =>
      [...c.seats]
        .filter((s) => c.teamOfSeat(s.seat) === team)
        .sort((a, b) => a.seat - b.seat)
        .map((s) => shortName(s.seat === c.mySeat ? c.nickname.trim() || s.name : s.name))
        .join(' + ');
    return [build(0), build(1)] as [string, string];
  }, [c.seats, c.mySeat, c.nickname, c.teamOfSeat]);

  if (!view || !hand) {
    return (
      <main class="table-screen">
        <section class="panel" style={{ 'text-align': 'center', padding: '48px 20px' }}>
          <h1 style={{ 'font-size': 'clamp(2rem, 5vw, 2.8rem)' }}>{tr('Setting the table…', 'টেবিল সাজানো হচ্ছে…')}</h1>
          <p style={{ color: 'var(--ink-soft)', 'margin-top': '10px' }}>
            {tr('The first hand is being dealt. It only takes a moment.', 'প্রথম হাত বাঁটা হচ্ছে। এক মুহূর্তের ব্যাপার।')}
          </p>
          <button type="button" class="btn" style={{ 'margin-top': '18px' }} onClick={c.leaveToHome}>
            <Icon name="exit" size={16} /> {tr('Leave table', 'টেবিল ছাড়ুন')}
          </button>
        </section>
      </main>
    );
  }

  const myTeam = c.teamOfSeat(c.mySeat);
  const phase = hand.phase;
  const mult = hand.doubleLevel;
  const timerOn = c.rules.turnTimerSeconds > 0;
  const timerFraction = timerOn ? Math.max(0, Math.min(1, c.turnSecondsLeft / c.rules.turnTimerSeconds)) : 1;
  const activePhase = phase === 'BIDDING' || phase === 'CHOOSE_TRUMP' || phase === 'DOUBLE_REDOUBLE' || phase === 'PLAYING';
  const urgent = timerOn && activePhase && c.turnSecondsLeft <= 5;
  const modeLabel =
    c.mode === 'lan' ? tr('Local Wi-Fi', 'লোকাল ওয়াই-ফাই') : c.mode === 'online' ? tr('Online', 'অনলাইন') : tr('Bots', 'বট');
  const myTurnToPlay = phase === 'PLAYING' && c.isMyTurn;
  const revealedSuit = hand.visibleTrumpSuit;

  return (
    <main class="table-screen">
      <div class="table-bar unfurl">
        <div class="bar-left">
          <span class="hand-tag">
            {tr('Hand', 'হাত')} <em>#{hand.handNumber}</em>
          </span>
          <span class="chip chip-brass">{modeLabel}</span>
          {c.roomCode && <span class="chip">{tr('Room', 'রুম')} {c.roomCode}</span>}
          <span class="chip">
            {tr('Dealer', 'ডিলার')} {shortName(c.seatLabel(hand.dealer))}
          </span>
          {hand.singleHandSeat !== null && <span class="chip chip-alert">{tr('Single hand', 'সিঙ্গেল হ্যান্ড')}</span>}
        </div>
        <div class="bar-right">
          <span class="chip chip-river">
            {tr('First to', 'আগে')} {c.rules.matchTargetScore} {tr('game points', 'গেম পয়েন্ট')}
          </span>
        </div>
      </div>

      <section class="score-strip unfurl d1" aria-label={tr('Score and contract', 'স্কোর ও ডাক')}>
        <div class="score-cell team-0">
          <span class="k">
            {myTeam === 0 ? tr('Your team', 'আপনার দল') : tr('Opponents', 'প্রতিপক্ষ')} · {teamNames[0]}
          </span>
          <span class="v">
            {view.teamScores[0]} <small>/ {c.rules.matchTargetScore}</small>
          </span>
        </div>
        <div class="score-cell team-1">
          <span class="k">
            {myTeam === 1 ? tr('Your team', 'আপনার দল') : tr('Opponents', 'প্রতিপক্ষ')} · {teamNames[1]}
          </span>
          <span class="v">
            {view.teamScores[1]} <small>/ {c.rules.matchTargetScore}</small>
          </span>
        </div>
        <div class="score-cell">
          <span class="k">{tr('Contract', 'ডাক')}</span>
          <span class="v">
            {(hand.highestBid ?? 0) > 0 ? hand.highestBid : '—'}
            {mult > 1 && <small>×{mult}</small>}
            {(hand.highestBid ?? 0) > 0 && <small>{tr('needs', 'লক্ষ্য')} {hand.effectiveTarget}</small>}
          </span>
        </div>
        <div class="score-cell">
          <span class="k">{tr('Card points', 'কার্ড পয়েন্ট')} · {tr('T1', 'দ১')} / {tr('T2', 'দ২')}</span>
          <span class="v">
            {hand.teamCardPoints[0]} <small>/</small> {hand.teamCardPoints[1]}
          </span>
        </div>
        <div class="score-cell">
          <span class="k">{tr('Trump', 'তুরুপ')}</span>
          <span class="v" style={{ 'font-size': '1rem', 'padding-top': '3px' }}>
            {revealedSuit ? (
              <span class={`trump-badge s-${revealedSuit}`}>
                <SuitPip suit={revealedSuit} />
                {pick(c.lang, SUIT_NAME[revealedSuit][0], SUIT_NAME[revealedSuit][1])}
                {hand.isSeventhCardTrump && <span style={{ 'font-weight': 500 }}>· {tr('7th', '৭ম')}</span>}
                {!hand.trumpRevealed && <span style={{ 'font-weight': 500 }}>· {tr('only you', 'শুধু আপনি')}</span>}
              </span>
            ) : (
              <span class="trump-badge is-hidden">
                <Icon name="lock" size={13} />
                {hand.phase === 'PLAYING' || hand.phase === 'DOUBLE_REDOUBLE'
                  ? tr('Sealed', 'গোপন')
                  : tr('Auction', 'নিলাম')}
              </span>
            )}
          </span>
        </div>
        {timerOn && (
          <div class={`score-cell timer-cell${urgent ? ' urgent' : ''}`}>
            <span class="k">{tr('Turn clock', 'পালার ঘড়ি')}</span>
            <div class="timer-row">
              <Icon name="clock" size={19} />
              <span class="v" aria-live="off">
                {activePhase ? Math.max(0, c.turnSecondsLeft) : '—'}
                <small style={{ 'font-size': '0.7rem', 'font-family': 'var(--mono)' }}>s</small>
              </span>
            </div>
            <div class="timer-track" aria-hidden="true">
              <span class="timer-fill" style={{ transform: `scaleX(${activePhase ? timerFraction : 0})` }} />
            </div>
          </div>
        )}
      </section>

      <section class={`arena unfurl d1${activePhase && c.isMyTurn ? ' is-mine' : ''}`} aria-label={tr('Card table', 'তাসের টেবিল')}>
        <svg class="arena-watermark" viewBox="0 0 460 260" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2">
          <path d="M-10 190 C 90 160, 150 120, 230 100 S 360 60, 470 10" stroke-opacity="0.9" />
          <path d="M-10 232 C 100 200, 170 162, 250 140 S 380 100, 470 50" stroke-opacity="0.55" />
          <path d="M-10 212 C 95 180, 160 140, 240 120 S 370 80, 470 30" stroke-opacity="0.8" stroke-dasharray="8 8" />
          <circle cx="230" cy="130" r="46" stroke-opacity="0.5" />
          <circle cx="230" cy="130" r="30" stroke-opacity="0.35" />
          <path d="M230 84v-14M230 176v14M184 130h-14M276 130h14" stroke-opacity="0.6" />
        </svg>
        <Pod c={c} seat={c.partnerSeat} pos="north" />
        <Pod c={c} seat={c.leftSeat} pos="west" />
        <Pod c={c} seat={c.rightSeat} pos="east" />
        <Pod c={c} seat={c.mySeat} pos="south" />
        <TrickZone c={c} />
      </section>

      <div class="hand-dock">
        <div class="hand-rail" role="group" aria-label={tr('Your hand', 'আপনার হাত')}>
          {c.sortedHand.length === 0 ? (
            <p class="hand-empty">
              {phase === 'PLAYING'
                ? tr('Your hand is empty — all eight cards are on the table.', 'হাত খালি — আটটি কার্ডই টেবিলে।')
                : tr('No cards dealt yet.', 'এখনো কার্ড পাওনি।')}
            </p>
          ) : (
            <div class="hand-strip">
              {c.sortedHand.map((card, i) => {
                const playable = myTurnToPlay && c.legalPlayableIds.has(card.id);
                const dim = myTurnToPlay && !c.legalPlayableIds.has(card.id);
                return (
                  <CardView
                    key={card.id}
                    card={card}
                    size="hand"
                    points={c.pointsOf(card)}
                    playable={playable}
                    dim={dim}
                    delay={i * 28}
                    onClick={playable ? () => c.playCard(card.id) : undefined}
                  />
                );
              })}
            </div>
          )}
        </div>
        <div class="hand-caption">
          <span>
            {tr('Your hand', 'আপনার হাত')} · {c.sortedHand.length} {tr('cards', 'কার্ড')}
          </span>
          {myTurnToPlay && <span>· {tr('Raised cards are legal plays', 'উঁচু কার্ডগুলোই বৈধ')}</span>}
          {hand.isSeventhCardTrump && hand.myHiddenSeventhCardId && (
            <span class="chip chip-brass">{tr('Seventh card sets trump', 'সপ্তম কার্ডই তুরুপ')}</span>
          )}
        </div>
      </div>

      <ActionBar c={c} />
      <TableFoot c={c} />
      <ResultVeil c={c} />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  Root                                                               */
/* ------------------------------------------------------------------ */

function VariantApp() {
  const c = useGameController();
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (toast) setToast(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.screen]);

  return (
    <div class={c.fourColor ? 'four-color' : ''} lang={c.lang === 'bn' ? 'bn' : 'en'}>
      <ChartLayer />
      <div class="neatline" aria-hidden="true" />
      <div class="shell">
        <TopBar c={c} />
        {c.screen === 'home' && <HomeScreen c={c} notify={notify} />}
        {c.screen === 'lobby' && <LobbyScreen c={c} notify={notify} />}
        {c.screen === 'table' && <TableScreen c={c} />}
      </div>
      {toast && (
        <div class="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
