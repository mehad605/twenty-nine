import { render, type ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { useGameController, type LabLang } from '@lab/shared/useGameController';
import type { Card, GameRules, Seat, Suit, Trick } from '@twenty9/engine';

const SUIT_GLYPH: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

const SUIT_NAME: Record<Suit, Record<LabLang, string>> = {
  S: { en: 'Spades', bn: 'ইস্কাবন' },
  H: { en: 'Hearts', bn: 'হরতন' },
  D: { en: 'Diamonds', bn: 'রুইতন' },
  C: { en: 'Clubs', bn: 'চিড়িতন' }
};

const AVATAR_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const;

const EMOTES: Record<LabLang, string[]> = {
  en: ['Well played!', 'Nice trump!', 'Good partner', 'One moment', 'Oops!', 'GG!'],
  bn: ['দারুণ খেলেছেন!', 'চমৎকার ট্রাম্প!', 'ভালো সঙ্গী', 'একটু অপেক্ষা', 'উফ!', 'সাবাশ!']
};

const SAMPLE_HAND: Card[] = [
  { id: 'JS', suit: 'S', rank: 'J' },
  { id: '9H', suit: 'H', rank: '9' },
  { id: 'AD', suit: 'D', rank: 'A' },
  { id: '10C', suit: 'C', rank: '10' },
  { id: 'KH', suit: 'H', rank: 'K' }
];

const COPY = {
  en: {
    brandSub: 'Classic 29 Card Parlor',
    kicker: 'Est. Dhaka Afternoon',
    heroTitleA: 'A sunlit table',
    heroTitleEm: 'for Twenty-Nine',
    heroSub:
      'Pull up a cane chair on the verandah. Classic four-player partnership 29 with hidden trump, crisp ivory cards, and quiet tea-table grace.',
    stat1: '32 Cards',
    stat1Sub: 'J · 9 · A · 10 high',
    stat2: '28 + 1',
    stat2Sub: 'Points & last trick',
    stat3: 'Zero Server',
    stat3Sub: 'Peer & local play',
    trayCap: 'Hidden Trump',
    trayCap2: 'Live Sample Hand',
    folioTitle: 'Pull up a chair',
    folioTag: 'New Session',
    nameLabel: 'Your Name',
    avatarLabel: 'Parlor Seal',
    practiceBots: 'Practice vs Bots',
    hostOnline: 'Host Online',
    hostLan: 'Local Wi-Fi',
    joinPlaceholder: 'Room code (e.g. DHK-29A)',
    joinBtn: 'Join',
    friends: 'Friends',
    rules: 'Rules',
    settings: 'Settings',
    onlineNote: 'friends on the verandah',
    lobbyCopy: 'Copy Code',
    lobbyCopied: 'Copied',
    lock: 'Lock Room',
    unlock: 'Unlock',
    locked: 'Locked',
    unlocked: 'Open',
    startMatch: 'Start Match',
    leave: 'Leave',
    houseRules: 'House Rules',
    pickSeatHint: 'Tap any brass plaque to take your seat',
    teamA: 'Team A',
    teamB: 'Team B',
    partnerLabel: 'Partner',
    hand: 'Hand',
    trumpHidden: 'Trump Hidden',
    trumpLabel: 'Trump',
    bidLabel: 'Bid',
    targetLabel: 'Target',
    lastTrick: 'Last Trick',
    log: 'Log',
    emotes: 'Emotes',
    yourTurn: 'Your Turn',
    waiting: 'Thinking',
    bidTurn: 'Your Bid',
    bidWait: 'Bidding Open',
    chooseTrumpTitle: 'Choose Hidden Trump',
    chooseTrumpSub: 'Only you see this suit until revealed',
    seventhCard: '7th Card Trump',
    doubleTitle: 'Double or Single Hand',
    double: 'Double ×2',
    redouble: 'Redouble ×4',
    pass: 'Pass',
    singleHand: 'Single Hand',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare Pair (K+Q)',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    backParlor: 'Back to Parlor',
    contractMade: 'Contract Made',
    contractFailed: 'Contract Failed',
    redeal: 'Hand Redealt',
    matchOver: 'Match Complete',
    bidderPts: 'Bidder Pts',
    defenderPts: 'Defender Pts',
    scoreDelta: 'Score Delta',
    eventLogTitle: 'Parlor Ledger',
    bidTapeTitle: 'Bid Tape',
    tricksTitle: 'Tricks Won',
    noEvents: 'Events will appear here once cards are dealt.'
  },
  bn: {
    brandSub: 'ক্লাসিক ২৯ তাসের আসর',
    kicker: 'ঢাকা বিকেলের আড্ডা',
    heroTitleA: 'রোদেলা বারান্দায়',
    heroTitleEm: 'ঊনত্রিশের আসর',
    heroSub:
      'বারান্দার বেতের চেয়ারে বসুন। গোপন ট্রাম্প, ঝকঝকে আইভরি তাস আর চায়ের কাপের আড্ডায় চারজনের চিরচেনা ২৯ খেলা।',
    stat1: '৩২ তাস',
    stat1Sub: 'J · 9 · A · 10 বড়',
    stat2: '২৮ + ১',
    stat2Sub: 'পয়েন্ট ও শেষ হাত',
    stat3: 'সার্ভারহীন',
    stat3Sub: 'অনলাইন ও ওয়াই-ফাই',
    trayCap: 'গোপন ট্রাম্প',
    trayCap2: 'নমুনা হাত',
    folioTitle: 'আসরে যোগ দিন',
    folioTag: 'নতুন খেলা',
    nameLabel: 'আপনার নাম',
    avatarLabel: 'আসরের প্রতীক',
    practiceBots: 'বটের সাথে খেলুন',
    hostOnline: 'অনলাইন টেবিল',
    hostLan: 'লোকাল ওয়াই-ফাই',
    joinPlaceholder: 'রুম কোড (যেমন DHK-29A)',
    joinBtn: 'যোগ দিন',
    friends: 'বন্ধুরা',
    rules: 'নিয়মাবলি',
    settings: 'সেটিংস',
    onlineNote: 'জন বন্ধু বারান্দায়',
    lobbyCopy: 'কোড কপি',
    lobbyCopied: 'কপি হয়েছে',
    lock: 'রুম লক',
    unlock: 'আনলক',
    locked: 'লক করা',
    unlocked: 'খোলা',
    startMatch: 'খেলা শুরু করুন',
    leave: 'বের হন',
    houseRules: 'টেবিলের নিয়ম',
    pickSeatHint: 'আসন নিতে যেকোনো প্লেটে ট্যাপ করুন',
    teamA: 'দল এ',
    teamB: 'দল বি',
    partnerLabel: 'সঙ্গী',
    hand: 'রাউন্ড',
    trumpHidden: 'ট্রাম্প গোপন',
    trumpLabel: 'ট্রাম্প',
    bidLabel: 'ডাক',
    targetLabel: 'লক্ষ্য',
    lastTrick: 'শেষ হাত',
    log: 'খাতা',
    emotes: 'ভাব',
    yourTurn: 'আপনার চাল',
    waiting: 'ভাবছে',
    bidTurn: 'আপনার ডাক',
    bidWait: 'ডাক চলছে',
    chooseTrumpTitle: 'গোপন ট্রাম্প বাছাই',
    chooseTrumpSub: 'প্রকাশের আগ পর্যন্ত শুধু আপনিই দেখবেন',
    seventhCard: '৭ম তাস ট্রাম্প',
    doubleTitle: 'ডাবল বা সিঙ্গেল হ্যান্ড',
    double: 'ডাবল ×২',
    redouble: 'রিডাবল ×৪',
    pass: 'পাস',
    singleHand: 'সিঙ্গেল হ্যান্ড',
    revealTrump: 'ট্রাম্প দেখান',
    declarePair: 'জোড়া ঘোষণা (K+Q)',
    nextHand: 'পরের রাউন্ড',
    rematch: 'আবার খেলুন',
    backParlor: 'মূল পাতায়',
    contractMade: 'ডাক পূর্ণ',
    contractFailed: 'ডাক ব্যর্থ',
    redeal: 'পুনরায় বাটোয়ারা',
    matchOver: 'ম্যাচ সমাপ্ত',
    bidderPts: 'ডাকদার পয়েন্ট',
    defenderPts: 'বিপক্ষ পয়েন্ট',
    scoreDelta: 'স্কোর পরিবর্তন',
    eventLogTitle: 'আসরের খাতা',
    bidTapeTitle: 'ডাকের ক্রম',
    tricksTitle: 'জেতা হাত',
    noEvents: 'তাস বাটোয়ারার পর বিবরণ দেখা যাবে।'
  }
} as const;

function BrassCorner({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const gradId = `brassGrad-${pos}`;
  return (
    <span class={`brass-corner ${pos}`} aria-hidden="true">
      <svg viewBox="0 0 28 28" fill="none">
        <defs>
          <linearGradient id={gradId} x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ebd08a" />
            <stop offset="50%" stop-color="#c89b3c" />
            <stop offset="100%" stop-color="#926d1f" />
          </linearGradient>
        </defs>
        <path
          d="M2 26V6C2 3.79 3.79 2 6 2H26V8H11C9.34 8 8 9.34 8 11V26H2Z"
          fill={`url(#${gradId})`}
          stroke="#725314"
          stroke-width="0.9"
        />
        <circle cx="5.2" cy="5.2" r="1.4" fill="#5e430e" />
        <circle cx="21" cy="5" r="1.1" fill="#5e430e" />
        <circle cx="5" cy="21" r="1.1" fill="#5e430e" />
      </svg>
    </span>
  );
}

function AvatarGlyph({ avatarKey }: { avatarKey: string }) {
  switch (avatarKey) {
    case 'p1':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 11h11v4a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5v-4Z" />
          <path d="M16 12h1.5a2.5 2.5 0 0 1 0 5H16" />
          <path d="M8 7c0-1.5 1-2 1-3M12 7c0-1.5 1-2 1-3" />
        </svg>
      );
    case 'p2':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 4c-2.5 3-3 6 0 10 3-4 2.5-7 0-10Z" />
          <path d="M5 11c2.5 0 5 1.8 7 5-3.2.8-6-.4-7-5Z" />
          <path d="M19 11c-2.5 0-5 1.8-7 5 3.2.8 6-.4 7-5Z" />
          <path d="M7 19h10" />
        </svg>
      );
    case 'p3':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 17l2-9 4 4 2-6 2 6 4-4 2 9H4Z" />
          <path d="M5 20h14" />
        </svg>
      );
    case 'p4':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="12,3 20,12 12,21 4,12" />
          <line x1="12" y1="3" x2="12" y2="21" />
          <line x1="4" y1="12" x2="20" y2="12" />
        </svg>
      );
    case 'p5':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 4a6 6 0 0 1 6 6c0 4-3 6-3 8H9c0-2-3-4-3-8a6 6 0 0 1 6-6Z" />
          <path d="M9.5 21h5" />
          <circle cx="12" cy="10" r="1.5" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="7" />
          <path d="M12 5v14M5 12h14" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
      );
  }
}

function CourtArtwork({ rank, suit }: { rank: Card['rank']; suit: Suit }) {
  const glyph = SUIT_GLYPH[suit];
  return (
    <svg class="court-medallion" viewBox="0 0 42 56" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="38" height="52" rx="4" stroke="rgba(200,155,60,0.65)" stroke-width="1.1" fill="rgba(200,155,60,0.06)" />
      {rank === 'K' && (
        <>
          <path d="M10 22L13 13L17.5 18L21 11L24.5 18L29 13L32 22H10Z" fill="rgba(200,155,60,0.28)" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
          <line x1="10" y1="25" x2="32" y2="25" stroke="currentColor" stroke-width="1.2" />
          <text x="21" y="42" text-anchor="middle" font-size="16" fill="currentColor">{glyph}</text>
        </>
      )}
      {rank === 'Q' && (
        <>
          <path d="M21 11C18 15 17.5 19 21 23C24.5 19 24 15 21 11Z" fill="rgba(200,155,60,0.3)" stroke="currentColor" stroke-width="1.3" />
          <path d="M11 20C14 19.5 17 21 21 24C25 21 28 19.5 31 20C28 24.5 24.5 25.5 21 25.5C17.5 25.5 14 24.5 11 20Z" fill="rgba(200,155,60,0.18)" stroke="currentColor" stroke-width="1.2" />
          <text x="21" y="42" text-anchor="middle" font-size="16" fill="currentColor">{glyph}</text>
        </>
      )}
      {rank === 'J' && (
        <>
          <path d="M12 24L21 10L30 24L21 20L12 24Z" fill="rgba(200,155,60,0.28)" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" />
          <circle cx="21" cy="11" r="1.8" fill="currentColor" />
          <text x="21" y="42" text-anchor="middle" font-size="16" fill="currentColor">{glyph}</text>
        </>
      )}
    </svg>
  );
}

function PlayingCard({
  card,
  size = 'md',
  faceDown = false,
  isSeventh = false,
  showPoints = false,
  points = 0
}: {
  card?: Card;
  size?: 'sm' | 'md' | 'lg';
  faceDown?: boolean;
  isSeventh?: boolean;
  showPoints?: boolean;
  points?: number;
}) {
  const sizeClass = size === 'sm' ? 'size-sm' : size === 'lg' ? 'size-lg' : '';
  if (faceDown || !card) {
    return (
      <div class={`playing-card card-back ${sizeClass}`} aria-label="Hidden card">
        <div class="card-back-emblem">২৯</div>
      </div>
    );
  }
  const isCourt = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  return (
    <div class={`playing-card suit-${card.suit} ${sizeClass}`}>
      <span class="card-inner-frame" aria-hidden="true" />
      <div class="card-corner">
        <span class="card-rank">{card.rank}</span>
        <span class="card-pip-sm">{SUIT_GLYPH[card.suit]}</span>
      </div>
      {showPoints && points > 0 && <span class="card-pt-dot tabular">+{points}</span>}
      <div class="card-center">
        {isCourt ? (
          <CourtArtwork rank={card.rank} suit={card.suit} />
        ) : (
          <span class="card-pip-hero">{SUIT_GLYPH[card.suit]}</span>
        )}
      </div>
      {isSeventh && <span class="card-seventh-seal">7th</span>}
      <div class="card-corner bottom">
        <span class="card-rank">{card.rank}</span>
        <span class="card-pip-sm">{SUIT_GLYPH[card.suit]}</span>
      </div>
    </div>
  );
}

function SwitchToggle({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      class={`parlor-switch ${checked ? 'on' : ''}`}
      onClick={onToggle}
    />
  );
}

function VariantApp() {
  const gc = useGameController('Guest');
  const t = COPY[gc.lang];

  const [joinInput, setJoinInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showLastTrick, setShowLastTrick] = useState(false);
  const [showEmotes, setShowEmotes] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(gc.roomCode);
    } catch {
      // ignore clipboard errors in restricted frames
    }
    setCopied(true);
    showToast(`${t.lobbyCopied}: ${gc.roomCode}`);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleJoinSubmit = (e: Event) => {
    e.preventDefault();
    gc.joinLobby(joinInput || 'DHK-29A-74K');
  };

  const onlineFriendsCount = gc.friends.filter((f) => f.status !== 'offline').length;

  const view = gc.view;
  const hand = view?.hand ?? null;
  const partnerSeat = gc.partnerSeat;
  const leftSeat = gc.leftSeat;
  const rightSeat = gc.rightSeat;
  const mySeat = gc.mySeat;

  const profileOf = (seat: Seat) => gc.seats.find((s) => s.seat === seat)!;

  const getPlayedBySeat = (seat: Seat) =>
    hand?.currentTrick.plays.find((p) => p.seat === seat) ?? null;

  const renderSeatBidTag = (seat: Seat) => {
    if (!hand) return null;
    if (hand.phase === 'BIDDING') {
      if (hand.highestBidder === seat && hand.highestBid !== null) {
        return <span class="bid-chip-mini tabular">{hand.highestBid}</span>;
      }
      if (hand.passedBidders.includes(seat)) {
        return <span class="bid-chip-mini pass">{t.pass}</span>;
      }
    }
    if (hand.highestBidder === seat && hand.highestBid !== null && hand.phase !== 'BIDDING') {
      return <span class="bid-chip-mini tabular">{hand.highestBid}</span>;
    }
    return null;
  };

  const renderTableSeat = (seat: Seat, posClass: string) => {
    const p = profileOf(seat);
    const team = gc.teamOfSeat(seat);
    const isTurn = hand?.turnSeat === seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER';
    const isDealer = hand?.dealer === seat;
    const count = hand?.cardCounts[seat] ?? 0;
    const speech = gc.activeSpeech[seat];

    return (
      <div class={`seat-plate ${posClass} ${isTurn ? 'active-turn' : ''}`}>
        {isDealer && <span class="dealer-disc" title="Dealer">D</span>}
        <div class={`avatar-disc team-${team}`}>
          <AvatarGlyph avatarKey={p.avatarKey} />
        </div>
        <div class="seat-plate-info">
          <div class="seat-plate-name">{p.name}</div>
          <div class="seat-plate-meta">
            <span class="card-count-pips" aria-label={`${count} cards`}>
              {Array.from({ length: Math.min(count, 8) }).map((_, i) => (
                <span key={i} class="card-count-pip" />
              ))}
            </span>
            {renderSeatBidTag(seat)}
          </div>
        </div>
        {speech && <div class="speech-bubble">{speech}</div>}
      </div>
    );
  };

  const renderTrickCardSlot = (seat: Seat, slotClass: string) => {
    const play = getPlayedBySeat(seat);
    if (!play) return <div class={`trick-slot ${slotClass}`} />;
    const pts = gc.pointsOf(play.card);
    const isWinner = hand?.currentTrick.winner === seat;
    return (
      <div class={`trick-slot ${slotClass}`}>
        <div class={`trick-slot-played ${isWinner ? 'is-winner' : ''}`}>
          <PlayingCard card={play.card} size="md" />
          {pts > 0 && <span class="trick-pt-tag tabular">+{pts}</span>}
        </div>
      </div>
    );
  };

  const renderTopUtilityBar = (showHomeBrand = true) => (
    <header class="topbar">
      <button
        type="button"
        class="brand-mark"
        onClick={() => (gc.screen === 'table' ? gc.leaveToHome() : gc.setScreen('home'))}
      >
        <span class="brand-seal">২৯</span>
        {showHomeBrand && (
          <span class="brand-text">
            <span class="brand-name">Dhaka Parlor</span>
            <span class="brand-sub">{t.brandSub}</span>
          </span>
        )}
      </button>

      <div class="topbar-actions">
        <div class="lang-pill" role="group" aria-label="Language toggle">
          <button type="button" class={gc.lang === 'en' ? 'active' : ''} onClick={() => gc.lang !== 'en' && gc.toggleLang()}>
            EN
          </button>
          <button type="button" class={gc.lang === 'bn' ? 'active' : ''} onClick={() => gc.lang !== 'bn' && gc.toggleLang()}>
            বাং
          </button>
        </div>
        <button type="button" class="btn btn-sm" onClick={() => setShowFriends(true)}>
          {t.friends}
          <span class="count-dot tabular">{onlineFriendsCount}</span>
        </button>
        <button type="button" class="btn btn-sm" onClick={() => setShowRules(true)}>
          {t.rules}
        </button>
        <button type="button" class="btn btn-sm" onClick={() => setShowSettings(true)}>
          {t.settings}
        </button>
      </div>
    </header>
  );

  const renderRuleRow = (
    label: string,
    hint: string,
    control: ComponentChildren
  ) => (
    <div class="rule-row">
      <div>
        <span class="rule-label">{label}</span>
        <span class="rule-hint">{hint}</span>
      </div>
      {control}
    </div>
  );

  const renderHouseRulesContent = (rules: GameRules) => (
    <div class="rules-scroll">
      {renderRuleRow(
        'Play Direction',
        'Traditional counter-clockwise or clockwise',
        <div class="seg-group">
          <button type="button" class={rules.direction === 'CCW' ? 'active' : ''} onClick={() => gc.updateRules({ direction: 'CCW' })}>CCW</button>
          <button type="button" class={rules.direction === 'CW' ? 'active' : ''} onClick={() => gc.updateRules({ direction: 'CW' })}>CW</button>
        </div>
      )}
      {renderRuleRow(
        'Minimum Bid',
        'Opening auction floor',
        <div class="seg-group">
          <button type="button" class={rules.minBid === 15 ? 'active' : ''} onClick={() => gc.updateRules({ minBid: 15 })}>15</button>
          <button type="button" class={rules.minBid === 16 ? 'active' : ''} onClick={() => gc.updateRules({ minBid: 16 })}>16</button>
        </div>
      )}
      {renderRuleRow(
        'Last Trick Bonus',
        'Final trick awards +1 point (29 total)',
        <SwitchToggle label="Last Trick Bonus" checked={rules.lastTrickBonus} onToggle={() => gc.updateRules({ lastTrickBonus: !rules.lastTrickBonus })} />
      )}
      {renderRuleRow(
        '7th Card Trump',
        'Lock the 7th dealt card as hidden trump',
        <SwitchToggle label="7th Card Trump" checked={rules.allowSeventhCardTrump} onToggle={() => gc.updateRules({ allowSeventhCardTrump: !rules.allowSeventhCardTrump })} />
      )}
      {renderRuleRow(
        'Single Hand',
        'One player bids to win all 8 tricks alone',
        <SwitchToggle label="Single Hand" checked={rules.allowSingleHand} onToggle={() => gc.updateRules({ allowSingleHand: !rules.allowSingleHand })} />
      )}
      {renderRuleRow(
        'Double & Redouble',
        'Allow ×2 / ×4 stakes before play',
        <SwitchToggle label="Double & Redouble" checked={rules.allowDoubleRedouble} onToggle={() => gc.updateRules({ allowDoubleRedouble: !rules.allowDoubleRedouble })} />
      )}
      {renderRuleRow(
        'Auto-Double (21+)',
        'Automatically double bids of 21 or higher',
        <SwitchToggle label="Auto-Double" checked={rules.autoDoubleHighBid} onToggle={() => gc.updateRules({ autoDoubleHighBid: !rules.autoDoubleHighBid })} />
      )}
      {renderRuleRow(
        'All Pass Action',
        'When every player passes first bid',
        <div class="seg-group">
          <button type="button" class={rules.allPassAction === 'REDEAL' ? 'active' : ''} onClick={() => gc.updateRules({ allPassAction: 'REDEAL' })}>Redeal</button>
          <button type="button" class={rules.allPassAction === 'FORCED_DEALER_MIN_BID' ? 'active' : ''} onClick={() => gc.updateRules({ allPassAction: 'FORCED_DEALER_MIN_BID' })}>Dealer</button>
        </div>
      )}
      {renderRuleRow(
        'Pair Timing',
        'When K+Q trump pair can be declared',
        <div class="seg-group">
          <button type="button" class={rules.pairTiming === 'AFTER_TEAM_TRICK_WIN' ? 'active' : ''} onClick={() => gc.updateRules({ pairTiming: 'AFTER_TEAM_TRICK_WIN' })}>After Win</button>
          <button type="button" class={rules.pairTiming === 'ANY_TIME_AFTER_REVEAL' ? 'active' : ''} onClick={() => gc.updateRules({ pairTiming: 'ANY_TIME_AFTER_REVEAL' })}>Anytime</button>
        </div>
      )}
      {renderRuleRow(
        'Must Reveal When Void',
        'Force trump reveal if unable to follow suit',
        <SwitchToggle label="Must Reveal When Void" checked={rules.mustRevealWhenVoid} onToggle={() => gc.updateRules({ mustRevealWhenVoid: !rules.mustRevealWhenVoid })} />
      )}
      {renderRuleRow(
        'Must Overtrump',
        'Require beating an existing trump on table',
        <SwitchToggle label="Must Overtrump" checked={rules.mustOvertrump} onToggle={() => gc.updateRules({ mustOvertrump: !rules.mustOvertrump })} />
      )}
      {renderRuleRow(
        'Zero-Point Redeal',
        'Redeal if initial 4 cards have 0 points',
        <SwitchToggle label="Zero-Point Redeal" checked={rules.redealZeroPointInitialHand} onToggle={() => gc.updateRules({ redealZeroPointInitialHand: !rules.redealZeroPointInitialHand })} />
      )}
      {renderRuleRow(
        'Four Jacks Redeal',
        'Redeal if a hand contains all 4 Jacks',
        <SwitchToggle label="Four Jacks Redeal" checked={rules.redealFourJacks} onToggle={() => gc.updateRules({ redealFourJacks: !rules.redealFourJacks })} />
      )}
      {renderRuleRow(
        'Turn Timer',
        'Seconds allowed per turn',
        <div class="seg-group">
          {([0, 20, 30, 45] as const).map((sec) => (
            <button key={sec} type="button" class={rules.turnTimerSeconds === sec ? 'active' : ''} onClick={() => gc.updateRules({ turnTimerSeconds: sec })}>
              {sec === 0 ? 'Off' : `${sec}s`}
            </button>
          ))}
        </div>
      )}
      {renderRuleRow(
        'Match Target',
        'Win at +target or lose at -target',
        <div class="seg-group">
          {[4, 6, 8].map((n) => (
            <button key={n} type="button" class={rules.matchTargetScore === n ? 'active' : ''} onClick={() => gc.updateRules({ matchTargetScore: n })}>
              ±{n}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  /* ------------------------------------------------------------------------
     HOME SCREEN
     ------------------------------------------------------------------------ */
  const renderHome = () => (
    <>
      {renderTopUtilityBar(true)}
      <main class="home-shell">
        <section class="home-editorial">
          <div class="home-kicker">{t.kicker}</div>
          <h1 class="home-title">
            {t.heroTitleA}
            <br />
            <em>{t.heroTitleEm}</em>
          </h1>
          <p class="home-subtitle">{t.heroSub}</p>

          <div class="showcase-tray" aria-label="Sample fanned hand">
            <BrassCorner pos="tl" />
            <BrassCorner pos="tr" />
            <BrassCorner pos="bl" />
            <BrassCorner pos="br" />
            <div class="tray-fan">
              {SAMPLE_HAND.map((card, i) => {
                const offset = i - 2;
                const rot = offset * 8;
                const ty = Math.abs(offset) * 7;
                return (
                  <div
                    key={card.id}
                    class="tray-fan-slot"
                    style={{ transform: `translateY(${ty}px) rotate(${rot}deg)`, zIndex: i + 1 }}
                  >
                    <PlayingCard card={card} size="lg" showPoints points={gc.pointsOf(card)} />
                  </div>
                );
              })}
              <div
                class="tray-fan-slot"
                style={{ transform: 'translateY(16px) rotate(22deg)', zIndex: 6, marginLeft: '4px' }}
              >
                <PlayingCard faceDown size="lg" />
              </div>
            </div>
            <div class="showcase-caption">
              <span>{t.trayCap2}</span>
              <span class="sep">◆</span>
              <span>{t.trayCap}</span>
            </div>
          </div>

          <div class="home-meta-strip">
            <div class="meta-stat">
              <strong class="tabular">{t.stat1}</strong>
              <span>{t.stat1Sub}</span>
            </div>
            <div class="meta-stat">
              <strong class="tabular">{t.stat2}</strong>
              <span>{t.stat2Sub}</span>
            </div>
            <div class="meta-stat">
              <strong>{t.stat3}</strong>
              <span>{t.stat3Sub}</span>
            </div>
          </div>
        </section>

        <aside class="play-folio">
          <div class="folio-head">
            <h2>{t.folioTitle}</h2>
            <span class="folio-tag">{t.folioTag}</span>
          </div>
          <hr class="brass-rule" />

          <div>
            <label class="field-label" for="parlor-nickname">{t.nameLabel}</label>
            <input
              id="parlor-nickname"
              type="text"
              class="parlor-input"
              maxLength={20}
              value={gc.nickname}
              onInput={(e) => gc.setNickname((e.currentTarget as HTMLInputElement).value)}
              placeholder="Your name"
            />
          </div>

          <div>
            <span class="field-label">{t.avatarLabel}</span>
            <div class="avatar-row">
              {AVATAR_KEYS.map((key) => {
                const selected = gc.avatarKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    class={`avatar-choice ${selected ? 'selected' : ''}`}
                    style={{ color: selected ? '#f3e4bd' : '#1d4636' }}
                    aria-label={`Avatar ${key}`}
                    onClick={() => gc.setAvatarKey(key)}
                  >
                    <AvatarGlyph avatarKey={key} />
                  </button>
                );
              })}
            </div>
          </div>

          <div class="folio-ctas">
            <button type="button" class="btn btn-primary btn-lg" onClick={gc.startBotsMatch}>
              {t.practiceBots}
            </button>
            <div class="folio-cta-row">
              <button type="button" class="btn" onClick={() => gc.createLobby('online')}>
                {t.hostOnline}
              </button>
              <button type="button" class="btn" onClick={() => gc.createLobby('lan')}>
                {t.hostLan}
              </button>
            </div>
          </div>

          <hr class="brass-rule-center" />

          <form class="join-row" onSubmit={handleJoinSubmit}>
            <input
              type="text"
              class="parlor-input join-input"
              value={joinInput}
              onInput={(e) => setJoinInput((e.currentTarget as HTMLInputElement).value.toUpperCase())}
              placeholder={t.joinPlaceholder}
              aria-label="Room code"
            />
            <button type="submit" class="btn btn-brass">
              {t.joinBtn}
            </button>
          </form>

          <div class="folio-foot">
            <span>
              <span class="folio-foot-dot" />
              <strong class="tabular">{onlineFriendsCount}</strong> {t.onlineNote}
            </span>
            <button type="button" class="btn btn-ghost btn-sm" onClick={() => setShowRules(true)}>
              How to play →
            </button>
          </div>
        </aside>
      </main>
    </>
  );

  /* ------------------------------------------------------------------------
     LOBBY SCREEN
     ------------------------------------------------------------------------ */
  const renderLobbySeat = (seat: Seat, posClass: string) => {
    const p = profileOf(seat);
    const team = gc.teamOfSeat(seat);
    const isMe = seat === mySeat;
    const isPartner = seat === gc.partnerSeat;
    return (
      <button
        type="button"
        class={`seat-plaque ${posClass} ${isMe ? 'is-me' : ''}`}
        onClick={() => gc.moveToSeat(seat)}
      >
        <span class={`seat-plaque-team team-${team}`}>{team === 0 ? t.teamA : t.teamB}</span>
        {(isMe || isPartner) && (
          <span class="seat-plaque-badge">{isMe ? 'You' : t.partnerLabel}</span>
        )}
        <div class={`avatar-disc lg team-${team}`}>
          <AvatarGlyph avatarKey={p.avatarKey} />
        </div>
        <div class="seat-plaque-name">{p.name}</div>
        <div class="seat-plaque-sub">
          {p.isBot ? 'Parlor Bot' : p.isHost ? 'Host' : 'Player'} · Seat {seat + 1}
        </div>
      </button>
    );
  };

  const renderLobby = () => (
    <>
      {renderTopUtilityBar(true)}
      <main class="lobby-shell">
        <div class="lobby-header">
          <div class="lobby-code-group">
            <button type="button" class="btn btn-sm" onClick={gc.leaveToHome}>
              ← {t.leave}
            </button>
            <span class="mode-badge">{gc.mode === 'lan' ? t.hostLan : 'Online Parlor'}</span>
            <span class="room-code-plaque tabular">{gc.roomCode}</span>
            <button type="button" class="btn btn-sm" onClick={handleCopyCode}>
              {copied ? t.lobbyCopied : t.lobbyCopy}
            </button>
          </div>
          <div class="lobby-code-group">
            <button
              type="button"
              class={`btn btn-sm ${gc.locked ? 'btn-terracotta' : ''}`}
              onClick={() => gc.setLocked(!gc.locked)}
            >
              {gc.locked ? t.locked : t.unlocked}
            </button>
          </div>
        </div>

        <div class="lobby-grid">
          <section class="verandah-seats-stage" aria-label="Table seating">
            {renderLobbySeat(2, 'lobby-seat-n')}
            {renderLobbySeat(1, 'lobby-seat-w')}
            <div class="mini-table-preview">
              <BrassCorner pos="tl" />
              <BrassCorner pos="tr" />
              <BrassCorner pos="bl" />
              <BrassCorner pos="br" />
              <div class="mini-table-diamond">
                <span>২৯</span>
              </div>
            </div>
            {renderLobbySeat(3, 'lobby-seat-e')}
            {renderLobbySeat(0, 'lobby-seat-s')}

            <div class="lobby-team-legend">
              <span class="legend-chip"><span class="legend-swatch t0" /> {t.teamA} (Seats 1 & 3)</span>
              <span class="legend-chip"><span class="legend-swatch t1" /> {t.teamB} (Seats 2 & 4)</span>
              <span>· {t.pickSeatHint}</span>
            </div>
          </section>

          <aside class="rules-folio">
            <div class="rules-folio-head">
              <h2>{t.houseRules}</h2>
              <span class="folio-tag">Target ±{gc.rules.matchTargetScore}</span>
            </div>
            {renderHouseRulesContent(gc.rules)}
            <div class="rules-actions">
              <button type="button" class="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={gc.startMatchFromLobby}>
                {t.startMatch}
              </button>
              <button type="button" class="btn btn-lg" onClick={gc.leaveToHome}>
                {t.leave}
              </button>
            </div>
          </aside>
        </div>
      </main>
    </>
  );

  /* ------------------------------------------------------------------------
     TABLE SCREEN
     ------------------------------------------------------------------------ */
  const renderPhaseSlip = () => {
    if (!hand) return null;

    if (hand.phase === 'BIDDING') {
      return (
        <div class="action-slip">
          <div class="slip-title">
            <strong>{gc.isMyTurn ? t.bidTurn : t.bidWait}</strong>
            <span class="tabular">
              {hand.highestBid !== null && hand.highestBidder !== null
                ? `High: ${hand.highestBid} by ${gc.seatLabel(hand.highestBidder)}`
                : `Min ${gc.rules.minBid} · Max ${gc.maxBid}`}
            </span>
          </div>
          {gc.isMyTurn ? (
            <div class="slip-controls">
              <div class="bid-grid">
                {gc.canBidAmounts.slice(0, 8).map((amt) => (
                  <button key={amt} type="button" class="bid-btn tabular" onClick={() => gc.placeBid(amt)}>
                    {amt}
                  </button>
                ))}
                {gc.canBidAmounts.length > 8 && (
                  <select
                    class="parlor-input"
                    style={{ width: 'auto', padding: '5px 8px', height: '34px', fontSize: '0.82rem' }}
                    value=""
                    aria-label="Higher bid"
                    onChange={(e) => {
                      const val = Number((e.currentTarget as HTMLSelectElement).value);
                      if (val) gc.placeBid(val);
                    }}
                  >
                    <option value="">More…</option>
                    {gc.canBidAmounts.slice(8).map((amt) => (
                      <option key={amt} value={amt}>{amt}</option>
                    ))}
                  </select>
                )}
              </div>
              {gc.canPassBid && (
                <button type="button" class="btn btn-sm btn-terracotta" onClick={gc.passBid}>
                  {t.pass}
                </button>
              )}
            </div>
          ) : (
            <span class="mode-badge">{gc.seatLabel(hand.turnSeat)} · {t.waiting}…</span>
          )}
        </div>
      );
    }

    if (hand.phase === 'CHOOSE_TRUMP') {
      return (
        <div class="action-slip">
          <div class="slip-title">
            <strong>{t.chooseTrumpTitle}</strong>
            <span>{gc.canChooseTrump ? t.chooseTrumpSub : `${gc.seatLabel(hand.turnSeat)} is selecting trump…`}</span>
          </div>
          {gc.canChooseTrump && (
            <div class="slip-controls">
              {(['S', 'H', 'D', 'C'] as Suit[]).map((suit) => (
                <button key={suit} type="button" class={`suit-pick-btn suit-${suit}`} onClick={() => gc.chooseTrump(suit)}>
                  <span class="glyph">{SUIT_GLYPH[suit]}</span>
                  <span>{SUIT_NAME[suit][gc.lang]}</span>
                </button>
              ))}
              {gc.canSeventhCard && (
                <button type="button" class="btn btn-brass btn-sm" onClick={gc.chooseSeventhCardTrump}>
                  {t.seventhCard}
                </button>
              )}
            </div>
          )}
        </div>
      );
    }

    if (hand.phase === 'DOUBLE_REDOUBLE') {
      return (
        <div class="action-slip">
          <div class="slip-title">
            <strong>{t.doubleTitle}</strong>
            <span>
              {hand.highestBid !== null && hand.highestBidder !== null
                ? `Bid ${hand.highestBid} (${gc.seatLabel(hand.highestBidder)}) · ×${hand.doubleLevel}`
                : `Multiplier ×${hand.doubleLevel}`}
            </span>
          </div>
          <div class="slip-controls">
            {gc.canDouble && (
              <button type="button" class="btn btn-terracotta btn-sm" onClick={() => gc.dispatch({ type: 'DOUBLE' })}>
                {t.double}
              </button>
            )}
            {gc.canPassDouble && (
              <button type="button" class="btn btn-sm" onClick={() => gc.dispatch({ type: 'PASS_DOUBLE' })}>
                {t.pass}
              </button>
            )}
            {gc.canRedouble && (
              <button type="button" class="btn btn-terracotta btn-sm" onClick={() => gc.dispatch({ type: 'REDOUBLE' })}>
                {t.redouble}
              </button>
            )}
            {gc.canPassRedouble && (
              <button type="button" class="btn btn-sm" onClick={() => gc.dispatch({ type: 'PASS_REDOUBLE' })}>
                {t.pass}
              </button>
            )}
            {gc.canSingleHand && (
              <button type="button" class="btn btn-brass btn-sm" onClick={() => gc.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                {t.singleHand}
              </button>
            )}
            {!gc.isMyTurn && <span class="mode-badge">{gc.seatLabel(hand.turnSeat)} · {t.waiting}…</span>}
          </div>
        </div>
      );
    }

    if (hand.phase === 'PLAYING' && (gc.canRevealTrump || gc.canDeclarePair)) {
      return (
        <div class="action-slip" style={{ padding: '7px 14px' }}>
          <div class="slip-title">
            <strong>{t.yourTurn}</strong>
            <span>Optional parlor call before playing a card</span>
          </div>
          <div class="slip-controls">
            {gc.canRevealTrump && (
              <button type="button" class="btn btn-brass btn-sm" onClick={gc.revealTrump}>
                {t.revealTrump}
              </button>
            )}
            {gc.canDeclarePair && (
              <button type="button" class="btn btn-primary btn-sm" onClick={gc.declarePair}>
                {t.declarePair}
              </button>
            )}
          </div>
        </div>
      );
    }

    return null;
  };

  const renderTable = () => {
    if (!view || !hand) return null;
    const myProfile = profileOf(mySeat);
    const myTeam = gc.teamOfSeat(mySeat);
    const trickPts = hand.currentTrick.plays.reduce((acc, p) => acc + gc.pointsOf(p.card), 0);
    const centerStatus =
      hand.phase === 'BIDDING'
        ? hand.highestBid !== null ? `Bid ${hand.highestBid}` : 'Auction'
        : hand.phase === 'CHOOSE_TRUMP'
          ? 'Choosing Trump'
          : hand.phase === 'DOUBLE_REDOUBLE'
            ? `Stakes ×${hand.doubleLevel}`
            : hand.phase === 'PLAYING'
              ? `Trick ${hand.completedTricks.length + 1}/8 · ${trickPts} pts`
              : t.hand;

    const mySpeech = gc.activeSpeech[mySeat];

    return (
      <div class="table-screen">
        {/* Top Score Ledger */}
        <header class="table-ledger">
          <div class="ledger-group">
            <button type="button" class="btn btn-sm" onClick={gc.leaveToHome}>
              ← {t.leave}
            </button>
            <span class="ledger-hand-pill tabular">
              {t.hand} #{hand.handNumber}
            </span>
            <div class="score-duo tabular">
              <span class="score-team">
                <span class="score-team-dot t0" />
                {t.teamA}
                <strong>{view.teamScores[0] >= 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}</strong>
                <span class="pts-sub">({hand.teamCardPoints[0]})</span>
              </span>
              <span class="score-divider" />
              <span class="score-team">
                <span class="score-team-dot t1" />
                {t.teamB}
                <strong>{view.teamScores[1] >= 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}</strong>
                <span class="pts-sub">({hand.teamCardPoints[1]})</span>
              </span>
            </div>
          </div>

          <div class="ledger-group">
            {hand.highestBid !== null && (
              <span class="contract-badge tabular">
                {t.bidLabel} {hand.highestBid}
                {hand.effectiveTarget !== null && hand.effectiveTarget !== hand.highestBid && (
                  <span> → {hand.effectiveTarget}</span>
                )}
                {hand.doubleLevel > 1 && <span class="mult-tag">×{hand.doubleLevel}</span>}
                {hand.singleHandSeat !== null && <span class="mult-tag">1H</span>}
              </span>
            )}

            <span class={`trump-badge ${hand.visibleTrumpSuit ? 'revealed' : 'hidden-seal'}`}>
              {hand.visibleTrumpSuit ? (
                <>
                  <span>{t.trumpLabel}</span>
                  <span class={`suit-${hand.visibleTrumpSuit}`} style={{ fontSize: '1.05rem', lineHeight: 1 }}>
                    {SUIT_GLYPH[hand.visibleTrumpSuit]}
                  </span>
                  {hand.isSeventhCardTrump && <small>(7th)</small>}
                  {!hand.trumpRevealed && <small style={{ opacity: 0.65 }}>· Secret</small>}
                </>
              ) : (
                <>
                  <span>◆</span>
                  <span>{t.trumpHidden}</span>
                  {hand.isSeventhCardTrump && <small>(7th)</small>}
                </>
              )}
            </span>

            {gc.rules.turnTimerSeconds > 0 && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
              <span class={`timer-pill tabular ${gc.turnSecondsLeft <= 7 ? 'urgent' : ''}`}>
                {gc.turnSecondsLeft}s
              </span>
            )}
          </div>

          <div class="ledger-group">
            <button
              type="button"
              class="btn btn-sm"
              disabled={!hand.lastCompletedTrick}
              onClick={() => setShowLastTrick(true)}
            >
              {t.lastTrick}
            </button>
            <button type="button" class="btn btn-sm" onClick={() => setShowLog(true)}>
              {t.log}
            </button>
            <button type="button" class="btn btn-sm" onClick={() => setShowSettings(true)}>
              {t.settings}
            </button>
            <button type="button" class="btn btn-sm" onClick={gc.toggleLang}>
              {gc.lang === 'en' ? 'বাং' : 'EN'}
            </button>
          </div>
        </header>

        {/* Carved Wood Table Stage */}
        <section class="table-stage-wrap">
          <div class="wood-table">
            <BrassCorner pos="tl" />
            <BrassCorner pos="tr" />
            <BrassCorner pos="bl" />
            <BrassCorner pos="br" />

            <div class="baize-surface">
              {renderTableSeat(partnerSeat, 'seat-pos-top')}
              {renderTableSeat(leftSeat, 'seat-pos-left')}

              <div class="trick-arena">
                <div class="trick-diamond-ring" aria-hidden="true" />
                {renderTrickCardSlot(partnerSeat, 'slot-top')}
                {renderTrickCardSlot(leftSeat, 'slot-left')}
                <div class="trick-center-status tabular">{centerStatus}</div>
                {renderTrickCardSlot(rightSeat, 'slot-right')}
                {renderTrickCardSlot(mySeat, 'slot-bottom')}
              </div>

              {renderTableSeat(rightSeat, 'seat-pos-right')}

              <div class="table-center-foot">
                <span class="baize-hint-pill tabular">
                  {hand.currentTrick.ledSuit && (
                    <>
                      <span>Lead</span>
                      <span class={`suit-${hand.currentTrick.ledSuit}`} style={{ background: '#faf5e8', padding: '0 5px', borderRadius: '4px', fontWeight: 800 }}>
                        {SUIT_GLYPH[hand.currentTrick.ledSuit]}
                      </span>
                      <span>·</span>
                    </>
                  )}
                  {hand.pairDeclaredByTeam !== null && (
                    <span>Pair declared ({hand.pairDeclaredByTeam === 0 ? t.teamA : t.teamB}) · </span>
                  )}
                  <span>
                    {gc.isMyTurn ? t.yourTurn : `${gc.seatLabel(hand.turnSeat)} · ${t.waiting}`}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Player Dock: Phase Controls + My Seat + Fanned Hand */}
        <footer class="player-dock">
          {renderPhaseSlip()}

          <div class="my-seat-bar">
            <div class="my-seat-header">
              <div class={`avatar-disc team-${myTeam}`}>
                <AvatarGlyph avatarKey={myProfile.avatarKey} />
              </div>
              <div class="my-seat-meta">
                <strong>
                  {myProfile.name} {hand.dealer === mySeat ? '(D)' : ''}
                </strong>
                <span>{myTeam === 0 ? t.teamA : t.teamB} · {gc.sortedHand.length} cards</span>
              </div>
              {gc.isMyTurn && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
                <span class="turn-chip">{t.yourTurn}</span>
              )}
              {mySpeech && <div class="speech-bubble">{mySpeech}</div>}
            </div>

            <div class="my-quick-tools">
              <button
                type="button"
                class="btn btn-sm"
                onClick={() => setShowEmotes((v) => !v)}
              >
                {t.emotes}
              </button>
              {showEmotes && (
                <div class="emote-popover">
                  {EMOTES[gc.lang].map((line) => (
                    <button
                      key={line}
                      type="button"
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
            </div>
          </div>

          <div class="hand-fan" role="list" aria-label="Your hand">
            {gc.sortedHand.map((card, i) => {
              const isPlayingPhase = hand.phase === 'PLAYING';
              const isPlayable = isPlayingPhase && gc.isMyTurn && gc.legalPlayableIds.has(card.id);
              const isDimmed = isPlayingPhase && gc.isMyTurn && !gc.legalPlayableIds.has(card.id);
              const isSeventh = hand.myHiddenSeventhCardId === card.id;
              const center = (gc.sortedHand.length - 1) / 2;
              const tilt = (i - center) * (gc.sortedHand.length > 6 ? 2.2 : 3.2);
              const lift = Math.abs(i - center) * 1.8;
              return (
                <button
                  key={card.id}
                  type="button"
                  role="listitem"
                  class={`hand-card-btn ${isPlayable ? 'playable' : isDimmed ? 'dimmed' : 'neutral'}`}
                  style={{
                    zIndex: i + 1,
                    transform: isDimmed ? `translateY(8px) rotate(${tilt}deg)` : `translateY(${lift}px) rotate(${tilt}deg)`
                  }}
                  disabled={!isPlayable}
                  aria-label={`${card.rank} of ${SUIT_NAME[card.suit].en}`}
                  onClick={() => isPlayable && gc.playCard(card.id)}
                >
                  <PlayingCard
                    card={card}
                    size="md"
                    isSeventh={isSeventh}
                    showPoints
                    points={gc.pointsOf(card)}
                  />
                </button>
              );
            })}
          </div>
        </footer>
      </div>
    );
  };

  /* ------------------------------------------------------------------------
     Overlays, Drawers & Modals
     ------------------------------------------------------------------------ */
  const renderLastTrickModal = (trick: Trick) => (
    <div class="modal-backdrop" onClick={() => setShowLastTrick(false)}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-head">
          <h3>{t.lastTrick} #{trick.index + 1}</h3>
          <button type="button" class="btn btn-icon btn-ghost" onClick={() => setShowLastTrick(false)}>✕</button>
        </div>
        <p style={{ margin: '0 0 8px', fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
          Won by <strong>{trick.winner !== null ? gc.seatLabel(trick.winner) : '—'}</strong> ·{' '}
          <strong class="tabular">+{trick.points} pts</strong>
        </p>
        <div class="last-trick-grid">
          {trick.plays.map((p) => (
            <div key={p.seat} class={`last-trick-item ${p.seat === trick.winner ? 'winner' : ''}`}>
              <PlayingCard card={p.card} size="sm" showPoints points={gc.pointsOf(p.card)} />
              <small>{gc.seatLabel(p.seat)}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderLogDrawer = () => (
    <div class="drawer-backdrop" onClick={() => setShowLog(false)}>
      <aside class="log-drawer" onClick={(e) => e.stopPropagation()}>
        <div class="drawer-head">
          <h3>{t.eventLogTitle}</h3>
          <button type="button" class="btn btn-icon btn-ghost" onClick={() => setShowLog(false)}>✕</button>
        </div>
        <div class="drawer-body">
          {hand && hand.bidHistory.length > 0 && (
            <section>
              <div class="log-section-title">{t.bidTapeTitle}</div>
              <div class="bid-history-tape">
                {hand.bidHistory.map((b, i) => (
                  <span key={i} class="bid-tape-chip tabular">
                    {gc.seatLabel(b.seat).split(' ')[0]}: {b.bid}
                  </span>
                ))}
              </div>
            </section>
          )}
          <section>
            <div class="log-section-title">{t.log}</div>
            {gc.eventLog.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{t.noEvents}</p>
            ) : (
              <ul class="log-list">
                {gc.eventLog.map((line, i) => (
                  <li key={i} class="log-item">{line}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  );

  const renderOutcomeModal = () => {
    if (!hand || (hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER')) return null;
    const outcome = hand.outcome;
    const isMatchOver = hand.phase === 'MATCH_OVER';

    return (
      <div class="modal-backdrop">
        <div class="modal-card" style={{ textAlign: 'center' }}>
          {outcome?.type === 'REDEAL' ? (
            <>
              <span class="outcome-stamp redeal">{t.redeal}</span>
              <h3 style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
                {outcome.reason.replace(/_/g, ' ')}
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: 'var(--ink-soft)' }}>
                No match points changed. Ready to deal a fresh hand.
              </p>
            </>
          ) : outcome?.type === 'SCORED' ? (
            <>
              <span class={`outcome-stamp ${outcome.madeContract ? 'made' : 'failed'}`}>
                {isMatchOver ? t.matchOver : outcome.madeContract ? t.contractMade : t.contractFailed}
              </span>
              <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
                {isMatchOver && view?.winnerTeam !== null
                  ? `${view?.winnerTeam === 0 ? t.teamA : t.teamB} Wins!`
                  : `${outcome.biddingTeam === 0 ? t.teamA : t.teamB} ${outcome.madeContract ? 'made' : 'missed'} ${outcome.effectiveTarget}`}
              </h3>
              {outcome.isSingleHand && (
                <div class="mode-badge" style={{ display: 'inline-block', marginBottom: '6px' }}>Single Hand</div>
              )}
              <div class="outcome-grid tabular">
                <div class="outcome-cell">
                  <span>{t.bidderPts}</span>
                  <strong>{outcome.bidderPoints}</strong>
                </div>
                <div class="outcome-cell">
                  <span>{t.defenderPts}</span>
                  <strong>{outcome.defenderPoints}</strong>
                </div>
                <div class="outcome-cell">
                  <span>{t.scoreDelta}</span>
                  <strong style={{ color: outcome.gamePointsDelta >= 0 ? 'var(--forest)' : 'var(--terracotta)' }}>
                    {outcome.gamePointsDelta >= 0 ? `+${outcome.gamePointsDelta}` : outcome.gamePointsDelta}
                  </strong>
                </div>
              </div>
              {view && (
                <div style={{ marginBottom: '18px', fontSize: '0.88rem', color: 'var(--ink-soft)' }} class="tabular">
                  {t.teamA}: <strong>{view.teamScores[0] >= 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}</strong>
                  {' · '}
                  {t.teamB}: <strong>{view.teamScores[1] >= 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}</strong>
                </div>
              )}
            </>
          ) : null}

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {isMatchOver ? (
              <button type="button" class="btn btn-primary btn-lg" onClick={gc.rematch}>
                {t.rematch}
              </button>
            ) : (
              <button type="button" class="btn btn-primary btn-lg" onClick={gc.nextHand}>
                {t.nextHand}
              </button>
            )}
            <button type="button" class="btn btn-lg" onClick={gc.leaveToHome}>
              {t.backParlor}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderFriendsModal = () => (
    <div class="modal-backdrop" onClick={() => setShowFriends(false)}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-head">
          <h3>{t.friends}</h3>
          <button type="button" class="btn btn-icon btn-ghost" onClick={() => setShowFriends(false)}>✕</button>
        </div>
        <div class="friend-list">
          {gc.friends.map((f) => (
            <div key={f.id} class="friend-row">
              <div class="friend-meta">
                <span class={`status-dot ${f.status}`} />
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem' }}>{f.name}</strong>
                  <small style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }} class="tabular">
                    {f.status.replace('_', ' ')} · Rating {f.rating}
                  </small>
                </div>
              </div>
              <button
                type="button"
                class="btn btn-sm"
                disabled={f.status === 'offline'}
                onClick={() => {
                  showToast(`Invitation sent to ${f.name}`);
                  setShowFriends(false);
                }}
              >
                Invite
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderRulesModal = () => (
    <div class="modal-backdrop" onClick={() => setShowRules(false)}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-head">
          <h3>{gc.lang === 'bn' ? '২৯ খেলার নিয়মাবলি' : 'How to Play Twenty-Nine (29)'}</h3>
          <button type="button" class="btn btn-icon btn-ghost" onClick={() => setShowRules(false)}>✕</button>
        </div>
        <div class="rules-guide-list">
          <div class="rules-guide-box">
            <strong>{gc.lang === 'bn' ? 'তাসের মান ও পয়েন্ট' : 'Card Order & Points (28 + 1)'}</strong>
            J (3 pts) &gt; 9 (2 pts) &gt; A (1 pt) &gt; 10 (1 pt) &gt; K &gt; Q &gt; 8 &gt; 7 (0 pts). Last trick awards +1 bonus point when enabled.
          </div>
          <div class="rules-guide-box">
            <strong>{gc.lang === 'bn' ? 'ডাক ও গোপন ট্রাম্প' : 'Bidding & Hidden Trump'}</strong>
            Each player receives 4 cards first and bids from {gc.rules.minBid} up to 28. The highest bidder secretly selects a trump suit (or locks the 7th card) before the second 4 cards are dealt.
          </div>
          <div class="rules-guide-box">
            <strong>{gc.lang === 'bn' ? 'ট্রাম্প প্রকাশ ও জোড়া (K+Q)' : 'Reveal Trump & Pair (K+Q)'}</strong>
            When void in the led suit, a player may ask to reveal trump. Once revealed, holding both King and Queen of trump lets you declare a Pair to adjust the target by ±4 points.
          </div>
          <div class="rules-guide-box">
            <strong>{gc.lang === 'bn' ? 'ম্যাচ স্কোর' : 'Match Scoring'}</strong>
            Meeting the contract adds the stake (+1, or ×2 doubled / ×4 redoubled) to the bidding team; failing subtracts it. First team to +{gc.rules.matchTargetScore} wins (or −{gc.rules.matchTargetScore} loses).
          </div>
        </div>
      </div>
    </div>
  );

  const renderSettingsModal = () => (
    <div class="modal-backdrop" onClick={() => setShowSettings(false)}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-head">
          <h3>{t.settings}</h3>
          <button type="button" class="btn btn-icon btn-ghost" onClick={() => setShowSettings(false)}>✕</button>
        </div>
        {renderRuleRow(
          gc.lang === 'bn' ? 'ভাষা (Language)' : 'Language',
          'Switch between English and Bangla',
          <div class="seg-group">
            <button type="button" class={gc.lang === 'en' ? 'active' : ''} onClick={() => gc.lang !== 'en' && gc.toggleLang()}>English</button>
            <button type="button" class={gc.lang === 'bn' ? 'active' : ''} onClick={() => gc.lang !== 'bn' && gc.toggleLang()}>বাংলা</button>
          </div>
        )}
        {renderRuleRow(
          'Sound Effects',
          'Soft paper deals and trick chimes',
          <SwitchToggle label="Sound" checked={gc.soundOn} onToggle={gc.toggleSound} />
        )}
        {renderRuleRow(
          'Haptic Vibration',
          'Gentle tap feedback on mobile',
          <SwitchToggle label="Vibrate" checked={gc.vibrateOn} onToggle={gc.toggleVibrate} />
        )}
        {renderRuleRow(
          'Four-Color Suit Deck',
          'Slate ♠ · Crimson ♥ · Cobalt ♦ · Emerald ♣',
          <SwitchToggle label="Four color suits" checked={gc.fourColor} onToggle={gc.toggleFourColor} />
        )}
      </div>
    </div>
  );

  return (
    <div class={`parlor-root ${gc.fourColor ? 'four-color' : ''} lang-${gc.lang}`}>
      {gc.screen === 'home' && renderHome()}
      {gc.screen === 'lobby' && renderLobby()}
      {gc.screen === 'table' && renderTable()}

      {showFriends && renderFriendsModal()}
      {showRules && renderRulesModal()}
      {showSettings && renderSettingsModal()}
      {showLog && renderLogDrawer()}
      {showLastTrick && hand?.lastCompletedTrick && renderLastTrickModal(hand.lastCompletedTrick)}
      {renderOutcomeModal()}

      {toast && <div class="parlor-toast">{toast}</div>}
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
