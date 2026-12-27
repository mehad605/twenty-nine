import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Card, Seat, Suit } from '@twenty9/engine';
import { useGameController, type LabLang } from '@lab/shared/useGameController';

const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];

const SUIT_LABEL: Record<Suit, { en: string; bn: string; char: string }> = {
  S: { en: 'Spades', bn: 'ইস্কাপন', char: '♠' },
  H: { en: 'Hearts', bn: 'হরতন', char: '♥' },
  D: { en: 'Diamonds', bn: 'রুইতন', char: '♦' },
  C: { en: 'Clubs', bn: 'চিড়িতন', char: '♣' }
};

const AVATAR_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const;

const EMOTES = [
  { id: 'e1', en: 'Well played', bn: 'দারুণ খেলেছেন' },
  { id: 'e2', en: 'Nice trump', bn: 'চমৎকার ট্রাম্প' },
  { id: 'e3', en: 'Double it', bn: 'ডাবল করুন' },
  { id: 'e4', en: 'Your lead', bn: 'আপনার চাল' },
  { id: 'e5', en: 'Good luck', bn: 'শুভকামনা' },
  { id: 'e6', en: 'Oops', bn: 'উফ্!' }
] as const;

const COPY: Record<LabLang, Record<string, string>> = {
  en: {
    edition: 'NO. 04 · NORDIC PAPER & INK',
    subtitle: 'Four-player partnership trick-taking. Precision bidding, concealed trump, twenty-eight points plus last trick.',
    mastheadTitle: 'Twenty-Nine',
    nickname: 'Player Name',
    avatar: 'Monogram',
    playBots: 'Play vs Bots',
    playBotsSub: 'Instant offline solo match',
    hostOnline: 'Host Online Room',
    hostOnlineSub: 'Shareable room code & lobby',
    hostWifi: 'Host Local Wi-Fi',
    hostWifiSub: 'Same-network tabletop session',
    joinCode: 'Join with Code',
    joinCodeSub: 'Enter an active room code',
    join: 'Join',
    codePlaceholder: 'DHK-29A-74K',
    friends: 'Friends',
    online: 'Online',
    inGame: 'In Game',
    offline: 'Offline',
    invite: 'Invite',
    howToPlay: 'How to Play',
    settings: 'Settings',
    commands: 'Commands',
    backHome: 'Home',
    copyCode: 'Copy',
    copied: 'Copied',
    lockRoom: 'Lock',
    locked: 'Locked',
    startMatch: 'Start Match',
    seat: 'Seat',
    teamA: 'Team A',
    teamB: 'Team B',
    yourSeat: 'Your Seat',
    moveHere: 'Take Seat',
    rulesSpec: 'Match Specification',
    bidding: 'Bidding',
    chooseTrump: 'Choose Trump',
    doubleRedouble: 'Double / Redouble',
    playing: 'Playing',
    handOver: 'Hand Complete',
    matchOver: 'Match Complete',
    waitingDeal: 'Dealing',
    pass: 'Pass',
    bid: 'Bid',
    trump: 'Trump',
    hidden: 'Hidden',
    seventhCard: '7th Card',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare K+Q',
    double: 'Double ×2',
    redouble: 'Redouble ×4',
    singleHand: 'Single Hand',
    lastTrick: 'Last Trick',
    activityLog: 'Ledger',
    emotes: 'Calls',
    leave: 'Leave',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    close: 'Close',
    sound: 'Sound Effects',
    vibrate: 'Haptics',
    fourColor: 'Four-Color Suits',
    language: 'Language',
    bidHistory: 'Bid History',
    events: 'Events',
    madeContract: 'Contract Made',
    failedContract: 'Contract Failed',
    redeal: 'Hand Redealt',
    target: 'Target',
    bidderPts: 'Bidder Pts',
    defenderPts: 'Defender Pts',
    mult: 'Stake',
    delta: 'Score Delta',
    yourTurnLead: 'Your turn — play any legal card',
    waitingFor: 'Waiting for',
    noTrickYet: 'No completed trick yet'
  },
  bn: {
    edition: 'নং ০৪ · নর্ডিক পেপার অ্যান্ড ইঙ্ক',
    subtitle: 'চারজনের জুটির তাস খেলা। নির্ভুল বিডিং, গোপন ট্রাম্প, আটাশ পয়েন্ট এবং শেষ চাল।',
    mastheadTitle: 'টোয়েন্টি-নাইন',
    nickname: 'খেলোয়াড়ের নাম',
    avatar: 'মনোগ্রাম',
    playBots: 'বটের সাথে খেলুন',
    playBotsSub: 'তাৎক্ষণিক একক ম্যাচ শুরু করুন',
    hostOnline: 'অনলাইন রুম তৈরি',
    hostOnlineSub: 'শেয়ারযোগ্য রুম কোড ও লবি',
    hostWifi: 'লোকাল ওয়াই-ফাই',
    hostWifiSub: 'একই নেটওয়ার্কে স্থানীয় খেলা',
    joinCode: 'কোড দিয়ে যোগ দিন',
    joinCodeSub: 'সক্রিয় রুম কোড লিখুন',
    join: 'যোগ দিন',
    codePlaceholder: 'DHK-29A-74K',
    friends: 'বন্ধুরা',
    online: 'অনলাইন',
    inGame: 'খেলছেন',
    offline: 'অফলাইন',
    invite: 'আমন্ত্রণ',
    howToPlay: 'খেলার নিয়ম',
    settings: 'সেটিংস',
    commands: 'নির্দেশনা',
    backHome: 'হোম',
    copyCode: 'কপি',
    copied: 'কপি হয়েছে',
    lockRoom: 'লক',
    locked: 'লকড',
    startMatch: 'ম্যাচ শুরু',
    seat: 'আসন',
    teamA: 'দল এ',
    teamB: 'দল বি',
    yourSeat: 'আপনার আসন',
    moveHere: 'বসুন',
    rulesSpec: 'ম্যাচ নিয়মাবলি',
    bidding: 'বিডিং',
    chooseTrump: 'ট্রাম্প বাছুন',
    doubleRedouble: 'ডাবল / রিডাবল',
    playing: 'খেলা চলছে',
    handOver: 'রাউন্ড শেষ',
    matchOver: 'ম্যাচ শেষ',
    waitingDeal: 'বাঁটা হচ্ছে',
    pass: 'পাস',
    bid: 'বিড',
    trump: 'ট্রাম্প',
    hidden: 'গোপন',
    seventhCard: '৭ম তাস',
    revealTrump: 'ট্রাম্প খুলুন',
    declarePair: 'K+Q পেয়ার',
    double: 'ডাবল ×২',
    redouble: 'রিডাবল ×৪',
    singleHand: 'সিঙ্গেল হ্যান্ড',
    lastTrick: 'শেষ চাল',
    activityLog: 'লেজার',
    emotes: 'ইমোট',
    leave: 'বের হন',
    nextHand: 'পরের হাত',
    rematch: 'আবার খেলুন',
    close: 'বন্ধ করুন',
    sound: 'শব্দ',
    vibrate: 'ভাইব্রেশন',
    fourColor: '৪ রঙের তাস',
    language: 'ভাষা',
    bidHistory: 'বিড তালিকা',
    events: 'ঘটনা',
    madeContract: 'টার্গেট পূরণ',
    failedContract: 'টার্গেট ব্যর্থ',
    redeal: 'পুনরায় বাঁটা',
    target: 'টার্গেট',
    bidderPts: 'বিডারের পয়েন্ট',
    defenderPts: 'বিপক্ষের পয়েন্ট',
    mult: 'স্টেক',
    delta: 'স্কোর পরিবর্তন',
    yourTurnLead: 'আপনার চাল — একটি বৈধ তাস খেলুন',
    waitingFor: 'অপেক্ষা:',
    noTrickYet: 'এখনো কোনো চাল শেষ হয়নি'
  }
};

/* ---------- Geometric Swiss Suit SVG Marks ---------- */
function SuitMark({ suit, className }: { suit: Suit; className?: string }) {
  const cls = `suit-${suit}${className ? ` ${className}` : ''}`;
  if (suit === 'S') {
    return (
      <svg class={cls} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        <path d="M16 3C16 3 4.5 13.1 4.5 19.6C4.5 23.4 7.4 25.8 10.9 25.8C12.7 25.8 14.1 25.1 15 24L13.3 29H18.7L17 24C17.9 25.1 19.3 25.8 21.1 25.8C24.6 25.8 27.5 23.4 27.5 19.6C27.5 13.1 16 3 16 3Z" />
      </svg>
    );
  }
  if (suit === 'H') {
    return (
      <svg class={cls} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        <path d="M16 28.2L5.6 17.8C3.2 15.4 3.2 11.2 5.7 8.7C8.1 6.2 12.1 6.3 14.5 8.8L16 10.4L17.5 8.8C19.9 6.3 23.9 6.2 26.3 8.7C28.8 11.2 28.8 15.4 26.4 17.8L16 28.2Z" />
      </svg>
    );
  }
  if (suit === 'D') {
    return (
      <svg class={cls} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        <polygon points="16,2.8 27.2,16 16,29.2 4.8,16" />
      </svg>
    );
  }
  return (
    <svg class={cls} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      <circle cx="16" cy="9.4" r="5.6" />
      <circle cx="9.6" cy="18.2" r="5.6" />
      <circle cx="22.4" cy="18.2" r="5.6" />
      <path d="M14.4 17.5H17.6L19.1 29H12.9L14.4 17.5Z" />
    </svg>
  );
}

/* ---------- Architectural Geometric Monogram Avatars ---------- */
function AvatarGlyph({ avatarKey, size = 24 }: { avatarKey: string; size?: number }) {
  const stroke = 'currentColor';
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      {avatarKey === 'p1' && (
        <>
          <rect x="4" y="4" width="20" height="20" stroke={stroke} stroke-width="1.6" />
          <circle cx="14" cy="14" r="4.5" fill="#D93B2B" />
        </>
      )}
      {avatarKey === 'p2' && (
        <>
          <circle cx="14" cy="14" r="9.5" stroke={stroke} stroke-width="1.6" />
          <line x1="6" y1="22" x2="22" y2="6" stroke={stroke} stroke-width="1.6" />
        </>
      )}
      {avatarKey === 'p3' && (
        <>
          <polygon points="14,4 24,22 4,22" stroke={stroke} stroke-width="1.6" />
          <circle cx="14" cy="17" r="2.2" fill={stroke} />
        </>
      )}
      {avatarKey === 'p4' && (
        <>
          <rect x="5" y="5" width="8" height="8" fill={stroke} />
          <rect x="15" y="15" width="8" height="8" fill={stroke} />
          <rect x="15" y="5" width="8" height="8" stroke={stroke} stroke-width="1.4" />
          <rect x="5" y="15" width="8" height="8" stroke={stroke} stroke-width="1.4" />
        </>
      )}
      {avatarKey === 'p5' && (
        <>
          <polygon points="14,3 25,14 14,25 3,14" stroke={stroke} stroke-width="1.6" />
          <rect x="11" y="11" width="6" height="6" fill="#D93B2B" />
        </>
      )}
      {avatarKey === 'p6' && (
        <>
          <line x1="5" y1="7" x2="23" y2="7" stroke={stroke} stroke-width="2" />
          <line x1="5" y1="14" x2="23" y2="14" stroke="#D93B2B" stroke-width="2" />
          <line x1="5" y1="21" x2="23" y2="21" stroke={stroke} stroke-width="2" />
        </>
      )}
    </svg>
  );
}

/* ---------- Swiss Poster Playing Card ---------- */
interface PosterCardProps {
  card?: Card;
  points?: number;
  faceDown?: boolean;
  playable?: boolean;
  dim?: boolean;
  winner?: boolean;
  hiddenSeventh?: boolean;
  enter?: boolean;
  size?: 'lg' | 'md' | 'sm' | 'xs';
  onClick?: () => void;
}

function cardSizeVars(size: NonNullable<PosterCardProps['size']>) {
  switch (size) {
    case 'lg':
      return { '--cw': '86px', '--ch': '124px', '--crank': '22px', '--cmini': '12px', '--cemblem': '48px' } as Record<string, string>;
    case 'md':
      return { '--cw': '72px', '--ch': '104px', '--crank': '19px', '--cmini': '11px', '--cemblem': '38px' } as Record<string, string>;
    case 'sm':
      return { '--cw': '58px', '--ch': '84px', '--crank': '15px', '--cmini': '9px', '--cemblem': '30px' } as Record<string, string>;
    case 'xs':
      return { '--cw': '48px', '--ch': '70px', '--crank': '13px', '--cmini': '8px', '--cemblem': '24px' } as Record<string, string>;
  }
}

function PosterCard({
  card,
  points = 0,
  faceDown,
  playable,
  dim,
  winner,
  hiddenSeventh,
  enter,
  size = 'md',
  onClick
}: PosterCardProps) {
  const style = cardSizeVars(size);
  if (faceDown || !card) {
    return (
      <div class={`np-card is-back${enter ? ' np-card-enter' : ''}`} style={style} aria-label="Face-down card">
        <div class="np-card-back-inner">29</div>
      </div>
    );
  }

  const classes = [
    'np-card',
    playable ? 'is-playable' : '',
    dim ? 'is-dim' : '',
    winner ? 'is-winner' : '',
    hiddenSeventh ? 'is-hidden-seventh' : '',
    enter ? 'np-card-enter' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const isInteractive = Boolean(onClick && playable);

  return (
    <div
      class={classes}
      style={style}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-label={`${card.rank} of ${SUIT_LABEL[card.suit].en}${points ? `, ${points} points` : ''}${hiddenSeventh ? ', hidden seventh card trump' : ''}`}
      onClick={isInteractive ? onClick : undefined}
      onKeyDown={
        isInteractive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
    >
      <div class="np-card-corner">
        <span class={`np-card-rank suit-${card.suit}`}>{card.rank}</span>
        <SuitMark suit={card.suit} className="np-card-mini-suit" />
      </div>

      {points > 0 && <span class={`np-card-pts${points >= 2 ? ' is-high' : ''}`}>+{points}</span>}

      <div class="np-card-body">
        <SuitMark suit={card.suit} className="np-card-emblem" />
      </div>

      {hiddenSeventh ? (
        <span class="np-card-trump-tag">07</span>
      ) : (
        size !== 'xs' && <span class="np-card-foot">{card.suit}</span>
      )}
    </div>
  );
}

/* ---------- Icons ---------- */
function Icon({ name }: { name: 'settings' | 'help' | 'log' | 'trick' | 'emote' | 'back' | 'close' | 'copy' | 'lock' | 'unlock' }) {
  const common = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'square' as const, 'stroke-linejoin': 'miter' as const };
  switch (name) {
    case 'back':
      return <svg {...common}><path d="M15 5l-7 7 7 7" /></svg>;
    case 'close':
      return <svg {...common}><path d="M6 6l12 12M18 6L6 18" /></svg>;
    case 'copy':
      return <svg {...common}><rect x="9" y="9" width="11" height="11" /><path d="M5 15H4V4h11v1" /></svg>;
    case 'lock':
      return <svg {...common}><rect x="5" y="11" width="14" height="9" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>;
    case 'unlock':
      return <svg {...common}><rect x="5" y="11" width="14" height="9" /><path d="M8 11V8a4 4 0 017.5-1.8" /></svg>;
    case 'log':
      return <svg {...common}><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="14" y2="18" /></svg>;
    case 'trick':
      return <svg {...common}><rect x="4" y="4" width="7" height="7" /><rect x="13" y="13" width="7" height="7" /><rect x="13" y="4" width="7" height="7" /><rect x="4" y="13" width="7" height="7" /></svg>;
    case 'emote':
      return <svg {...common}><path d="M4 5h16v11H9l-5 4V5z" /></svg>;
    case 'help':
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.6 2.6 0 114.6 1.6c-.8.8-2.2 1.3-2.2 2.8" /><circle cx="12" cy="17.2" r="0.6" fill="currentColor" /></svg>;
    case 'settings':
      return (
        <svg {...common}>
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="17" x2="20" y2="17" />
          <circle cx="9" cy="7" r="2.2" fill="var(--paper)" />
          <circle cx="15" cy="17" r="2.2" fill="var(--paper)" />
        </svg>
      );
  }
}

/* ---------- Small helper for switching compact viewport card sizes ---------- */
function useCompactViewport() {
  const [narrow, setNarrow] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 600 : false));
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth <= 600);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return narrow;
}

export function VariantApp() {
  const g = useGameController('Nabil');
  const t = COPY[g.lang];
  const isNarrow = useCompactViewport();

  const [joinOpen, setJoinOpen] = useState(false);
  const [joinInput, setJoinInput] = useState('DHK-29A-74K');
  const [copied, setCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [showLedger, setShowLedger] = useState(() => (typeof window !== 'undefined' ? window.innerWidth > 960 : true));
  const [showLastTrick, setShowLastTrick] = useState(false);
  const [showEmotes, setShowEmotes] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const flashToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 1800);
  };

  const copyRoomCode = () => {
    try {
      navigator.clipboard?.writeText(g.roomCode);
    } catch {
      // ignore clipboard restrictions
    }
    setCopied(true);
    flashToast(`${t.copied}: ${g.roomCode}`);
    setTimeout(() => setCopied(false), 1600);
  };

  const rootClass = `np-root${g.fourColor ? ' is-four-color' : ''}`;

  /* =====================================================================
     MODALS (shared across screens)
     ===================================================================== */
  const renderSettingsModal = () =>
    showSettings && (
      <div class="np-backdrop" onClick={() => setShowSettings(false)}>
        <div class="np-modal" role="dialog" aria-modal="true" aria-label={t.settings} onClick={(e) => e.stopPropagation()}>
          <div class="np-modal-head">
            <h2 class="np-modal-title">{t.settings}</h2>
            <button class="np-btn-icon" onClick={() => setShowSettings(false)} aria-label={t.close}>
              <Icon name="close" />
            </button>
          </div>
          <div class="np-modal-body">
            <div class="np-setting-row">
              <div>
                <div class="np-rule-title">{t.language}</div>
                <div class="np-rule-hint">English / বাংলা</div>
              </div>
              <div class="np-seg">
                <button class={g.lang === 'en' ? 'is-active' : ''} onClick={() => g.lang !== 'en' && g.toggleLang()}>
                  EN
                </button>
                <button class={g.lang === 'bn' ? 'is-active' : ''} onClick={() => g.lang !== 'bn' && g.toggleLang()}>
                  বাংলা
                </button>
              </div>
            </div>
            <div class="np-setting-row">
              <div>
                <div class="np-rule-title">{t.fourColor}</div>
                <div class="np-rule-hint">Blue diamonds, forest clubs</div>
              </div>
              <button class={`np-switch${g.fourColor ? ' is-on' : ''}`} role="switch" aria-checked={g.fourColor} onClick={g.toggleFourColor} />
            </div>
            <div class="np-setting-row">
              <div>
                <div class="np-rule-title">{t.sound}</div>
                <div class="np-rule-hint">Card snap &amp; trick cues</div>
              </div>
              <button class={`np-switch${g.soundOn ? ' is-on' : ''}`} role="switch" aria-checked={g.soundOn} onClick={g.toggleSound} />
            </div>
            <div class="np-setting-row">
              <div>
                <div class="np-rule-title">{t.vibrate}</div>
                <div class="np-rule-hint">Touch feedback on mobile</div>
              </div>
              <button class={`np-switch${g.vibrateOn ? ' is-on' : ''}`} role="switch" aria-checked={g.vibrateOn} onClick={g.toggleVibrate} />
            </div>
            <div class="np-setting-row">
              <div>
                <div class="np-rule-title">Suit Ink Specimen</div>
                <div class="np-rule-hint">{g.fourColor ? 'Four-color architectural palette' : 'Classic vermilion & graphite'}</div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {SUITS.map((s) => (
                  <span key={s} style={{ width: '20px', height: '20px', display: 'inline-flex' }}>
                    <SuitMark suit={s} />
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div class="np-modal-foot">
            <button class="np-btn np-btn-ink" onClick={() => setShowSettings(false)}>
              {t.close}
            </button>
          </div>
        </div>
      </div>
    );

  const renderHowToModal = () =>
    showHowTo && (
      <div class="np-backdrop" onClick={() => setShowHowTo(false)}>
        <div class="np-modal" role="dialog" aria-modal="true" aria-label={t.howToPlay} onClick={(e) => e.stopPropagation()}>
          <div class="np-modal-head">
            <h2 class="np-modal-title">{t.howToPlay}</h2>
            <button class="np-btn-icon" onClick={() => setShowHowTo(false)} aria-label={t.close}>
              <Icon name="close" />
            </button>
          </div>
          <div class="np-modal-body">
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink-soft)', lineHeight: 1.55 }}>
              Two partnerships compete to <strong>+{g.rules.matchTargetScore}</strong> (or −{g.rules.matchTargetScore}). Only 32 cards are used (7 through J in each suit). Total card points = 28, plus 1 point for winning the final trick.
            </p>
            <table class="np-rules-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Points</th>
                  <th>Strength</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>J (Jack)</td><td style={{ color: 'var(--accent)', fontWeight: 600 }}>3</td><td>Highest</td></tr>
                <tr><td>9</td><td style={{ color: 'var(--accent)', fontWeight: 600 }}>2</td><td>2nd</td></tr>
                <tr><td>A (Ace)</td><td>1</td><td>3rd</td></tr>
                <tr><td>10</td><td>1</td><td>4th</td></tr>
                <tr><td>K, Q, 8, 7</td><td>0</td><td>K &gt; Q &gt; 8 &gt; 7</td></tr>
              </tbody>
            </table>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px', color: 'var(--ink-soft)' }}>
              <div><strong class="mono">01 · BID</strong> — Four cards dealt. Bid from {g.rules.minBid} up to {g.maxBid} or pass. Highest bidder sets concealed trump (or locks their 7th card).</div>
              <div><strong class="mono">02 · DOUBLE</strong> — Defenders may Double (×2); bidders may Redouble (×4) or declare Single Hand.</div>
              <div><strong class="mono">03 · REVEAL</strong> — Void in the led suit? You may ask to reveal trump. Once revealed, trumps beat all non-trump suits.</div>
              <div><strong class="mono">04 · PAIR</strong> — Holding King + Queen of trump after reveal lets you declare a Pair (±4 to target).</div>
            </div>
          </div>
          <div class="np-modal-foot">
            <button class="np-btn np-btn-ink" onClick={() => setShowHowTo(false)}>
              {t.close}
            </button>
          </div>
        </div>
      </div>
    );

  /* =====================================================================
     SCREEN 1: HOME — ARCHITECTURAL MAGAZINE GRID
     ===================================================================== */
  if (g.screen === 'home') {
    const onlineCount = g.friends.filter((f) => f.status === 'online').length;
    return (
      <div class={rootClass}>
        <header class="np-topbar">
          <div class="np-topbar-left">
            <span class="np-brand-mark">
              <span class="np-brand-square" />
              <span>{t.edition}</span>
            </span>
          </div>
          <div class="np-topbar-right">
            <button class="np-btn np-btn-sm" onClick={g.toggleLang}>
              {g.lang === 'en' ? 'বাংলা' : 'EN'}
            </button>
            <button class="np-btn-icon" onClick={() => setShowHowTo(true)} title={t.howToPlay} aria-label={t.howToPlay}>
              <Icon name="help" />
            </button>
            <button class="np-btn-icon" onClick={() => setShowSettings(true)} title={t.settings} aria-label={t.settings}>
              <Icon name="settings" />
            </button>
          </div>
        </header>

        <main class="np-home">
          {/* Left Masthead Column */}
          <section class="np-home-left">
            <div class="np-masthead-meta">
              <span class="np-eyebrow">Card Game · 4 Players · 2v2 Partnership</span>
              <span class="np-eyebrow mono">28 + 1 PTS</span>
            </div>

            <div class="np-masthead">
              <div class="np-masthead-num-wrap" aria-label="29">
                <span class="np-masthead-num">29</span>
                <span class="np-masthead-dot">.</span>
              </div>
              <div class="np-masthead-copy">
                <h1 class="np-masthead-title">{t.mastheadTitle}</h1>
                <p class="np-masthead-desc">{t.subtitle}</p>
              </div>
            </div>

            <div class="np-specimen-strip">
              <div class="np-specimen-cards">
                <div class="np-specimen-card-wrap">
                  <PosterCard card={{ id: 'JS', suit: 'S', rank: 'J' }} points={3} size={isNarrow ? 'sm' : 'md'} />
                  <span class="np-specimen-note">J · 03 PTS</span>
                </div>
                <div class="np-specimen-card-wrap">
                  <PosterCard card={{ id: '9H', suit: 'H', rank: '9' }} points={2} size={isNarrow ? 'sm' : 'md'} />
                  <span class="np-specimen-note">9 · 02 PTS</span>
                </div>
                <div class="np-specimen-card-wrap">
                  <PosterCard card={{ id: 'AD', suit: 'D', rank: 'A' }} points={1} size={isNarrow ? 'sm' : 'md'} />
                  <span class="np-specimen-note">A · 01 PT</span>
                </div>
              </div>

              <div class="np-specimen-legend">
                <div class="np-legend-row">
                  <span>J × 4</span>
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>12</span>
                </div>
                <div class="np-legend-row">
                  <span>9 × 4</span>
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>08</span>
                </div>
                <div class="np-legend-row">
                  <span>A, 10 × 4</span>
                  <span>08</span>
                </div>
                <div class="np-legend-row" style={{ borderBottom: 'none' }}>
                  <span>Last Trick</span>
                  <span>01</span>
                </div>
              </div>
            </div>

            <div class="np-identity-bar">
              <label class="np-identity-field">
                <span class="np-eyebrow">{t.nickname}</span>
                <input
                  class="np-input"
                  type="text"
                  maxLength={18}
                  value={g.nickname}
                  onInput={(e) => g.setNickname((e.currentTarget as HTMLInputElement).value)}
                  placeholder="Enter your name"
                />
              </label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span class="np-eyebrow">{t.avatar}</span>
                <div class="np-avatars">
                  {AVATAR_KEYS.map((key) => (
                    <button
                      key={key}
                      class={`np-avatar-btn${g.avatarKey === key ? ' is-active' : ''}`}
                      onClick={() => g.setAvatarKey(key)}
                      aria-label={`Select monogram ${key}`}
                    >
                      <AvatarGlyph avatarKey={key} size={22} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Right Vertical Command Column */}
          <aside class="np-home-right">
            <div class="np-command-header">
              <span class="np-eyebrow">{t.commands}</span>
              <span class="np-eyebrow mono">01 — 04</span>
            </div>

            <nav class="np-command-list" aria-label="Game modes">
              <button class="np-command-row is-primary" onClick={g.startBotsMatch}>
                <span class="np-command-idx">01</span>
                <span>
                  <span class="np-command-title">{t.playBots}</span>
                  <span class="np-command-sub">{t.playBotsSub}</span>
                </span>
                <span class="np-command-arrow">→</span>
              </button>

              <button class="np-command-row" onClick={() => g.createLobby('online')}>
                <span class="np-command-idx">02</span>
                <span>
                  <span class="np-command-title">{t.hostOnline}</span>
                  <span class="np-command-sub">{t.hostOnlineSub}</span>
                </span>
                <span class="np-command-arrow">→</span>
              </button>

              <button class="np-command-row" onClick={() => g.createLobby('lan')}>
                <span class="np-command-idx">03</span>
                <span>
                  <span class="np-command-title">{t.hostWifi}</span>
                  <span class="np-command-sub">{t.hostWifiSub}</span>
                </span>
                <span class="np-command-arrow">→</span>
              </button>

              <button class="np-command-row" onClick={() => setJoinOpen((v) => !v)} aria-expanded={joinOpen}>
                <span class="np-command-idx">04</span>
                <span>
                  <span class="np-command-title">{t.joinCode}</span>
                  <span class="np-command-sub">{t.joinCodeSub}</span>
                </span>
                <span class="np-command-arrow">{joinOpen ? '↓' : '→'}</span>
              </button>

              {joinOpen && (
                <form
                  class="np-join-drawer"
                  onSubmit={(e) => {
                    e.preventDefault();
                    g.joinLobby(joinInput);
                  }}
                >
                  <input
                    class="np-input mono"
                    style={{ textTransform: 'uppercase' }}
                    value={joinInput}
                    onInput={(e) => setJoinInput((e.currentTarget as HTMLInputElement).value)}
                    placeholder={t.codePlaceholder}
                    aria-label="Room code"
                  />
                  <button type="submit" class="np-btn np-btn-primary">
                    {t.join}
                  </button>
                </form>
              )}
            </nav>

            <div class="np-friends-panel">
              <div class="np-friends-head">
                <span class="np-eyebrow">{t.friends}</span>
                <span class="np-badge">
                  <span class="np-dot is-online" />
                  {onlineCount} {t.online}
                </span>
              </div>
              {g.friends.map((f) => (
                <div class="np-friend-row" key={f.id}>
                  <div class="np-friend-info">
                    <span class={`np-dot${f.status === 'online' ? ' is-online' : f.status === 'in_game' ? ' is-in-game' : ''}`} />
                    <span class="np-friend-name">{f.name}</span>
                  </div>
                  <div class="np-friend-meta">
                    <span class="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                      {f.rating}
                    </span>
                    {f.status === 'online' ? (
                      <button
                        class="np-btn np-btn-sm"
                        onClick={() => {
                          g.createLobby('online');
                          flashToast(`Invited ${f.name}`);
                        }}
                      >
                        {t.invite}
                      </button>
                    ) : (
                      <span class="np-eyebrow" style={{ fontSize: '9px' }}>
                        {f.status === 'in_game' ? t.inGame : t.offline}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div class="np-quick-toggles">
              <button class={`np-btn np-btn-sm${g.fourColor ? ' np-btn-ink' : ''}`} onClick={g.toggleFourColor}>
                4-Color
              </button>
              <button class={`np-btn np-btn-sm${g.soundOn ? ' np-btn-ink' : ''}`} onClick={g.toggleSound}>
                Sound {g.soundOn ? 'On' : 'Off'}
              </button>
              <button class={`np-btn np-btn-sm${g.vibrateOn ? ' np-btn-ink' : ''}`} onClick={g.toggleVibrate}>
                Vibrate {g.vibrateOn ? 'On' : 'Off'}
              </button>
              <button class="np-btn np-btn-sm" onClick={g.toggleLang}>
                {g.lang.toUpperCase()}
              </button>
            </div>
          </aside>
        </main>

        {renderSettingsModal()}
        {renderHowToModal()}
        {toast && <div class="np-toast">{toast}</div>}
      </div>
    );
  }

  /* =====================================================================
     SCREEN 2: LOBBY — HAIRLINE-RULED 4-COLUMN LEDGER
     ===================================================================== */
  if (g.screen === 'lobby') {
    const modeLabel = g.mode === 'lan' ? 'LOCAL WI-FI' : 'ONLINE ROOM';
    return (
      <div class={rootClass}>
        <header class="np-topbar">
          <div class="np-topbar-left">
            <button class="np-btn np-btn-sm np-btn-ghost" onClick={g.leaveToHome}>
              <Icon name="back" />
              {t.backHome}
            </button>
            <span class="np-badge">{modeLabel}</span>
          </div>
          <div class="np-topbar-right">
            <button class="np-btn-icon" onClick={() => setShowHowTo(true)} title={t.howToPlay} aria-label={t.howToPlay}>
              <Icon name="help" />
            </button>
            <button class="np-btn-icon" onClick={() => setShowSettings(true)} title={t.settings} aria-label={t.settings}>
              <Icon name="settings" />
            </button>
          </div>
        </header>

        <main class="np-lobby">
          <section class="np-lobby-hero">
            <div class="np-room-code-block">
              <span class="np-eyebrow">Room Code · Share to Invite</span>
              <div class="np-room-code-row">
                <span class="np-room-code">{g.roomCode}</span>
                <button class="np-btn np-btn-sm" onClick={copyRoomCode}>
                  <Icon name="copy" />
                  {copied ? t.copied : t.copyCode}
                </button>
              </div>
            </div>

            <div class="np-lobby-actions">
              <button
                class={`np-btn${g.locked ? ' np-btn-ink' : ''}`}
                onClick={() => g.setLocked(!g.locked)}
                aria-pressed={g.locked}
              >
                <Icon name={g.locked ? 'lock' : 'unlock'} />
                {g.locked ? t.locked : t.lockRoom}
              </button>
              <button class="np-btn np-btn-primary" onClick={g.startMatchFromLobby}>
                {t.startMatch} →
              </button>
            </div>
          </section>

          <section class="np-seat-ledger" aria-label="Player seats">
            {g.seats.map((s) => {
              const isMe = s.seat === g.mySeat;
              const team = g.teamOfSeat(s.seat);
              return (
                <div class={`np-seat-col${isMe ? ' is-me' : ''}`} key={s.seat}>
                  <div class="np-seat-col-head">
                    <span class="np-seat-num">0{s.seat + 1}</span>
                    <span class={`np-badge${team === 0 ? ' np-badge-ink' : ''}`}>
                      {team === 0 ? t.teamA : t.teamB}
                    </span>
                  </div>

                  <div class="np-seat-profile">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <AvatarGlyph avatarKey={s.avatarKey} size={28} />
                      <span class="np-seat-name-big">{s.name}</span>
                    </div>
                    <div class="np-seat-meta-row">
                      <span class={`np-dot${s.connected ? ' is-online' : ''}`} />
                      <span class="np-eyebrow">{s.isHost ? 'Host' : s.isBot ? 'Bot' : 'Ready'}</span>
                      <span class="np-eyebrow mono">{s.handle}</span>
                    </div>
                  </div>

                  <div>
                    {isMe ? (
                      <span class="np-badge np-badge-accent">{t.yourSeat}</span>
                    ) : (
                      <button class="np-btn np-btn-sm" onClick={() => g.moveToSeat(s.seat)}>
                        {t.moveHere}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          <section class="np-rules-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span class="np-eyebrow">{t.rulesSpec}</span>
              <span class="np-eyebrow mono">
                MIN {g.rules.minBid} · TARGET ±{g.rules.matchTargetScore} · {g.rules.direction}
              </span>
            </div>

            <div class="np-rules-grid">
              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Minimum Bid</span>
                  <span class="np-rule-hint">Lowest opening auction call</span>
                </div>
                <div class="np-seg">
                  <button class={g.rules.minBid === 15 ? 'is-active' : ''} onClick={() => g.updateRules({ minBid: 15 })}>15</button>
                  <button class={g.rules.minBid === 16 ? 'is-active' : ''} onClick={() => g.updateRules({ minBid: 16 })}>16</button>
                </div>
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Play Direction</span>
                  <span class="np-rule-hint">Turn rotation around table</span>
                </div>
                <div class="np-seg">
                  <button class={g.rules.direction === 'CCW' ? 'is-active' : ''} onClick={() => g.updateRules({ direction: 'CCW' })}>CCW</button>
                  <button class={g.rules.direction === 'CW' ? 'is-active' : ''} onClick={() => g.updateRules({ direction: 'CW' })}>CW</button>
                </div>
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Match Target Score</span>
                  <span class="np-rule-hint">Points needed to win or lose</span>
                </div>
                <div class="np-seg">
                  {[4, 6, 8].map((n) => (
                    <button key={n} class={g.rules.matchTargetScore === n ? 'is-active' : ''} onClick={() => g.updateRules({ matchTargetScore: n })}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Turn Timer</span>
                  <span class="np-rule-hint">Seconds per player action</span>
                </div>
                <div class="np-seg">
                  {([0, 20, 30, 45] as const).map((sec) => (
                    <button key={sec} class={g.rules.turnTimerSeconds === sec ? 'is-active' : ''} onClick={() => g.updateRules({ turnTimerSeconds: sec })}>
                      {sec === 0 ? 'Off' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Last Trick Bonus</span>
                  <span class="np-rule-hint">+1 point for trick #8 (29 total)</span>
                </div>
                <button
                  class={`np-switch${g.rules.lastTrickBonus ? ' is-on' : ''}`}
                  role="switch"
                  aria-checked={g.rules.lastTrickBonus}
                  onClick={() => g.updateRules({ lastTrickBonus: !g.rules.lastTrickBonus })}
                />
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">7th Card Trump</span>
                  <span class="np-rule-hint">Bidder may lock 7th dealt card</span>
                </div>
                <button
                  class={`np-switch${g.rules.allowSeventhCardTrump ? ' is-on' : ''}`}
                  role="switch"
                  aria-checked={g.rules.allowSeventhCardTrump}
                  onClick={() => g.updateRules({ allowSeventhCardTrump: !g.rules.allowSeventhCardTrump })}
                />
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Single Hand</span>
                  <span class="np-rule-hint">Solo play for triple stakes</span>
                </div>
                <button
                  class={`np-switch${g.rules.allowSingleHand ? ' is-on' : ''}`}
                  role="switch"
                  aria-checked={g.rules.allowSingleHand}
                  onClick={() => g.updateRules({ allowSingleHand: !g.rules.allowSingleHand })}
                />
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Double / Redouble</span>
                  <span class="np-rule-hint">Escalate contract stake to ×2 / ×4</span>
                </div>
                <button
                  class={`np-switch${g.rules.allowDoubleRedouble ? ' is-on' : ''}`}
                  role="switch"
                  aria-checked={g.rules.allowDoubleRedouble}
                  onClick={() => g.updateRules({ allowDoubleRedouble: !g.rules.allowDoubleRedouble })}
                />
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Must Reveal Void</span>
                  <span class="np-rule-hint">Force trump reveal when unable to follow</span>
                </div>
                <button
                  class={`np-switch${g.rules.mustRevealWhenVoid ? ' is-on' : ''}`}
                  role="switch"
                  aria-checked={g.rules.mustRevealWhenVoid}
                  onClick={() => g.updateRules({ mustRevealWhenVoid: !g.rules.mustRevealWhenVoid })}
                />
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Must Overtrump</span>
                  <span class="np-rule-hint">Beat highest trump when possible</span>
                </div>
                <button
                  class={`np-switch${g.rules.mustOvertrump ? ' is-on' : ''}`}
                  role="switch"
                  aria-checked={g.rules.mustOvertrump}
                  onClick={() => g.updateRules({ mustOvertrump: !g.rules.mustOvertrump })}
                />
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">Auto-Double High Bid</span>
                  <span class="np-rule-hint">Automatic ×2 for bids ≥ 21</span>
                </div>
                <button
                  class={`np-switch${g.rules.autoDoubleHighBid ? ' is-on' : ''}`}
                  role="switch"
                  aria-checked={g.rules.autoDoubleHighBid}
                  onClick={() => g.updateRules({ autoDoubleHighBid: !g.rules.autoDoubleHighBid })}
                />
              </div>

              <div class="np-rule-row">
                <div class="np-rule-label">
                  <span class="np-rule-title">All Pass Action</span>
                  <span class="np-rule-hint">When all four players pass</span>
                </div>
                <div class="np-seg">
                  <button
                    class={g.rules.allPassAction === 'REDEAL' ? 'is-active' : ''}
                    onClick={() => g.updateRules({ allPassAction: 'REDEAL' })}
                  >
                    Redeal
                  </button>
                  <button
                    class={g.rules.allPassAction === 'FORCED_DEALER_MIN_BID' ? 'is-active' : ''}
                    onClick={() => g.updateRules({ allPassAction: 'FORCED_DEALER_MIN_BID' })}
                  >
                    Dealer
                  </button>
                </div>
              </div>
            </div>
          </section>
        </main>

        {renderSettingsModal()}
        {renderHowToModal()}
        {toast && <div class="np-toast">{toast}</div>}
      </div>
    );
  }

  /* =====================================================================
     SCREEN 3: TABLE — ULTRA-CLEAN GEOMETRIC ARENA
     ===================================================================== */
  const view = g.view;
  const hand = view?.hand ?? null;
  const myTeam = g.teamOfSeat(g.mySeat);

  const phaseText = !hand
    ? t.waitingDeal
    : hand.phase === 'BIDDING'
      ? t.bidding
      : hand.phase === 'CHOOSE_TRUMP'
        ? t.chooseTrump
        : hand.phase === 'DOUBLE_REDOUBLE'
          ? t.doubleRedouble
          : hand.phase === 'PLAYING'
            ? t.playing
            : hand.phase === 'HAND_OVER'
              ? t.handOver
              : hand.phase === 'MATCH_OVER'
                ? t.matchOver
                : t.waitingDeal;

  const currentTrickPts = hand
    ? hand.currentTrick.plays.reduce((sum, p) => sum + g.pointsOf(p.card), 0)
    : 0;

  const trickCardFor = (seat: Seat) =>
    hand?.currentTrick.plays.find((p) => p.seat === seat)?.card ?? null;

  const renderSeatBadge = (seat: Seat, vertical?: boolean) => {
    const profile = g.seats.find((s) => s.seat === seat);
    const isTurn = Boolean(hand && hand.turnSeat === seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER');
    const isDealer = hand?.dealer === seat;
    const isBidder = hand?.highestBidder === seat;
    const isSingle = hand?.singleHandSeat === seat;
    const hasPair = hand?.pairDeclaredBySeat === seat;
    const count = hand?.cardCounts[seat] ?? 0;
    const speech = g.activeSpeech[seat];

    return (
      <div class={`np-seat-tag${isTurn ? ' is-turn' : ''}${vertical ? ' is-vertical' : ''}`}>
        <AvatarGlyph avatarKey={profile?.avatarKey ?? 'p2'} size={vertical ? 20 : 24} />
        <div class="np-seat-info">
          <div class="np-seat-row-name">{profile?.name ?? g.seatLabel(seat)}</div>
          <div class="np-seat-row-meta">
            <span>{g.teamOfSeat(seat) === 0 ? 'A' : 'B'}</span>
            <span>·</span>
            <span>{count}c</span>
            {isDealer && <span class="np-mini-flag">D</span>}
            {isBidder && hand?.highestBid !== null && (
              <span class="np-mini-flag is-accent">B{hand.highestBid}</span>
            )}
            {isSingle && <span class="np-mini-flag is-accent">1H</span>}
            {hasPair && <span class="np-mini-flag is-accent">KQ</span>}
          </div>
        </div>
        {!vertical && count > 0 && (
          <div class="np-card-pips" aria-hidden="true">
            {Array.from({ length: Math.min(count, 8) }).map((_, i) => (
              <span class="np-card-pip" key={i} />
            ))}
          </div>
        )}
        {speech && <div class="np-speech">{speech}</div>}
      </div>
    );
  };

  const trickCardSize = isNarrow ? 'xs' : 'sm';
  const handCardSize = isNarrow ? 'sm' : 'lg';

  const northCard = trickCardFor(g.partnerSeat);
  const westCard = trickCardFor(g.leftSeat);
  const eastCard = trickCardFor(g.rightSeat);
  const southCard = trickCardFor(g.mySeat);

  const mySpeech = g.activeSpeech[g.mySeat];

  return (
    <div class={rootClass}>
      {/* Slim Persistent Top Status Bar */}
      <header class="np-topbar">
        <div class="np-topbar-left">
          <button class="np-btn btn-leave np-btn-sm np-btn-ghost" onClick={g.leaveToHome} aria-label={t.leave}>
            <Icon name="back" />
            <span>{t.leave}</span>
          </button>
          {hand && (
            <span class="np-badge">
              #{hand.handNumber}
            </span>
          )}
          <span class={`np-badge${g.isMyTurn ? ' np-badge-accent' : ''}`}>{phaseText}</span>
        </div>

        <div class="np-topbar-center">
          <div class="np-score-strip">
            <div class={`np-team-pill${myTeam === 0 ? ' is-mine' : ''}`}>
              <span class="np-team-label">{t.teamA}</span>
              <span class="np-team-score">{view?.teamScores[0] ?? 0}</span>
              <span class="np-team-pts">({hand?.teamCardPoints[0] ?? 0}pt)</span>
            </div>
            <div class={`np-team-pill${myTeam === 1 ? ' is-mine' : ''}`}>
              <span class="np-team-label">{t.teamB}</span>
              <span class="np-team-score">{view?.teamScores[1] ?? 0}</span>
              <span class="np-team-pts">({hand?.teamCardPoints[1] ?? 0}pt)</span>
            </div>
            {hand && (
              <div class="np-contract-pill">
                <span>
                  {hand.effectiveTarget !== null
                    ? `TGT ${hand.effectiveTarget}`
                    : hand.highestBid !== null
                      ? `BID ${hand.highestBid}`
                      : `MIN ${g.rules.minBid}`}
                </span>
                {hand.doubleLevel > 1 && (
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>×{hand.doubleLevel}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div class="np-topbar-right">
          {hand && (
            <div
              class={`np-trump-badge${hand.trumpRevealed ? ' is-revealed' : ''}`}
              title={hand.trumpRevealed ? 'Trump revealed' : hand.visibleTrumpSuit ? 'Your hidden trump' : 'Trump concealed'}
            >
              {hand.visibleTrumpSuit ? (
                <>
                  <span style={{ width: '13px', height: '13px', display: 'inline-flex' }}>
                    <SuitMark suit={hand.visibleTrumpSuit} />
                  </span>
                  <span>{hand.trumpRevealed ? 'OPEN' : 'LOCK'}</span>
                </>
              ) : (
                <span style={{ color: 'var(--ink-muted)' }}>
                  {hand.isSeventhCardTrump ? '07?' : '??'}
                </span>
              )}
            </div>
          )}

          {hand && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
            <span class={`np-timer${g.turnSecondsLeft <= 8 ? ' is-urgent' : ''}`}>
              {String(g.turnSecondsLeft).padStart(2, '0')}s
            </span>
          )}

          <button
            class={`np-btn-icon${showLastTrick ? ' is-active' : ''}`}
            onClick={() => setShowLastTrick(true)}
            title={t.lastTrick}
            aria-label={t.lastTrick}
          >
            <Icon name="trick" />
          </button>
          <button
            class={`np-btn-icon${showEmotes ? ' is-active' : ''}`}
            onClick={() => setShowEmotes((v) => !v)}
            title={t.emotes}
            aria-label={t.emotes}
          >
            <Icon name="emote" />
          </button>
          <button
            class={`np-btn-icon${showLedger ? ' is-active' : ''}`}
            onClick={() => setShowLedger((v) => !v)}
            title={t.activityLog}
            aria-label={t.activityLog}
          >
            <Icon name="log" />
          </button>
          <button class="np-btn-icon" onClick={() => setShowSettings(true)} title={t.settings} aria-label={t.settings}>
            <Icon name="settings" />
          </button>
        </div>
      </header>

      {/* Emote Popover */}
      {showEmotes && (
        <div class="np-emote-popover" role="menu">
          {EMOTES.map((em) => {
            const label = g.lang === 'bn' ? em.bn : em.en;
            return (
              <button
                key={em.id}
                class="np-btn np-btn-sm"
                onClick={() => {
                  g.sendEmote(label);
                  setShowEmotes(false);
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Table + Collapsible Side-Docked Activity Ledger */}
      <div class="np-table-shell">
        <main class="np-table-main">
          {/* North (Partner) */}
          <div class="np-seat-north-wrap">{renderSeatBadge(g.partnerSeat)}</div>

          {/* Middle Row: West | Crosshair Arena | East */}
          <div class="np-middle-row">
            <div>{renderSeatBadge(g.leftSeat, true)}</div>

            <div class="np-arena" aria-label="Trick arena">
              <div class="np-crosshair-h" />
              <div class="np-crosshair-v" />

              <span class="np-arena-axis-label n">N</span>
              <span class="np-arena-axis-label s">S</span>
              <span class="np-arena-axis-label w">W</span>
              <span class="np-arena-axis-label e">E</span>

              <span class="np-arena-meta-corner">
                TRK {hand ? hand.completedTricks.length + (hand.phase === 'PLAYING' ? 1 : 0) : 0}/8
              </span>
              {hand?.pairDeclaredByTeam !== null && hand?.pairDeclaredByTeam !== undefined && (
                <span class="np-arena-meta-corner right" style={{ color: 'var(--accent)' }}>
                  K+Q · {hand.pairDeclaredByTeam === 0 ? 'A' : 'B'}
                </span>
              )}

              <div class={`np-arena-origin${currentTrickPts > 0 ? ' has-pts' : ''}`}>
                {currentTrickPts > 0 ? `+${currentTrickPts}` : '29'}
              </div>

              {northCard && (
                <div class="np-trick-slot is-top">
                  <PosterCard
                    card={northCard}
                    points={g.pointsOf(northCard)}
                    size={trickCardSize}
                    winner={hand?.currentTrick.winner === g.partnerSeat}
                    enter
                  />
                </div>
              )}
              {westCard && (
                <div class="np-trick-slot is-left">
                  <PosterCard
                    card={westCard}
                    points={g.pointsOf(westCard)}
                    size={trickCardSize}
                    winner={hand?.currentTrick.winner === g.leftSeat}
                    enter
                  />
                </div>
              )}
              {eastCard && (
                <div class="np-trick-slot is-right">
                  <PosterCard
                    card={eastCard}
                    points={g.pointsOf(eastCard)}
                    size={trickCardSize}
                    winner={hand?.currentTrick.winner === g.rightSeat}
                    enter
                  />
                </div>
              )}
              {southCard && (
                <div class="np-trick-slot is-bottom">
                  <PosterCard
                    card={southCard}
                    points={g.pointsOf(southCard)}
                    size={trickCardSize}
                    winner={hand?.currentTrick.winner === g.mySeat}
                    enter
                  />
                </div>
              )}

              {hand && hand.currentTrick.plays.length === 0 && (
                <span class="np-arena-empty">
                  {hand.phase === 'BIDDING'
                    ? `HIGH ${hand.highestBid ?? '—'}`
                    : hand.phase === 'CHOOSE_TRUMP'
                      ? t.chooseTrump
                      : hand.phase === 'DOUBLE_REDOUBLE'
                        ? t.doubleRedouble
                        : `${g.seatLabel(hand.turnSeat)} to lead`}
                </span>
              )}
            </div>

            <div>{renderSeatBadge(g.rightSeat, true)}</div>
          </div>

          {/* Minimalist Floating Action Strip */}
          {hand && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
            <div class={`np-action-strip${g.isMyTurn ? ' is-my-turn' : ''}`}>
              {hand.phase === 'BIDDING' && g.isMyTurn && (g.canBidAmounts.length > 0 || g.canPassBid) ? (
                <>
                  <span class="np-action-label is-accent">{t.bid}</span>
                  <div class="np-bid-scroll">
                    {g.canBidAmounts.map((amt) => (
                      <button key={amt} class="np-bid-btn" onClick={() => g.placeBid(amt)}>
                        {amt}
                      </button>
                    ))}
                  </div>
                  {g.canPassBid && (
                    <button class="np-btn np-btn-sm" onClick={g.passBid}>
                      {t.pass}
                    </button>
                  )}
                </>
              ) : hand.phase === 'CHOOSE_TRUMP' && g.canChooseTrump ? (
                <>
                  <span class="np-action-label is-accent">{t.trump}</span>
                  {SUITS.map((s) => (
                    <button key={s} class="np-trump-choice-btn" onClick={() => g.chooseTrump(s)}>
                      <span style={{ width: '16px', height: '16px', display: 'inline-flex' }}>
                        <SuitMark suit={s} />
                      </span>
                      <span>{g.lang === 'bn' ? SUIT_LABEL[s].bn : SUIT_LABEL[s].en}</span>
                    </button>
                  ))}
                  {g.canSeventhCard && (
                    <button class="np-btn np-btn-primary" onClick={g.chooseSeventhCardTrump}>
                      {t.seventhCard}
                    </button>
                  )}
                </>
              ) : hand.phase === 'DOUBLE_REDOUBLE' && (g.canDouble || g.canPassDouble || g.canRedouble || g.canPassRedouble || g.canSingleHand) ? (
                <>
                  <span class="np-action-label is-accent">{t.doubleRedouble}</span>
                  {g.canDouble && (
                    <button class="np-btn np-btn-primary np-btn-sm" onClick={() => g.dispatch({ type: 'DOUBLE' })}>
                      {t.double}
                    </button>
                  )}
                  {g.canPassDouble && (
                    <button class="np-btn np-btn-sm" onClick={() => g.dispatch({ type: 'PASS_DOUBLE' })}>
                      {t.pass}
                    </button>
                  )}
                  {g.canRedouble && (
                    <button class="np-btn np-btn-primary np-btn-sm" onClick={() => g.dispatch({ type: 'REDOUBLE' })}>
                      {t.redouble}
                    </button>
                  )}
                  {g.canPassRedouble && (
                    <button class="np-btn np-btn-sm" onClick={() => g.dispatch({ type: 'PASS_REDOUBLE' })}>
                      {t.pass}
                    </button>
                  )}
                  {g.canSingleHand && (
                    <button class="np-btn np-btn-ink np-btn-sm" onClick={() => g.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                      {t.singleHand}
                    </button>
                  )}
                </>
              ) : hand.phase === 'PLAYING' && g.isMyTurn ? (
                <>
                  <span class="np-action-label is-accent">{t.yourTurnLead}</span>
                  {g.canRevealTrump && (
                    <button class="np-btn np-btn-primary np-btn-sm" onClick={g.revealTrump}>
                      {t.revealTrump}
                    </button>
                  )}
                  {g.canDeclarePair && (
                    <button class="np-btn np-btn-ink np-btn-sm" onClick={g.declarePair}>
                      {t.declarePair}
                    </button>
                  )}
                </>
              ) : (
                <span class="np-action-label">
                  {t.waitingFor} {g.seatLabel(hand.turnSeat)}…
                </span>
              )}
            </div>
          )}

          {/* South (Player Hand) */}
          <section class="np-hand-area" aria-label="Your hand">
            <div class="np-south-identity">
              <AvatarGlyph avatarKey={g.avatarKey} size={18} />
              <strong>{g.nickname || 'You'}</strong>
              <span class="np-badge">{myTeam === 0 ? t.teamA : t.teamB}</span>
              {hand?.dealer === g.mySeat && <span class="np-mini-flag">D</span>}
              {hand?.highestBidder === g.mySeat && hand.highestBid !== null && (
                <span class="np-mini-flag is-accent">B{hand.highestBid}</span>
              )}
              {hand?.singleHandSeat === g.mySeat && <span class="np-mini-flag is-accent">1H</span>}
              {hand?.pairDeclaredBySeat === g.mySeat && <span class="np-mini-flag is-accent">KQ</span>}
              {mySpeech && <div class="np-speech is-above">{mySpeech}</div>}
            </div>

            <div class="np-hand-row">
              {g.sortedHand.map((card) => {
                const playable = g.legalPlayableIds.has(card.id);
                const dim = Boolean(hand?.phase === 'PLAYING' && g.isMyTurn && !playable);
                const hiddenSeventh = Boolean(
                  hand && !hand.trumpRevealed && hand.myHiddenSeventhCardId === card.id
                );
                return (
                  <div class="np-hand-slot" key={card.id}>
                    <PosterCard
                      card={card}
                      points={g.pointsOf(card)}
                      playable={playable}
                      dim={dim}
                      hiddenSeventh={hiddenSeventh}
                      size={handCardSize}
                      onClick={() => g.playCard(card.id)}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* Side-Docked Collapsible Activity Ledger */}
        {showLedger && (
          <aside class="np-ledger-pane" aria-label={t.activityLog}>
            <div class="np-ledger-head">
              <span class="np-eyebrow">{t.activityLog}</span>
              <button class="np-btn-icon" style={{ width: '24px', height: '24px' }} onClick={() => setShowLedger(false)} aria-label={t.close}>
                <Icon name="close" />
              </button>
            </div>

            {hand && hand.bidHistory.length > 0 && (
              <div class="np-ledger-section">
                <span class="np-eyebrow">{t.bidHistory}</span>
                <div class="np-ledger-bids">
                  {hand.bidHistory.map((b, i) => (
                    <span class={`np-bid-chip${b.bid === 'PASS' ? ' is-pass' : ''}`} key={i}>
                      S{b.seat + 1}:{b.bid === 'PASS' ? 'P' : b.bid}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div class="np-ledger-scroll">
              <span class="np-eyebrow" style={{ marginBottom: '4px' }}>{t.events}</span>
              {g.eventLog.length === 0 ? (
                <div style={{ fontSize: '12px', color: 'var(--ink-muted)', paddingTop: '8px' }}>
                  No events recorded yet.
                </div>
              ) : (
                g.eventLog.map((line, i) => (
                  <div class="np-log-entry" key={`${i}-${line}`}>
                    <span class="np-log-idx">{String(g.eventLog.length - i).padStart(2, '0')}</span>
                    <span>{line}</span>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Last Trick Modal */}
      {showLastTrick && (
        <div class="np-backdrop" onClick={() => setShowLastTrick(false)}>
          <div class="np-modal" style={{ maxWidth: '380px' }} role="dialog" aria-modal="true" aria-label={t.lastTrick} onClick={(e) => e.stopPropagation()}>
            <div class="np-modal-head">
              <h2 class="np-modal-title">{t.lastTrick}</h2>
              <button class="np-btn-icon" onClick={() => setShowLastTrick(false)} aria-label={t.close}>
                <Icon name="close" />
              </button>
            </div>
            <div class="np-modal-body">
              {hand?.lastCompletedTrick ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span class="np-badge">TRK #{hand.lastCompletedTrick.index + 1}</span>
                    <span class="np-badge np-badge-accent">
                      {g.seatLabel(hand.lastCompletedTrick.winner ?? 0)} · +{hand.lastCompletedTrick.points} PTS
                    </span>
                  </div>
                  <div class="np-last-trick-grid">
                    <div />
                    <div class="np-lt-cell">
                      <span class="np-eyebrow">{g.seatLabel(g.partnerSeat)}</span>
                      {hand.lastCompletedTrick.plays.find((p) => p.seat === g.partnerSeat) && (
                        <PosterCard
                          card={hand.lastCompletedTrick.plays.find((p) => p.seat === g.partnerSeat)!.card}
                          size="xs"
                          winner={hand.lastCompletedTrick.winner === g.partnerSeat}
                        />
                      )}
                    </div>
                    <div />
                    <div class="np-lt-cell">
                      <span class="np-eyebrow">{g.seatLabel(g.leftSeat)}</span>
                      {hand.lastCompletedTrick.plays.find((p) => p.seat === g.leftSeat) && (
                        <PosterCard
                          card={hand.lastCompletedTrick.plays.find((p) => p.seat === g.leftSeat)!.card}
                          size="xs"
                          winner={hand.lastCompletedTrick.winner === g.leftSeat}
                        />
                      )}
                    </div>
                    <div class="mono" style={{ fontSize: '12px', color: 'var(--accent)', fontWeight: 600 }}>
                      +{hand.lastCompletedTrick.points}
                    </div>
                    <div class="np-lt-cell">
                      <span class="np-eyebrow">{g.seatLabel(g.rightSeat)}</span>
                      {hand.lastCompletedTrick.plays.find((p) => p.seat === g.rightSeat) && (
                        <PosterCard
                          card={hand.lastCompletedTrick.plays.find((p) => p.seat === g.rightSeat)!.card}
                          size="xs"
                          winner={hand.lastCompletedTrick.winner === g.rightSeat}
                        />
                      )}
                    </div>
                    <div />
                    <div class="np-lt-cell">
                      <span class="np-eyebrow">{g.seatLabel(g.mySeat)}</span>
                      {hand.lastCompletedTrick.plays.find((p) => p.seat === g.mySeat) && (
                        <PosterCard
                          card={hand.lastCompletedTrick.plays.find((p) => p.seat === g.mySeat)!.card}
                          size="xs"
                          winner={hand.lastCompletedTrick.winner === g.mySeat}
                        />
                      )}
                    </div>
                    <div />
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--ink-muted)', fontSize: '13px' }}>
                  {t.noTrickYet}
                </div>
              )}
            </div>
            <div class="np-modal-foot">
              <button class="np-btn np-btn-ink" onClick={() => setShowLastTrick(false)}>{t.close}</button>
            </div>
          </div>
        </div>
      )}

      {/* Hand Over / Match Over Ledger Overlay */}
      {hand && (hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') && hand.outcome && (
        <div class="np-backdrop">
          <div class="np-modal" role="dialog" aria-modal="true" aria-label={phaseText}>
            <div class="np-modal-head">
              <div>
                <div class="np-eyebrow" style={{ marginBottom: '2px' }}>
                  Hand #{hand.handNumber} · {hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver}
                </div>
                <h2 class="np-modal-title">
                  {hand.phase === 'MATCH_OVER'
                    ? `${view?.winnerTeam === 0 ? t.teamA : t.teamB} Wins`
                    : hand.outcome.type === 'REDEAL'
                      ? t.redeal
                      : hand.outcome.madeContract
                        ? t.madeContract
                        : t.failedContract}
                </h2>
              </div>
              <span
                class={`np-badge${
                  hand.outcome.type === 'SCORED' && hand.outcome.madeContract ? ' np-badge-accent' : ' np-badge-ink'
                }`}
              >
                {hand.outcome.type === 'REDEAL' ? 'REDEAL' : hand.outcome.madeContract ? 'MADE' : 'SET'}
              </span>
            </div>

            <div class="np-modal-body">
              {hand.outcome.type === 'REDEAL' ? (
                <div style={{ fontSize: '13px', color: 'var(--ink-soft)' }}>
                  Reason: <span class="mono">{hand.outcome.reason.replace(/_/g, ' ')}</span>
                </div>
              ) : (
                <div class="np-outcome-stats">
                  <div class="np-stat-cell">
                    <span class="np-eyebrow">{t.bidderPts}</span>
                    <span class="np-stat-val mono">{hand.outcome.bidderPoints}</span>
                  </div>
                  <div class="np-stat-cell">
                    <span class="np-eyebrow">{t.target}</span>
                    <span class="np-stat-val mono">{hand.outcome.effectiveTarget}</span>
                  </div>
                  <div class="np-stat-cell">
                    <span class="np-eyebrow">{t.defenderPts}</span>
                    <span class="np-stat-val mono">{hand.outcome.defenderPoints}</span>
                  </div>
                  <div class="np-stat-cell">
                    <span class="np-eyebrow">{t.mult}</span>
                    <span class="np-stat-val mono">×{hand.doubleLevel}</span>
                  </div>
                  <div class="np-stat-cell">
                    <span class="np-eyebrow">{t.delta}</span>
                    <span
                      class="np-stat-val mono"
                      style={{ color: hand.outcome.gamePointsDelta >= 0 ? 'var(--ok)' : 'var(--accent)' }}
                    >
                      {hand.outcome.gamePointsDelta >= 0 ? `+${hand.outcome.gamePointsDelta}` : hand.outcome.gamePointsDelta}
                    </span>
                  </div>
                  <div class="np-stat-cell">
                    <span class="np-eyebrow">Match</span>
                    <span class="np-stat-val mono" style={{ fontSize: '18px' }}>
                      {view?.teamScores[0] ?? 0} : {view?.teamScores[1] ?? 0}
                    </span>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--ink-muted)' }}>
                <span>
                  {t.teamA}: <strong class="mono" style={{ color: 'var(--ink)' }}>{view?.teamScores[0] ?? 0}</strong>
                </span>
                <span>
                  {t.teamB}: <strong class="mono" style={{ color: 'var(--ink)' }}>{view?.teamScores[1] ?? 0}</strong>
                </span>
              </div>
            </div>

            <div class="np-modal-foot">
              <button class="np-btn" onClick={g.leaveToHome}>{t.leave}</button>
              {hand.phase === 'MATCH_OVER' ? (
                <button class="np-btn np-btn-primary" onClick={g.rematch}>{t.rematch} →</button>
              ) : (
                <button class="np-btn np-btn-primary" onClick={g.nextHand}>{t.nextHand} →</button>
              )}
            </div>
          </div>
        </div>
      )}

      {renderSettingsModal()}
      {renderHowToModal()}
      {toast && <div class="np-toast">{toast}</div>}
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
