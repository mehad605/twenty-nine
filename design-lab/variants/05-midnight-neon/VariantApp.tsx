import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Card, GameRules, Seat, Suit } from '@twenty9/engine';
import { useGameController, type LabLang } from '@lab/shared/useGameController';

const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];
const SUIT_GLYPH: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const SUIT_NAME: Record<Suit, string> = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
const SUIT_COLOR: Record<Suit, string> = {
  S: '#1CE8F5',
  H: '#FF3CAC',
  D: '#FFB84D',
  C: '#34F5B8'
};

const AVATAR_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const;
const EMOTES = ['GG!', 'Nice play!', 'Watch this', 'Oops!', 'Hurry up', 'Well played', '🔥', '👏'];

const COPY: Record<LabLang, Record<string, string>> = {
  en: {
    brandSub: 'SYNTHWAVE CARD CLUB',
    eyebrow: 'After-Hours Esports Tabletop • 29',
    heroTop: 'Twenty-Nine',
    heroAccent: 'Synth Club',
    heroCopy:
      'High-speed 4-player trick-taking in an obsidian neon lounge. Hidden trump holocrons, crisp bidding discipline, and instant serverless tables.',
    botsTitle: 'Play Bots',
    botsDesc: 'Instant solo arena against 3 tactical AI opponents.',
    hostTitle: 'Host Online',
    hostDesc: 'Spin up a private room code and invite your squad.',
    lanTitle: 'Host Local Wi-Fi',
    lanDesc: 'Zero-latency table for nearby players on the same network.',
    joinTitle: 'Join Room',
    joinPlaceholder: 'DHK-29A-74K',
    joinBtn: 'Enter',
    friends: 'Friends',
    howTo: 'Rules',
    settings: 'Settings',
    profile: 'Player Profile',
    nickname: 'Nickname',
    avatar: 'Emblem Avatar',
    leave: 'Leave',
    copyCode: 'Copy',
    copied: 'Copied!',
    locked: 'Locked',
    open: 'Open',
    seatsTitle: 'Tactical 4-Pod Grid',
    seatsSub: 'Click any pod to switch seat',
    rulesTitle: 'Rules Matrix',
    launchMatch: 'Launch Match',
    ready: 'Ready',
    you: 'YOU',
    host: 'HOST',
    bidPrompt: 'Place Bid',
    pass: 'Pass',
    trumpPrompt: 'Lock Hidden Trump',
    seventhCard: '7th Card',
    doubleX2: 'Double ×2',
    redoubleX4: 'Redouble ×4',
    singleHand: 'Single Hand',
    revealTrump: 'Reveal Trump',
    declarePair: 'Declare Pair',
    yourTurn: 'Your Turn — Play a Card',
    waiting: 'Waiting for',
    lastTrick: 'Last Trick',
    log: 'Feed',
    emotes: 'Emotes',
    nextHand: 'Next Hand',
    rematch: 'Rematch',
    home: 'Club Home',
    handOver: 'Hand Complete',
    matchOver: 'Match Complete',
    redeal: 'Hand Redealt',
    made: 'Contract Made',
    failed: 'Contract Failed',
    sound: 'Sound FX',
    vibrate: 'Haptics',
    fourColor: 'High-Aura 4-Suit Cards',
    language: 'Language',
    save: 'Done'
  },
  bn: {
    brandSub: 'সিন্থওয়েভ কার্ড ক্লাব',
    eyebrow: 'ইস্পোর্টস টেবিলটপ লাউঞ্জ • ২৯',
    heroTop: 'টোয়েন্টি-নাইন',
    heroAccent: 'সিন্থ ক্লাব',
    heroCopy:
      'নিয়ন লাউঞ্জে দ্রুতগতির ৪-জনের ট্রিক-টেকিং ২৯। গোপন ট্রাম্প, চমৎকার বিডিং ও তাৎক্ষণিক মাল্টিপ্লেয়ার টেবিল।',
    botsTitle: 'বট-এর সাথে খেলুন',
    botsDesc: '৩টি স্মার্ট AI-এর সাথে তাৎক্ষণিক ম্যাচ।',
    hostTitle: 'অনলাইন রুম খুলুন',
    hostDesc: 'প্রাইভেট কোড তৈরি করে বন্ধুদের ডাকুন।',
    lanTitle: 'লোকাল ওয়াই-ফাই',
    lanDesc: 'একই নেটওয়ার্কে কাছাকাছি বন্ধুদের সাথে খেলা।',
    joinTitle: 'রুমে যোগ দিন',
    joinPlaceholder: 'DHK-29A-74K',
    joinBtn: 'ঢুকুন',
    friends: 'বন্ধু',
    howTo: 'নিয়ম',
    settings: 'সেটিংস',
    profile: 'প্রোফাইল',
    nickname: 'নাম',
    avatar: 'অ্যাভাটার',
    leave: 'বের হন',
    copyCode: 'কপি',
    copied: 'কপি হয়েছে!',
    locked: 'লক করা',
    open: 'খোলা',
    seatsTitle: '৪-সিট গ্রিড',
    seatsSub: 'সিট বদলাতে ক্লিক করুন',
    rulesTitle: 'নিয়ম ম্যাট্রিক্স',
    launchMatch: 'ম্যাচ শুরু করুন',
    ready: 'প্রস্তুত',
    you: 'আপনি',
    host: 'হোস্ট',
    bidPrompt: 'বিড করুন',
    pass: 'পাস',
    trumpPrompt: 'গোপন ট্রাম্প বেছে নিন',
    seventhCard: '৭ম কার্ড',
    doubleX2: 'ডাবল ×২',
    redoubleX4: 'রিডাবল ×৪',
    singleHand: 'সিঙ্গেল হ্যান্ড',
    revealTrump: 'ট্রাম্প দেখুন',
    declarePair: 'পেয়ার (K+Q)',
    yourTurn: 'আপনার চাল — কার্ড খেলুন',
    waiting: 'অপেক্ষা:',
    lastTrick: 'শেষ ট্রিক',
    log: 'লগ',
    emotes: 'ইমোট',
    nextHand: 'পরের হাত',
    rematch: 'রিম্যাচ',
    home: 'হোমে ফিরুন',
    handOver: 'হাত শেষ',
    matchOver: 'ম্যাচ শেষ',
    redeal: 'পুনরায় ডিল',
    made: 'চুক্তি পূর্ণ',
    failed: 'চুক্তি ব্যর্থ',
    sound: 'সাউন্ড',
    vibrate: 'ভাইব্রেট',
    fourColor: '৪-রঙ হাইলাইট কার্ড',
    language: 'ভাষা',
    save: 'সম্পন্ন'
  }
};

function AvatarGlyph({ k, size = 20 }: { k: string; size?: number }) {
  const map: Record<string, { color: string; path: string }> = {
    p1: { color: '#1CE8F5', path: 'M12 2L20 7V17L12 22L4 17V7L12 2ZM12 7L16 12L12 17L8 12L12 7Z' },
    p2: { color: '#FF3CAC', path: 'M12 3L21 19H3L12 3ZM12 9L16 17H8L12 9Z' },
    p3: { color: '#8B5CF6', path: 'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9L12 2Z' },
    p4: { color: '#34F5B8', path: 'M5 5H19V19H5V5ZM9 9V15H15V9H9Z' },
    p5: { color: '#FFB84D', path: 'M12 2A10 10 0 1 1 2 12A10 10 0 0 1 12 2ZM12 7A5 5 0 1 0 17 12A5 5 0 0 0 12 7Z' },
    p6: { color: '#F4F1FF', path: 'M4 17L9 6L12 12L15 6L20 17H4Z' }
  };
  const item = map[k] ?? map.p1!;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={item.path} fill={item.color} fill-opacity="0.28" stroke={item.color} stroke-width="1.8" stroke-linejoin="round" />
    </svg>
  );
}

function BrandEmblem() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2L22 12L12 22L2 12L12 2Z" stroke="#1CE8F5" stroke-width="1.8" fill="rgba(28,232,245,0.12)" />
      <text x="12" y="15.5" text-anchor="middle" fill="#F4F1FF" font-family="Chakra Petch, sans-serif" font-weight="700" font-size="9.5">
        29
      </text>
    </svg>
  );
}

function CardView({
  card,
  points,
  size = 'md',
  playable = false,
  dimmed = false,
  isSeventh = false,
  onClick
}: {
  card: Card;
  points: number;
  size?: 'sm' | 'md' | 'lg';
  playable?: boolean;
  dimmed?: boolean;
  isSeventh?: boolean;
  onClick?: () => void;
}) {
  const cls = [
    'nc-card',
    `suit-${card.suit}`,
    size !== 'md' ? `size-${size}` : '',
    playable ? 'is-playable' : '',
    dimmed ? 'is-dimmed' : '',
    isSeventh ? 'is-seventh' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const inner = (
    <>
      <div class="nc-corner">
        <span class="nc-rank">{card.rank}</span>
        <span class="nc-suit-mini">{SUIT_GLYPH[card.suit]}</span>
      </div>
      {points > 0 && <span class="nc-point-chip">+{points}</span>}
      <div class="nc-center">
        <span class="nc-suit-hero">{SUIT_GLYPH[card.suit]}</span>
      </div>
      {isSeventh && <span class="nc-seventh-badge">7TH</span>}
    </>
  );

  if (!onClick) {
    return (
      <div class={cls} aria-label={`${card.rank} of ${SUIT_NAME[card.suit]}${points > 0 ? `, ${points} points` : ''}`}>
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      class={cls}
      onClick={onClick}
      disabled={!playable}
      aria-label={`${card.rank} of ${SUIT_NAME[card.suit]}${points > 0 ? `, ${points} points` : ''}`}
    >
      {inner}
    </button>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" class={`sc-switch ${on ? 'is-on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={onClick} />
  );
}

export function VariantApp() {
  const g = useGameController('Vex');
  const t = COPY[g.lang];

  const [joinInput, setJoinInput] = useState('');
  const [modal, setModal] = useState<null | 'profile' | 'friends' | 'howto' | 'settings'>(null);
  const [popover, setPopover] = useState<null | 'lastTrick' | 'log' | 'emotes' | 'settings'>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setModal(null);
        setPopover(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const copyRoomCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(g.roomCode).catch(() => {});
    }
    showToast(t.copied);
  };

  const view = g.view;
  const hand = view?.hand ?? null;

  // Map relative seat positions: bottom = me, right = leftSeat (CCW), top = partner, left = rightSeat
  const posForSeat = (seat: Seat): 'bottom' | 'left' | 'top' | 'right' => {
    if (seat === g.mySeat) return 'bottom';
    if (seat === g.partnerSeat) return 'top';
    if (seat === g.leftSeat) return 'right';
    return 'left';
  };

  const orderedTableSeats: readonly { seat: Seat; pos: 'top' | 'left' | 'right' | 'bottom' }[] = [
    { seat: g.partnerSeat, pos: 'top' },
    { seat: g.rightSeat, pos: 'left' },
    { seat: g.leftSeat, pos: 'right' },
    { seat: g.mySeat, pos: 'bottom' }
  ];

  const myTeam = g.teamOfSeat(g.mySeat);

  const setRuleBool = (key: keyof GameRules, val: boolean) => {
    g.updateRules({ [key]: val } as Partial<GameRules>);
  };

  return (
    <div class={`sc-shell ${g.screen === 'table' ? 'sc-table-mode' : ''} ${g.fourColor ? 'is-four-color' : ''}`}>
      {/* Atmospheric Perspective Grid & Subtle Scanlines */}
      <div class="sc-grid-bg" aria-hidden="true">
        <div class="sc-grid-plane" />
      </div>
      <div class="sc-scanlines" aria-hidden="true" />

      {/* =================================================================
          HOME & LOBBY TOP BAR
          ================================================================= */}
      {g.screen !== 'table' && (
        <header class="sc-topbar sc-layer">
          <button type="button" class="sc-brand" onClick={() => g.leaveToHome()}>
            <span class="sc-brand-mark">
              <BrandEmblem />
            </span>
            <span class="sc-brand-text">
              <span class="sc-brand-name">29 // Club</span>
              <span class="sc-brand-sub">{t.brandSub}</span>
            </span>
          </button>

          <div class="sc-top-actions">
            <button type="button" class="sc-profile-chip" onClick={() => setModal('profile')}>
              <span class="sc-profile-avatar">
                <AvatarGlyph k={g.avatarKey} size={18} />
                <span class="sc-online-dot" />
              </span>
              <span class="sc-profile-meta">
                <span class="sc-profile-name">{g.nickname || 'Player'}</span>
                <span class="sc-profile-rank">PRO • 1420</span>
              </span>
            </button>

            <button type="button" class="sc-icon-btn" onClick={() => setModal('friends')} aria-label={t.friends}>
              <span>{t.friends}</span>
              <span class="sc-badge-num">{g.friends.filter((f) => f.status !== 'offline').length}</span>
            </button>

            <button type="button" class="sc-icon-btn" onClick={() => setModal('howto')} aria-label={t.howTo}>
              <span>?</span>
            </button>

            <button type="button" class="sc-icon-btn" onClick={g.toggleLang} aria-label={t.language}>
              <span>{g.lang === 'en' ? 'বাং' : 'EN'}</span>
            </button>

            <button type="button" class="sc-icon-btn" onClick={() => setModal('settings')} aria-label={t.settings}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
              </svg>
            </button>
          </div>
        </header>
      )}

      {/* =================================================================
          HOME SCREEN — Dramatic Esports Launchpad
          ================================================================= */}
      {g.screen === 'home' && (
        <main class="sc-home sc-layer">
          <section>
            <div class="sc-home-eyebrow">
              <span class="sc-eyebrow-pulse" />
              <span>{t.eyebrow}</span>
            </div>
            <h1 class="sc-hero-title">
              {t.heroTop}
              <span>{t.heroAccent}</span>
            </h1>
            <p class="sc-hero-copy">{t.heroCopy}</p>

            <div class="sc-mode-grid">
              <button type="button" class="sc-mode-card sc-mode-primary" onClick={g.startBotsMatch}>
                <div class="sc-mode-head">
                  <span class="sc-mode-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                  <span class="sc-mode-tag">INSTANT</span>
                </div>
                <div>
                  <div class="sc-mode-title">{t.botsTitle}</div>
                  <div class="sc-mode-desc">{t.botsDesc}</div>
                </div>
              </button>

              <button type="button" class="sc-mode-card sc-mode-online" onClick={() => g.createLobby('online')}>
                <div class="sc-mode-head">
                  <span class="sc-mode-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                    </svg>
                  </span>
                  <span class="sc-mode-tag">P2P</span>
                </div>
                <div>
                  <div class="sc-mode-title">{t.hostTitle}</div>
                  <div class="sc-mode-desc">{t.hostDesc}</div>
                </div>
              </button>

              <button type="button" class="sc-mode-card sc-mode-lan" onClick={() => g.createLobby('lan')}>
                <div class="sc-mode-head">
                  <span class="sc-mode-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M5 12.55a11 11 0 0 1 14 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01" stroke-linecap="round" />
                    </svg>
                  </span>
                  <span class="sc-mode-tag">LAN</span>
                </div>
                <div>
                  <div class="sc-mode-title">{t.lanTitle}</div>
                  <div class="sc-mode-desc">{t.lanDesc}</div>
                </div>
              </button>

              <div class="sc-mode-card sc-mode-join">
                <div class="sc-mode-head">
                  <span class="sc-mode-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </span>
                  <span class="sc-mode-tag">CODE</span>
                </div>
                <div class="sc-mode-title">{t.joinTitle}</div>
                <form
                  class="sc-join-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    g.joinLobby(joinInput);
                  }}
                >
                  <input
                    class="sc-input"
                    value={joinInput}
                    placeholder={t.joinPlaceholder}
                    onInput={(e) => setJoinInput((e.currentTarget as HTMLInputElement).value)}
                  />
                  <button type="submit" class="sc-btn sc-btn-sm sc-btn-primary">
                    {t.joinBtn}
                  </button>
                </form>
              </div>
            </div>

            <div class="sc-home-strip">
              <span><strong>32</strong> CARDS (J·9·A·10·K·Q·8·7)</span>
              <span><strong>±6</strong> MATCH TARGET</span>
              <span><strong>28</strong> MAX BID</span>
            </div>
          </section>

          <aside class="sc-showcase" aria-hidden="true">
            <div class="sc-showcase-ring" />
            <div class="sc-showcase-fan">
              <div class="sc-showcase-card-wrap c1">
                <CardView card={{ id: 'JC', suit: 'C', rank: 'J' }} points={3} size="lg" />
              </div>
              <div class="sc-showcase-card-wrap c2">
                <CardView card={{ id: '9D', suit: 'D', rank: '9' }} points={2} size="lg" />
              </div>
              <div class="sc-showcase-card-wrap c3">
                <CardView card={{ id: '9H', suit: 'H', rank: '9' }} points={2} size="lg" />
              </div>
              <div class="sc-showcase-card-wrap c4">
                <CardView card={{ id: 'JS', suit: 'S', rank: 'J' }} points={3} size="lg" playable />
              </div>
            </div>
            <div class="sc-showcase-caption">
              <span>J = 3</span>
              <span class="sc-dot-sep">•</span>
              <span>9 = 2</span>
              <span class="sc-dot-sep">•</span>
              <span>A / 10 = 1</span>
            </div>
          </aside>
        </main>
      )}

      {/* =================================================================
          LOBBY SCREEN — Holographic 4-Pod Grid & Rules Matrix
          ================================================================= */}
      {g.screen === 'lobby' && (
        <main class="sc-lobby sc-layer">
          <div class="sc-lobby-header">
            <div class="sc-room-code-box">
              <button type="button" class="sc-btn sc-btn-ghost sc-btn-sm" onClick={g.leaveToHome}>
                ← {t.leave}
              </button>
              <span class={`sc-mode-pill ${g.mode === 'lan' ? 'is-lan' : ''}`}>
                {g.mode === 'lan' ? 'LOCAL WI-FI' : 'ONLINE ROOM'}
              </span>
              <span class="sc-room-code">{g.roomCode}</span>
              <button type="button" class="sc-btn sc-btn-sm" onClick={copyRoomCode}>
                {t.copyCode}
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                class={`sc-icon-btn ${g.locked ? 'is-active' : ''}`}
                onClick={() => g.setLocked(!g.locked)}
              >
                {g.locked ? `🔒 ${t.locked}` : `🔓 ${t.open}`}
              </button>
            </div>
          </div>

          <div class="sc-lobby-grid">
            <section class="sc-panel">
              <h2 class="sc-panel-title">
                <span>{t.seatsTitle}</span>
                <span class="sc-panel-sub">{t.seatsSub}</span>
              </h2>
              <div class="sc-pods-grid">
                {g.seats.map((s) => {
                  const tm = g.teamOfSeat(s.seat);
                  const isMe = s.seat === g.mySeat;
                  return (
                    <button
                      type="button"
                      key={s.seat}
                      class={`sc-pod ${tm === 0 ? 'team-a' : 'team-b'} ${isMe ? 'is-me' : ''}`}
                      onClick={() => g.moveToSeat(s.seat)}
                    >
                      <div class="sc-pod-top">
                        <span class="sc-pod-team">
                          Seat {s.seat + 1} • Team {tm === 0 ? 'A' : 'B'}
                        </span>
                        <span style={{ display: 'flex', gap: '4px' }}>
                          {isMe && <span class="sc-chip sc-chip-cyan">{t.you}</span>}
                          {s.isHost && <span class="sc-chip sc-chip-amber">{t.host}</span>}
                        </span>
                      </div>
                      <div class="sc-pod-body">
                        <span class="sc-pod-avatar">
                          <AvatarGlyph k={s.avatarKey} size={24} />
                        </span>
                        <div>
                          <div class="sc-pod-name">{s.name}</div>
                          <div class="sc-pod-handle">{s.handle}</div>
                        </div>
                      </div>
                      <div class="sc-pod-footer">
                        <span>● {t.ready}</span>
                        <span>{s.isBot ? 'AI CORE' : 'HUMAN'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section class="sc-panel">
              <h2 class="sc-panel-title">
                <span>{t.rulesTitle}</span>
                <span class="sc-panel-sub">LIVE SYNC</span>
              </h2>
              <div class="sc-rules-rows">
                <div class="sc-rule-row">
                  <span class="sc-rule-label">Min Bid</span>
                  <div class="sc-seg">
                    {([15, 16] as const).map((v) => (
                      <button type="button" class={g.rules.minBid === v ? 'is-on' : ''} onClick={() => g.updateRules({ minBid: v })}>
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="sc-rule-row">
                  <span class="sc-rule-label">Play Direction</span>
                  <div class="sc-seg">
                    {(['CCW', 'CW'] as const).map((v) => (
                      <button type="button" class={g.rules.direction === v ? 'is-on' : ''} onClick={() => g.updateRules({ direction: v })}>
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="sc-rule-row">
                  <span class="sc-rule-label">Turn Timer</span>
                  <div class="sc-seg">
                    {([0, 20, 30, 45] as const).map((v) => (
                      <button type="button" class={g.rules.turnTimerSeconds === v ? 'is-on' : ''} onClick={() => g.updateRules({ turnTimerSeconds: v })}>
                        {v === 0 ? 'OFF' : `${v}s`}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="sc-rule-row">
                  <span class="sc-rule-label">Match Target</span>
                  <div class="sc-seg">
                    {[4, 6, 8].map((v) => (
                      <button type="button" class={g.rules.matchTargetScore === v ? 'is-on' : ''} onClick={() => g.updateRules({ matchTargetScore: v })}>
                        ±{v}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="sc-rule-row">
                  <span class="sc-rule-label">All Pass</span>
                  <div class="sc-seg">
                    <button type="button" class={g.rules.allPassAction === 'REDEAL' ? 'is-on' : ''} onClick={() => g.updateRules({ allPassAction: 'REDEAL' })}>
                      Redeal
                    </button>
                    <button
                      type="button"
                      class={g.rules.allPassAction === 'FORCED_DEALER_MIN_BID' ? 'is-on' : ''}
                      onClick={() => g.updateRules({ allPassAction: 'FORCED_DEALER_MIN_BID' })}
                    >
                      Dealer
                    </button>
                  </div>
                </div>

                <div class="sc-rule-row">
                  <span class="sc-rule-label">Last Trick Bonus (+1)</span>
                  <Toggle on={g.rules.lastTrickBonus} label="Last trick bonus" onClick={() => setRuleBool('lastTrickBonus', !g.rules.lastTrickBonus)} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">Double / Redouble</span>
                  <Toggle on={g.rules.allowDoubleRedouble} label="Double Redouble" onClick={() => setRuleBool('allowDoubleRedouble', !g.rules.allowDoubleRedouble)} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">7th-Card Trump</span>
                  <Toggle on={g.rules.allowSeventhCardTrump} label="7th-card trump" onClick={() => setRuleBool('allowSeventhCardTrump', !g.rules.allowSeventhCardTrump)} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">Single Hand</span>
                  <Toggle on={g.rules.allowSingleHand} label="Single hand" onClick={() => setRuleBool('allowSingleHand', !g.rules.allowSingleHand)} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">Auto-Double Bid ≥ 21</span>
                  <Toggle on={g.rules.autoDoubleHighBid} label="Auto double high bid" onClick={() => setRuleBool('autoDoubleHighBid', !g.rules.autoDoubleHighBid)} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">Must Reveal When Void</span>
                  <Toggle on={g.rules.mustRevealWhenVoid} label="Must reveal when void" onClick={() => setRuleBool('mustRevealWhenVoid', !g.rules.mustRevealWhenVoid)} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">Must Overtrump</span>
                  <Toggle on={g.rules.mustOvertrump} label="Must overtrump" onClick={() => setRuleBool('mustOvertrump', !g.rules.mustOvertrump)} />
                </div>
              </div>
            </section>
          </div>

          <div class="sc-lobby-footer">
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span class="sc-chip sc-chip-cyan">Team A: {g.seatLabel(0)} &amp; {g.seatLabel(2)}</span>
              <span class="sc-chip sc-chip-magenta">Team B: {g.seatLabel(1)} &amp; {g.seatLabel(3)}</span>
            </div>
            <button type="button" class="sc-btn sc-btn-primary" onClick={g.startMatchFromLobby}>
              {t.launchMatch} →
            </button>
          </div>
        </main>
      )}

      {/* =================================================================
          TABLE SCREEN — Perspective-Plane Arena
          ================================================================= */}
      {g.screen === 'table' && view && hand && (
        <>
          {/* Compact Neon Scoreboard HUD */}
          <header class="sc-table-hud">
            <div class="sc-hud-left">
              <button type="button" class="sc-icon-btn" onClick={g.leaveToHome} aria-label={t.leave}>
                ←
              </button>
              <span class="sc-chip">H#{hand.handNumber}</span>
            </div>

            <div class="sc-hud-center">
              <div class="sc-scoreboard">
                <div class="sc-score-team">
                  <span class="sc-score-tag team-a">A</span>
                  <span class="sc-score-big">{view.teamScores[0] > 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}</span>
                  <span class="sc-score-pts">{hand.teamCardPoints[0]}pt</span>
                </div>
                <div class="sc-score-div" />
                <div class="sc-score-team">
                  <span class="sc-score-pts">{hand.teamCardPoints[1]}pt</span>
                  <span class="sc-score-big">{view.teamScores[1] > 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}</span>
                  <span class="sc-score-tag team-b">B</span>
                </div>
              </div>

              <div class="sc-contract-strip">
                {hand.highestBid !== null && (
                  <span class="sc-chip sc-chip-amber">
                    BID {hand.highestBid}
                    {hand.effectiveTarget !== null && hand.effectiveTarget !== hand.highestBid ? ` → ${hand.effectiveTarget}` : ''}
                  </span>
                )}
                {hand.doubleLevel > 1 && (
                  <span class="sc-chip sc-chip-magenta">×{hand.doubleLevel}</span>
                )}
                {hand.singleHandSeat !== null && (
                  <span class="sc-chip sc-chip-mint">SOLO</span>
                )}
                {hand.pairDeclaredByTeam !== null && (
                  <span class="sc-chip sc-chip-cyan">PAIR {hand.pairDeclaredByTeam === 0 ? 'A' : 'B'}</span>
                )}
              </div>

              {/* Holographic Trump Holocron */}
              <div class={`sc-holocron ${hand.trumpRevealed ? 'is-revealed' : ''}`}>
                <span class="sc-holocron-gem">
                  <span style={{ color: hand.visibleTrumpSuit ? SUIT_COLOR[hand.visibleTrumpSuit] : '#C084FC' }}>
                    {hand.visibleTrumpSuit ? SUIT_GLYPH[hand.visibleTrumpSuit] : '?'}
                  </span>
                </span>
                <span class="sc-holocron-text">
                  {hand.visibleTrumpSuit
                    ? hand.trumpRevealed
                      ? SUIT_NAME[hand.visibleTrumpSuit].toUpperCase()
                      : `${SUIT_GLYPH[hand.visibleTrumpSuit]} LOCK`
                    : hand.isSeventhCardTrump
                      ? '7TH'
                      : 'HIDDEN'}
                </span>
              </div>

              {g.rules.turnTimerSeconds > 0 && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
                <span class={`sc-timer-pill ${g.turnSecondsLeft <= 7 ? 'is-urgent' : ''}`}>
                  {g.turnSecondsLeft}s
                </span>
              )}
            </div>

            <div class="sc-hud-right">
              <button
                type="button"
                class={`sc-icon-btn ${popover === 'lastTrick' ? 'is-active' : ''}`}
                onClick={() => setPopover(popover === 'lastTrick' ? null : 'lastTrick')}
                aria-label={t.lastTrick}
              >
                ◷
              </button>
              <button
                type="button"
                class={`sc-icon-btn ${popover === 'log' ? 'is-active' : ''}`}
                onClick={() => setPopover(popover === 'log' ? null : 'log')}
                aria-label={t.log}
              >
                ≡
              </button>
              <button
                type="button"
                class={`sc-icon-btn ${popover === 'emotes' ? 'is-active' : ''}`}
                onClick={() => setPopover(popover === 'emotes' ? null : 'emotes')}
                aria-label={t.emotes}
              >
                ✦
              </button>
              <button
                type="button"
                class={`sc-icon-btn ${popover === 'settings' ? 'is-active' : ''}`}
                onClick={() => setPopover(popover === 'settings' ? null : 'settings')}
                aria-label={t.settings}
              >
                ⚙
              </button>
            </div>
          </header>

          {/* Main Perspective-Plane Arena */}
          <main class="sc-arena-wrap sc-layer">
            <div class="sc-arena">
              <div class="sc-table-surface">
                {hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
                  <div class={`sc-turn-ring pos-${posForSeat(hand.turnSeat)}`} />
                )}
              </div>

              {/* 4 Player Seat Pods + Speech Bubbles */}
              {orderedTableSeats.map(({ seat, pos }) => {
                const profile = g.seats.find((s) => s.seat === seat);
                const tm = g.teamOfSeat(seat);
                const isTurn = hand.turnSeat === seat && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER';
                const isHighest = hand.highestBidder === seat;
                const isPassed = hand.passedBidders.includes(seat);
                const isDealer = hand.dealer === seat;
                const speech = g.activeSpeech[seat];

                return (
                  <div key={seat} class={`sc-seat-slot pos-${pos}`}>
                    <div class={`sc-seat-pod ${tm === 0 ? 'team-a' : 'team-b'} ${isTurn ? 'is-turn' : ''}`}>
                      {speech && <div class="sc-speech">{speech}</div>}
                      <span class="sc-seat-avatar">
                        <AvatarGlyph k={profile?.avatarKey ?? 'p1'} size={18} />
                        {isDealer && <span class="sc-dealer-pip">D</span>}
                      </span>
                      <div class="sc-seat-info">
                        <div class="sc-seat-name">{g.seatLabel(seat)}</div>
                        <div class="sc-seat-meta">
                          <span class="sc-seat-cards-badge">{hand.cardCounts[seat]}c</span>
                          {isHighest && hand.highestBid !== null && (
                            <span class="sc-seat-bid-badge">{hand.highestBid}</span>
                          )}
                          {hand.phase === 'BIDDING' && isPassed && (
                            <span class="sc-seat-pass-badge">PASS</span>
                          )}
                          {hand.singleHandSeat === seat && (
                            <span class="sc-seat-bid-badge">SOLO</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Center Trick Cards */}
              <div class="sc-trick-zone">
                {hand.currentTrick.plays.length > 0 && (
                  <span class="sc-trick-center-pill">
                    T{hand.currentTrick.index + 1}/8 • {hand.currentTrick.points}pt
                  </span>
                )}
                {hand.currentTrick.plays.length === 0 && (
                  <span class="sc-trick-center-pill" style={{ color: 'var(--ink-muted)' }}>
                    {hand.phase === 'BIDDING'
                      ? `BIDDING • ${hand.highestBid ?? g.rules.minBid}+`
                      : hand.phase === 'CHOOSE_TRUMP'
                        ? 'SELECT TRUMP'
                        : hand.phase === 'DOUBLE_REDOUBLE'
                          ? 'STAKES CHECK'
                          : `TRICK ${hand.currentTrick.index + 1}/8`}
                  </span>
                )}

                {hand.currentTrick.plays.map((p) => {
                  const pos = posForSeat(p.seat);
                  const pts = g.pointsOf(p.card);
                  return (
                    <div key={`${hand.currentTrick.index}-${p.seat}`} class={`sc-trick-slot pos-${pos}`}>
                      <div class={`sc-trick-card-anim pos-${pos}`} style={{ position: 'relative' }}>
                        <CardView card={p.card} points={pts} size="md" />
                        {pts > 0 && <span class="sc-card-pts-tag">+{pts}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Context Action Bar */}
            <div class="sc-action-bar">
              {hand.phase === 'BIDDING' && g.isMyTurn && (
                <>
                  <span class="sc-action-label">{t.bidPrompt}</span>
                  <div class="sc-bid-scroll">
                    {g.canBidAmounts.map((amt) => (
                      <button type="button" key={amt} class="sc-bid-chip" onClick={() => g.placeBid(amt)}>
                        {amt}
                      </button>
                    ))}
                  </div>
                  {g.canPassBid && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-magenta" onClick={g.passBid}>
                      {t.pass}
                    </button>
                  )}
                </>
              )}

              {hand.phase === 'CHOOSE_TRUMP' && g.canChooseTrump && (
                <>
                  <span class="sc-action-label">{t.trumpPrompt}</span>
                  {SUITS.map((s) => (
                    <button
                      type="button"
                      key={s}
                      class={`sc-suit-btn suit-${s}`}
                      onClick={() => g.chooseTrump(s)}
                    >
                      <span style={{ color: SUIT_COLOR[s], fontSize: '16px' }}>{SUIT_GLYPH[s]}</span>
                      <span>{SUIT_NAME[s]}</span>
                    </button>
                  ))}
                  {g.canSeventhCard && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-amber" onClick={g.chooseSeventhCardTrump}>
                      {t.seventhCard}
                    </button>
                  )}
                </>
              )}

              {hand.phase === 'DOUBLE_REDOUBLE' && g.isMyTurn && (
                <>
                  {g.canDouble && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-magenta" onClick={() => g.dispatch({ type: 'DOUBLE' })}>
                      {t.doubleX2}
                    </button>
                  )}
                  {g.canPassDouble && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-ghost" onClick={() => g.dispatch({ type: 'PASS_DOUBLE' })}>
                      {t.pass}
                    </button>
                  )}
                  {g.canRedouble && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-amber" onClick={() => g.dispatch({ type: 'REDOUBLE' })}>
                      {t.redoubleX4}
                    </button>
                  )}
                  {g.canPassRedouble && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-ghost" onClick={() => g.dispatch({ type: 'PASS_REDOUBLE' })}>
                      {t.pass}
                    </button>
                  )}
                  {g.canSingleHand && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-mint" onClick={() => g.dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                      {t.singleHand}
                    </button>
                  )}
                </>
              )}

              {hand.phase === 'PLAYING' && (
                <>
                  {g.canRevealTrump && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-amber" onClick={g.revealTrump}>
                      {t.revealTrump}
                    </button>
                  )}
                  {g.canDeclarePair && (
                    <button type="button" class="sc-btn sc-btn-sm sc-btn-mint" onClick={g.declarePair}>
                      {t.declarePair}
                    </button>
                  )}
                  {g.isMyTurn ? (
                    <span class="sc-chip sc-chip-cyan">{t.yourTurn}</span>
                  ) : (
                    <span class="sc-action-label">
                      {t.waiting} <strong style={{ color: 'var(--ink)' }}>{g.seatLabel(hand.turnSeat)}</strong>…
                    </span>
                  )}
                </>
              )}

              {hand.phase !== 'PLAYING' && !g.isMyTurn && hand.phase !== 'HAND_OVER' && hand.phase !== 'MATCH_OVER' && (
                <span class="sc-action-label">
                  {t.waiting} <strong style={{ color: 'var(--ink)' }}>{g.seatLabel(hand.turnSeat)}</strong>…
                </span>
              )}
            </div>

            {/* Player Hand Dock */}
            <div class="sc-hand-dock">
              <div class="sc-hand-row">
                {g.sortedHand.map((card) => {
                  const isPlayable = hand.phase === 'PLAYING' && g.legalPlayableIds.has(card.id);
                  const isDimmed = hand.phase === 'PLAYING' && g.isMyTurn && !isPlayable;
                  const isSeventh = hand.myHiddenSeventhCardId === card.id;
                  return (
                    <div key={card.id} class="sc-hand-card-slot">
                      <CardView
                        card={card}
                        points={g.pointsOf(card)}
                        playable={isPlayable}
                        dimmed={isDimmed}
                        isSeventh={isSeventh}
                        onClick={isPlayable ? () => g.playCard(card.id) : undefined}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </main>

          {/* Table Popovers */}
          {popover === 'lastTrick' && (
            <div class="sc-popover">
              <div class="sc-modal-head" style={{ marginBottom: '8px' }}>
                <h3 class="sc-modal-title" style={{ fontSize: '14px' }}>{t.lastTrick}</h3>
                <button type="button" class="sc-close-btn" onClick={() => setPopover(null)}>×</button>
              </div>
              {hand.lastCompletedTrick ? (
                <>
                  <div class="sc-panel-sub" style={{ textAlign: 'center', marginBottom: '6px' }}>
                    Trick #{hand.lastCompletedTrick.index + 1} • +{hand.lastCompletedTrick.points} pts • Won by{' '}
                    {hand.lastCompletedTrick.winner !== null ? g.seatLabel(hand.lastCompletedTrick.winner) : '—'}
                  </div>
                  <div class="sc-last-trick-row">
                    {hand.lastCompletedTrick.plays.map((p) => {
                      const won = hand.lastCompletedTrick?.winner === p.seat;
                      return (
                        <div key={p.seat} class={`sc-last-trick-item ${won ? 'is-winner' : ''}`}>
                          <CardView card={p.card} points={g.pointsOf(p.card)} size="sm" />
                          <span>{g.seatLabel(p.seat).split(' ')[0]}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div class="sc-panel-sub">No completed tricks yet.</div>
              )}
            </div>
          )}

          {popover === 'log' && (
            <div class="sc-popover">
              <div class="sc-modal-head" style={{ marginBottom: '8px' }}>
                <h3 class="sc-modal-title" style={{ fontSize: '14px' }}>{t.log}</h3>
                <button type="button" class="sc-close-btn" onClick={() => setPopover(null)}>×</button>
              </div>
              {g.eventLog.length === 0 ? (
                <div class="sc-panel-sub">No events yet.</div>
              ) : (
                g.eventLog.map((line, i) => (
                  <div key={i} class="sc-log-line">{line}</div>
                ))
              )}
            </div>
          )}

          {popover === 'emotes' && (
            <div class="sc-popover">
              <div class="sc-modal-head" style={{ marginBottom: '8px' }}>
                <h3 class="sc-modal-title" style={{ fontSize: '14px' }}>{t.emotes}</h3>
                <button type="button" class="sc-close-btn" onClick={() => setPopover(null)}>×</button>
              </div>
              <div class="sc-emote-grid">
                {EMOTES.map((em) => (
                  <button
                    type="button"
                    key={em}
                    class="sc-emote-btn"
                    onClick={() => {
                      g.sendEmote(em);
                      setPopover(null);
                    }}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          )}

          {popover === 'settings' && (
            <div class="sc-popover">
              <div class="sc-modal-head" style={{ marginBottom: '10px' }}>
                <h3 class="sc-modal-title" style={{ fontSize: '14px' }}>{t.settings}</h3>
                <button type="button" class="sc-close-btn" onClick={() => setPopover(null)}>×</button>
              </div>
              <div class="sc-rules-rows">
                <div class="sc-rule-row">
                  <span class="sc-rule-label">{t.sound}</span>
                  <Toggle on={g.soundOn} label={t.sound} onClick={g.toggleSound} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">{t.vibrate}</span>
                  <Toggle on={g.vibrateOn} label={t.vibrate} onClick={g.toggleVibrate} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">{t.fourColor}</span>
                  <Toggle on={g.fourColor} label={t.fourColor} onClick={g.toggleFourColor} />
                </div>
                <div class="sc-rule-row">
                  <span class="sc-rule-label">{t.language}</span>
                  <button type="button" class="sc-btn sc-btn-sm" onClick={g.toggleLang}>
                    {g.lang === 'en' ? 'English' : 'বাংলা'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Hand Over / Match Over Modal */}
          {(hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') && hand.outcome && (
            <div class="sc-backdrop">
              <div
                class={`sc-modal ${
                  hand.outcome.type === 'SCORED'
                    ? hand.outcome.madeContract
                      ? 'is-win'
                      : 'is-loss'
                    : ''
                }`}
              >
                <div class="sc-modal-head">
                  <h2 class="sc-modal-title">
                    {hand.phase === 'MATCH_OVER' ? t.matchOver : t.handOver}
                  </h2>
                  <span class="sc-chip">H#{hand.handNumber}</span>
                </div>

                {hand.outcome.type === 'REDEAL' ? (
                  <div class="sc-outcome-banner">
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '18px' }}>
                      {t.redeal}
                    </div>
                    <div class="sc-panel-sub" style={{ marginTop: '4px' }}>
                      {hand.outcome.reason.replace(/_/g, ' ')}
                    </div>
                  </div>
                ) : (
                  <>
                    <div class={`sc-outcome-banner ${hand.outcome.madeContract ? 'is-made' : 'is-failed'}`}>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '20px' }}>
                        {hand.outcome.madeContract ? t.made : t.failed}
                      </div>
                      <div class="sc-panel-sub" style={{ marginTop: '4px', color: 'inherit' }}>
                        Team {hand.outcome.biddingTeam === 0 ? 'A' : 'B'} •{' '}
                        {hand.outcome.gamePointsDelta > 0
                          ? `+${hand.outcome.gamePointsDelta}`
                          : hand.outcome.gamePointsDelta}{' '}
                        game pts
                        {hand.outcome.isSingleHand ? ' • SOLO' : ''}
                      </div>
                    </div>

                    <div class="sc-outcome-grid">
                      <div class="sc-stat-box">
                        <span class="sc-stat-k">Bidder Pts</span>
                        <span class="sc-stat-v">{hand.outcome.bidderPoints}</span>
                      </div>
                      <div class="sc-stat-box">
                        <span class="sc-stat-k">Target</span>
                        <span class="sc-stat-v">{hand.outcome.effectiveTarget}</span>
                      </div>
                      <div class="sc-stat-box">
                        <span class="sc-stat-k">Team A Score</span>
                        <span class="sc-stat-v" style={{ color: 'var(--team-a)' }}>
                          {view.teamScores[0] > 0 ? `+${view.teamScores[0]}` : view.teamScores[0]}
                        </span>
                      </div>
                      <div class="sc-stat-box">
                        <span class="sc-stat-k">Team B Score</span>
                        <span class="sc-stat-v" style={{ color: 'var(--team-b)' }}>
                          {view.teamScores[1] > 0 ? `+${view.teamScores[1]}` : view.teamScores[1]}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                {hand.phase === 'MATCH_OVER' && view.winnerTeam !== null && (
                  <div class="sc-outcome-banner is-made" style={{ marginBottom: '14px' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '18px' }}>
                      Team {view.winnerTeam === 0 ? 'A' : 'B'} Wins
                      {view.winnerTeam === myTeam ? ' — Victory!' : ''}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" class="sc-btn sc-btn-ghost" onClick={g.leaveToHome}>
                    {t.home}
                  </button>
                  {hand.phase === 'MATCH_OVER' ? (
                    <button type="button" class="sc-btn sc-btn-primary" onClick={g.rematch}>
                      {t.rematch}
                    </button>
                  ) : (
                    <button type="button" class="sc-btn sc-btn-primary" onClick={g.nextHand}>
                      {t.nextHand} →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* =================================================================
          GLOBAL MODALS (Profile, Friends, How to Play, Settings)
          ================================================================= */}
      {modal === 'profile' && (
        <div class="sc-backdrop" onClick={() => setModal(null)}>
          <div class="sc-modal" onClick={(e) => e.stopPropagation()}>
            <div class="sc-modal-head">
              <h2 class="sc-modal-title">{t.profile}</h2>
              <button type="button" class="sc-close-btn" onClick={() => setModal(null)}>×</button>
            </div>
            <label class="sc-panel-sub" style={{ display: 'block', marginBottom: '6px' }}>{t.nickname}</label>
            <input
              class="sc-input sc-input-text"
              value={g.nickname}
              maxLength={18}
              onInput={(e) => g.setNickname((e.currentTarget as HTMLInputElement).value)}
            />
            <div class="sc-panel-sub" style={{ marginTop: '16px' }}>{t.avatar}</div>
            <div class="sc-avatar-grid">
              {AVATAR_KEYS.map((k) => (
                <button
                  type="button"
                  key={k}
                  class={`sc-avatar-opt ${g.avatarKey === k ? 'is-selected' : ''}`}
                  onClick={() => g.setAvatarKey(k)}
                  aria-label={`Avatar ${k}`}
                >
                  <AvatarGlyph k={k} size={24} />
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '18px' }}>
              <button type="button" class="sc-btn sc-btn-primary sc-btn-sm" onClick={() => setModal(null)}>
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {modal === 'friends' && (
        <div class="sc-backdrop" onClick={() => setModal(null)}>
          <div class="sc-modal" onClick={(e) => e.stopPropagation()}>
            <div class="sc-modal-head">
              <h2 class="sc-modal-title">{t.friends}</h2>
              <button type="button" class="sc-close-btn" onClick={() => setModal(null)}>×</button>
            </div>
            {g.friends.map((f) => (
              <div key={f.id} class="sc-friend-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span class={`sc-status-dot ${f.status}`} />
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '14px' }}>{f.name}</div>
                    <div class="sc-panel-sub">
                      {f.status.replace('_', ' ').toUpperCase()} • {f.rating} ELO
                    </div>
                  </div>
                </div>
                {f.status === 'online' && (
                  <button
                    type="button"
                    class="sc-btn sc-btn-sm"
                    onClick={() => {
                      showToast(`Invited ${f.name}`);
                      setModal(null);
                    }}
                  >
                    Invite
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {modal === 'howto' && (
        <div class="sc-backdrop" onClick={() => setModal(null)}>
          <div class="sc-modal" onClick={(e) => e.stopPropagation()}>
            <div class="sc-modal-head">
              <h2 class="sc-modal-title">How to Play 29</h2>
              <button type="button" class="sc-close-btn" onClick={() => setModal(null)}>×</button>
            </div>
            <ul class="sc-howto-list">
              <li><strong>Deck &amp; Points (28 + 1):</strong> 32 cards (J, 9, A, 10, K, Q, 8, 7). Jack = 3, Nine = 2, Ace = 1, Ten = 1. Last trick bonus = +1.</li>
              <li><strong>Bidding:</strong> From the first 4 cards, bid 16–28 (or pass). Highest bidder locks a hidden trump suit (or 7th card) before the remaining 4 cards are dealt.</li>
              <li><strong>Double / Redouble:</strong> Defenders may double (×2) the stake; bidders can redouble (×4). Single Hand risks everything solo.</li>
              <li><strong>Trump Reveal:</strong> When void in the led suit, you may reveal the hidden trump holocron and play trump to win the trick.</li>
              <li><strong>K + Q Pair:</strong> Holding trump King &amp; Queen after reveal lets you declare Pair (±4 to the contract target).</li>
              <li><strong>Match Victory:</strong> First team to reach +6 (or push opponents to -6) takes the club crown.</li>
            </ul>
          </div>
        </div>
      )}

      {modal === 'settings' && (
        <div class="sc-backdrop" onClick={() => setModal(null)}>
          <div class="sc-modal" onClick={(e) => e.stopPropagation()}>
            <div class="sc-modal-head">
              <h2 class="sc-modal-title">{t.settings}</h2>
              <button type="button" class="sc-close-btn" onClick={() => setModal(null)}>×</button>
            </div>
            <div class="sc-rules-rows">
              <div class="sc-rule-row">
                <span class="sc-rule-label">{t.language}</span>
                <button type="button" class="sc-btn sc-btn-sm" onClick={g.toggleLang}>
                  {g.lang === 'en' ? 'English → বাংলা' : 'বাংলা → English'}
                </button>
              </div>
              <div class="sc-rule-row">
                <span class="sc-rule-label">{t.sound}</span>
                <Toggle on={g.soundOn} label={t.sound} onClick={g.toggleSound} />
              </div>
              <div class="sc-rule-row">
                <span class="sc-rule-label">{t.vibrate}</span>
                <Toggle on={g.vibrateOn} label={t.vibrate} onClick={g.toggleVibrate} />
              </div>
              <div class="sc-rule-row">
                <span class="sc-rule-label">{t.fourColor}</span>
                <Toggle on={g.fourColor} label={t.fourColor} onClick={g.toggleFourColor} />
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div class="sc-toast">{toast}</div>}
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
