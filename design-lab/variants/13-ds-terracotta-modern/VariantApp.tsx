import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { useGameController } from '@lab/shared/useGameController';

type Suit = 'S' | 'H' | 'D' | 'C';
type Seat = 0 | 1 | 2 | 3;
type Card = { id: string; suit: Suit; rank: string };

const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
const SUIT_NAMES: Record<Suit, string> = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
const SUIT_SHORT: Record<Suit, string> = { S: 'Spade', H: 'Heart', D: 'Diamond', C: 'Club' };
const TEAM_NAMES = ['Team A', 'Team B'];
const AVATAR_KEYS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'];
const AVATAR_PALETTE = [
  { bg: '#e4ad45', fg: '#201915' },
  { bg: '#234c99', fg: '#fff8eb' },
  { bg: '#bd452b', fg: '#fff8eb' },
  { bg: '#5b6b3b', fg: '#fff8eb' },
  { bg: '#201915', fg: '#f2c66e' },
  { bg: '#f0d3c5', fg: '#7a2717' },
  { bg: '#d6dff1', fg: '#18366f' },
  { bg: '#f2c66e', fg: '#7a2717' },
];

const ICONS: Record<string, any> = {
  users: (
    <>
      <path d="M16 20v-1.6a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20" />
      <circle cx="9" cy="7" r="3.2" />
      <path d="M22 20v-1.6a4 4 0 0 0-3-3.8M16.2 4.1a3.2 3.2 0 0 1 0 5.8" />
    </>
  ),
  bot: (
    <>
      <rect x="4" y="8" width="16" height="11" rx="3" />
      <path d="M12 4.5V8M8.5 13h.01M15.5 13h.01M9 19v1.6M15 19v1.6M1.5 12v3M22.5 12v3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9.2" />
      <path d="M2.8 12h18.4M12 2.8c2.6 2.5 3.9 5.6 3.9 9.2S14.6 18.7 12 21.2C9.4 18.7 8.1 15.6 8.1 12S9.4 5.3 12 2.8Z" />
    </>
  ),
  wifi: (
    <>
      <path d="M2.5 9.2a14 14 0 0 1 19 0M5.8 12.6a9.3 9.3 0 0 1 12.4 0M9.1 16a4.6 4.6 0 0 1 5.8 0" />
      <circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  arrowRight: <path d="M4 12h15M13 6l6 6-6 6" />,
  arrowLeft: <path d="M20 12H5M11 6l-6 6 6 6" />,
  play: <path d="M7 4.5 19 12 7 19.5Z" fill="currentColor" stroke="none" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2.2" />
      <path d="M16 8V6.2A2.2 2.2 0 0 0 13.8 4H6.2A2.2 2.2 0 0 0 4 6.2v7.6A2.2 2.2 0 0 0 6.2 16H8" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5 10-11" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.4" />
      <path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7M12 14.6v2.2" />
    </>
  ),
  book: (
    <>
      <path d="M12 6.4C10.4 5 8 4.4 4 4.8v13.4c4-.4 6.4.2 8 1.6 1.6-1.4 4-2 8-1.6V4.8c-4-.4-6.4.2-8 1.6Z" />
      <path d="M12 6.4v13.4" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.4a8 8 0 0 1 0 11.2" />
    </>
  ),
  vibrate: (
    <>
      <rect x="8" y="4" width="8" height="16" rx="2" />
      <path d="M4 8.5v7M20 8.5v7M1.5 10.5v3M22.5 10.5v3" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18h1.2a1.9 1.9 0 0 0 1.4-3.2 1.9 1.9 0 0 1 1.4-3.2H18a3 3 0 0 0 3-3.1A9 9 0 0 0 12 3Z" />
      <circle cx="7.8" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="10.2" cy="7.6" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.4" cy="7.4" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  log: (
    <>
      <path d="M5 5.5h14M5 10h14M5 14.5h9M5 19h6" />
    </>
  ),
  message: <path d="M4 5.5h16v11H9l-5 4.2V5.5Z" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  crown: <path d="m3 8 4.6 4L12 5l4.4 7L21 8l-2 11H5L3 8Z" />,
  cards: (
    <>
      <rect x="7" y="4" width="11" height="15" rx="2" transform="rotate(8 12.5 11.5)" />
      <rect x="5" y="6" width="11" height="15" rx="2" transform="rotate(-8 10.5 13.5)" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 7.2V12l3.2 2" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4.2v4.4h-4.4" />
    </>
  ),
  leave: (
    <>
      <path d="M9.5 4H5.2A1.2 1.2 0 0 0 4 5.2v13.6A1.2 1.2 0 0 0 5.2 20h4.3M14.5 8l4 4-4 4M18.5 12H9" />
    </>
  ),
  trophy: (
    <>
      <path d="M7.5 4h9v5.2a4.5 4.5 0 0 1-9 0V4ZM7.5 6H4v1.8A3.2 3.2 0 0 0 7.2 11M16.5 6H20v1.8A3.2 3.2 0 0 1 16.8 11M12 13.8V18M8.5 20h7" />
    </>
  ),
  star: <path d="m12 3.2 2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8L12 3.2Z" />,
  spark: <path d="M12 2.5c.6 5.4 3.9 8.7 9.5 9.5-5.6.8-8.9 4.1-9.5 9.5-.6-5.4-3.9-8.7-9.5-9.5 5.6-.8 8.9-4.1 9.5-9.5Z" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  flag: <path d="M6 21V4M6 5h11l-2 3.5L17 12H6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.6h.01" />
    </>
  ),
};

function Icon({ name, size = 18, stroke = 1.8 }: { name: string; size?: number; stroke?: number }) {
  return (
    <svg
      class="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={stroke}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {ICONS[name] ?? ICONS.info}
    </svg>
  );
}

function SuitMark({ suit, size = 18, title }: { suit: Suit; size?: number; title?: string }) {
  let shape: any;
  if (suit === 'H') {
    shape = <path d="M12 21s-7.2-4.5-9.4-8.2C.8 9.8 2.3 5.7 6 5.1c2.2-.4 4.1.6 6 2.9 1.9-2.3 3.8-3.3 6-2.9 3.7.6 5.2 4.7 3.4 7.7C19.2 16.5 12 21 12 21Z" />;
  } else if (suit === 'D') {
    shape = <path d="M12 2.2 21.6 12 12 21.8 2.4 12 12 2.2Z" />;
  } else if (suit === 'C') {
    shape = (
      <>
        <circle cx="12" cy="6.2" r="3" />
        <circle cx="6.5" cy="13.2" r="3" />
        <circle cx="17.5" cy="13.2" r="3" />
        <path d="M12 12.6c-.2 3.5-1.4 6.1-3.4 8.2h6.8c-2-2.1-3.2-4.7-3.4-8.2Z" />
      </>
    );
  } else {
    shape = <path d="M12 2.6c-2.5 3-7.9 5.9-7.9 10.2 0 2 1.6 3.4 3.5 3.4 1.2 0 2.2-.5 3-1.3-.2 2.2-1 3.7-2.6 4.6h8c-1.6-.9-2.4-2.4-2.6-4.6.8.8 1.8 1.3 3 1.3 1.9 0 3.5-1.4 3.5-3.4 0-4.3-5.4-7.2-7.9-10.2Z" />;
  }
  return (
    <svg
      class="suit-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      aria-label={title}
    >
      {shape}
    </svg>
  );
}

function AvatarSeal({ avatarKey, label }: { avatarKey?: string; label?: string }) {
  const known = AVATAR_KEYS.indexOf(avatarKey || '');
  let seed = known >= 0 ? known : 0;
  if (known < 0) {
    const text = avatarKey || 'kiln';
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 9973;
    seed = hash % AVATAR_PALETTE.length;
  }
  const palette = AVATAR_PALETTE[seed % AVATAR_PALETTE.length];
  const art = [
    <><circle cx="24" cy="25" r="10" fill="currentColor" /><path d="M7 41h34" stroke="currentColor" stroke-width="5" stroke-linecap="round" /></>,
    <><path d="M24 7 43 42H5Z" fill="currentColor" /><circle cx="24" cy="30" r="5" fill={palette.bg} /></>,
    <><circle cx="17" cy="24" r="9" fill="currentColor" /><rect x="25" y="15" width="17" height="18" rx="4" fill="currentColor" /></>,
    <><path d="M5 35a19 19 0 0 1 38 0Z" fill="currentColor" /><circle cx="24" cy="10" r="4.5" fill="currentColor" /></>,
    <><rect x="9" y="9" width="30" height="30" rx="5" fill="none" stroke="currentColor" stroke-width="5" /><circle cx="24" cy="24" r="7" fill="currentColor" /></>,
    <><rect x="7" y="13" width="8" height="24" rx="4" fill="currentColor" /><rect x="20" y="7" width="8" height="34" rx="4" fill="currentColor" /><rect x="33" y="21" width="8" height="18" rx="4" fill="currentColor" /></>,
    <><path d="M7 41V24a17 17 0 0 1 34 0v17h-9V25a8 8 0 0 0-16 0v16Z" fill="currentColor" /></>,
    <><path d="M10 24a14 14 0 0 1 28 0 14 14 0 0 1-28 0Z" fill="currentColor" /><path d="M24 6v36M6 24h36" stroke={palette.bg} stroke-width="4" /></>,
  ][seed % 8];
  return (
    <span
      class="avatar-seal"
      style={{ '--seal-bg': palette.bg, '--seal-fg': palette.fg } as any}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">{art}</svg>
    </span>
  );
}

function ClayCard({
  card,
  xs = false,
  faceDown = false,
  playable = false,
  locked = false,
}: {
  card?: Card;
  xs?: boolean;
  faceDown?: boolean;
  playable?: boolean;
  locked?: boolean;
}) {
  const sizeClass = xs ? ' clay-card--xs' : '';
  if (faceDown || !card) {
    return <div class={`clay-card clay-card--back${sizeClass}`} aria-hidden="true" />;
  }
  const court = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  return (
    <div
      class={`clay-card${sizeClass}${court ? ' clay-card--court' : ''}${playable ? ' is-playable' : ''}${locked ? ' is-locked' : ''}`}
      data-suit={card.suit}
      role="img"
      aria-label={`${card.rank} of ${SUIT_NAMES[card.suit]}`}
    >
      <span class="clay-card__corner">
        {card.rank}
        <SuitMark suit={card.suit} />
      </span>
      <span class="clay-card__center">
        {court ? <span class="clay-card__court">{card.rank}</span> : null}
        <SuitMark suit={card.suit} />
      </span>
      <span class="clay-card__corner clay-card__corner--br" aria-hidden="true">
        {card.rank}
        <SuitMark suit={card.suit} />
      </span>
    </div>
  );
}

function SettingToggle({
  label,
  icon,
  checked,
  onClick,
}: {
  label: string;
  icon: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" class="setting" role="switch" aria-checked={checked} onClick={onClick}>
      <span class="setting__label">
        <Icon name={icon} size={18} />
        {label}
      </span>
      <span class="switch" aria-hidden="true" />
    </button>
  );
}

function HowToPlay({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const steps = [
    ['Four seats, two teams', 'Partners sit opposite each other. Play passes around the table, and both teams chase the match target together.'],
    ['Bid from the minimum up', 'Bids climb one at a time. The highest bidder wins the right to name trump and must carry the contract.'],
    ['Name a trump suit', 'The bidder picks the suit that outranks everything else. The trump Jack and trump 9 are the two most valuable cards in the deck.'],
    ['Follow suit, chase points', 'Play the led suit if you can. The highest card of the led suit — or the highest trump — takes the trick. Every hand carries 29 card points.'],
    ['Call pairs and single hands', 'Declare a pair when the table allows it. A bold bidder can call a single hand and play alone against the defenders.'],
    ['Count the last trick', 'The final trick is worth extra when the house rules say so. Bank enough card points to make the contract and lift the team score.'],
  ];

  return (
    <div
      class="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="how-title">
        <div class="modal__head">
          <h2 class="modal__title" id="how-title">How to play 29</h2>
          <button type="button" class="icon-btn modal__close" onClick={onClose} aria-label="Close how to play">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div class="modal__body">
          <p class="how-lede">
            Twenty-Nine is a fast four-player partnership game played with a 32-card deck. Bid, choose trump, and win
            tricks to collect the 29 points hidden in each hand.
          </p>
          <div class="how-grid">
            {steps.map(([title, copy], index) => (
              <div class="how-step" key={title}>
                <span class="how-step__num" aria-hidden="true">{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </div>
            ))}
          </div>
          <p class="how-note">
            <strong>House rules are yours.</strong> The host can change the minimum bid, redeals, double/redouble,
            trump reveals, timers, voice and match target before the deal in the lobby.
          </p>
        </div>
      </div>
    </div>
  );
}

function Home({ c }: { c: any }) {
  const {
    nickname,
    setNickname,
    lang,
    toggleLang,
    soundOn,
    toggleSound,
    vibrateOn,
    toggleVibrate,
    fourColor,
    toggleFourColor,
    avatarKey,
    setAvatarKey,
    friends,
    startBotsMatch,
    createLobby,
    joinLobby,
  } = c;
  const [joinCode, setJoinCode] = useState('');
  const [showHow, setShowHow] = useState(false);
  const cleanCode = joinCode.trim();

  const submitJoin = (event: Event) => {
    event.preventDefault();
    if (cleanCode.length >= 4) joinLobby(cleanCode.toUpperCase());
  };

  return (
    <div class="screen home" data-fourcolor={fourColor ? 'true' : 'false'}>
      <header class="topbar">
        <div class="brand" aria-label="Kiln Club 29">
          <span class="brand-mark" aria-hidden="true">29</span>
          <span class="brand-word">
            Kiln Club
            <small>South Asian card room</small>
          </span>
        </div>
        <div class="topbar-actions">
          <button type="button" class="btn" onClick={toggleLang}>
            <Icon name="globe" size={17} />
            {lang === 'en' ? 'বাংলা' : 'English'}
          </button>
          <button type="button" class="btn" onClick={() => setShowHow(true)}>
            <Icon name="book" size={17} />
            How to play
          </button>
        </div>
      </header>

      <main class="home-main">
        <section class="hero">
          <div class="hero-copy">
            <h1 class="hero-title">
              Twenty-Nine,
              <em>fired bold.</em>
            </h1>
            <p class="hero-lede">
              The four-player classic from the subcontinent, rebuilt as a warm clay table for you and your partner.
              Bid sharp, call trump, take the tricks that count — no downloads, no noise, no fuss.
            </p>
            <div class="hero-actions">
              <button type="button" class="btn btn--primary btn--lg" onClick={() => startBotsMatch()}>
                <Icon name="play" size={17} />
                Play with bots
              </button>
              <a class="btn btn--ghost btn--lg" href="#play">
                <Icon name="users" size={18} />
                Sit with people
              </a>
            </div>
            <dl class="hero-facts">
              <div class="fact"><dt>4</dt><dd>players, 2 teams</dd></div>
              <div class="fact"><dt>29</dt><dd>points in every hand</dd></div>
              <div class="fact"><dt>0</dt><dd>accounts or installs</dd></div>
            </dl>
          </div>

          <div class="hero-art" aria-hidden="true">
            <div class="art-frame">
              <div class="art-disc">
                <i class="art-spoke" /><i class="art-spoke" /><i class="art-spoke" />
                <i class="art-spoke" /><i class="art-spoke" /><i class="art-spoke" />
              </div>
              <div class="art-arch" />
              <div class="art-block" />
            </div>
            <div class="art-ball" />
            <div class="art-fan">
              <div class="art-card">
                <span class="art-card__rank">7</span>
                <span class="art-card__pip"><SuitMark suit="H" size={34} /></span>
              </div>
              <div class="art-card">
                <span class="art-card__rank">A</span>
                <span class="art-card__pip"><SuitMark suit="S" size={34} /></span>
              </div>
              <div class="art-card">
                <span class="art-card__rank">K</span>
                <span class="art-card__pip"><SuitMark suit="D" size={34} /></span>
              </div>
            </div>
          </div>
        </section>

        <section class="console" id="play" aria-label="Play 29">
          <section class="console__identity">
            <h2 class="console-title">Take a seat</h2>
            <p class="console-copy">Pick the name and seal your partners will see across the table.</p>
            <label class="field">
              <span>Nickname</span>
              <input
                type="text"
                value={nickname || ''}
                maxLength={18}
                placeholder="e.g. Rumi"
                autoComplete="nickname"
                onInput={(event) => setNickname((event.target as HTMLInputElement).value)}
              />
            </label>
            <div class="avatar-grid" role="group" aria-label="Choose your seal">
              {AVATAR_KEYS.map((key, index) => (
                <button
                  type="button"
                  key={key}
                  class="avatar-option"
                  aria-pressed={avatarKey === key}
                  aria-label={`Seal ${index + 1}`}
                  title={`Seal ${index + 1}`}
                  onClick={() => setAvatarKey(key)}
                >
                  <AvatarSeal avatarKey={key} />
                </button>
              ))}
            </div>
          </section>

          <section class="console__play">
            <h2 class="console-title">Start a table</h2>
            <p class="console-copy">Play immediately against three bots, or open a room for friends near and far.</p>
            <div class="start-grid">
              <button type="button" class="start-btn start-btn--clay" onClick={() => startBotsMatch()}>
                <span class="start-btn__icon"><Icon name="bot" size={20} /></span>
                <span class="start-btn__text">
                  <strong>Play with bots</strong>
                  <small>Jump straight into a dealt hand</small>
                </span>
              </button>
              <button type="button" class="start-btn start-btn--ink" onClick={() => createLobby('online')}>
                <span class="start-btn__icon"><Icon name="globe" size={20} /></span>
                <span class="start-btn__text">
                  <strong>Host online</strong>
                  <small>Share a room code with anyone</small>
                </span>
              </button>
              <button type="button" class="start-btn" onClick={() => createLobby('lan')}>
                <span class="start-btn__icon"><Icon name="wifi" size={20} /></span>
                <span class="start-btn__text">
                  <strong>Host local Wi-Fi</strong>
                  <small>Fast play on the same network</small>
                </span>
              </button>
            </div>
            <form class="join-row" onSubmit={submitJoin}>
              <label class="field">
                <span>Join with a room code</span>
                <input
                  type="text"
                  value={joinCode}
                  maxLength={10}
                  placeholder="CODE"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellcheck={false}
                  onInput={(event) => setJoinCode((event.target as HTMLInputElement).value)}
                />
              </label>
              <button type="submit" class="btn btn--primary" disabled={cleanCode.length < 4}>
                Join
                <Icon name="arrowRight" size={17} />
              </button>
            </form>
          </section>

          <aside class="console__friends" aria-label="Friends">
            <h2 class="console-title">Friends</h2>
            <p class="console-copy">The people you play with most, at a glance.</p>
            {friends && friends.length > 0 ? (
              <ul class="friends-list">
                {friends.map((friend: any) => (
                  <li class="friend" key={friend.id}>
                    <AvatarSeal avatarKey={friend.id || friend.name} />
                    <span class="friend__main">
                      <span class="friend__name">{friend.name}</span>
                      <span class="friend__status">
                        <span class={`status-dot status-dot--${friend.status}`} aria-hidden="true" />
                        {friend.status === 'online' ? 'Online' : friend.status === 'in_game' ? 'In a game' : 'Offline'}
                      </span>
                    </span>
                    <span class="friend__rating" title="Rating" aria-label={`Rating ${friend.rating}`}>
                      {friend.rating}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p class="friends-empty">No friends saved yet. When you add regular partners, they will appear here.</p>
            )}
          </aside>

          <section class="console__settings" aria-label="Settings">
            <div class="settings-head">
              <h2 class="console-title">Settings</h2>
              <p class="console-copy">Tune the table to your taste. Everything saves as you tap.</p>
            </div>
            <div class="settings-grid">
              <SettingToggle label={lang === 'en' ? 'Language · English' : 'ভাষা · বাংলা'} icon="globe" checked={lang === 'bn'} onClick={toggleLang} />
              <SettingToggle label="Sound" icon="volume" checked={!!soundOn} onClick={toggleSound} />
              <SettingToggle label="Vibrate" icon="vibrate" checked={!!vibrateOn} onClick={toggleVibrate} />
              <SettingToggle label="Four-colour suits" icon="palette" checked={!!fourColor} onClick={toggleFourColor} />
            </div>
          </section>
        </section>
      </main>

      {showHow ? <HowToPlay onClose={() => setShowHow(false)} /> : null}
    </div>
  );
}

function prettyValue(value: any) {
  return String(value)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_]/g, ' ')
    .replace(/^./, (char) => char.toUpperCase());
}

type RuleOption = { value: any; label: string };

function enumOptions(value: any, base: RuleOption[]) {
  if (base.some((option) => String(option.value) === String(value))) return base;
  return [...base, { value, label: prettyValue(value) }];
}

const DIRECTION_OPTIONS: RuleOption[] = [
  { value: 'cw', label: 'Clockwise' },
  { value: 'ccw', label: 'Counter-clockwise' },
];

function directionOptions(value: any): RuleOption[] {
  const text = String(value).toLowerCase();
  if (text === 'cw' || text === 'clockwise') {
    return [
      { value, label: 'Clockwise' },
      { value: text === 'cw' ? 'ccw' : 'counterclockwise', label: 'Counter-clockwise' },
    ];
  }
  if (text === 'ccw' || text === 'counterclockwise') {
    return [
      { value: text === 'ccw' ? 'cw' : 'clockwise', label: 'Clockwise' },
      { value, label: 'Counter-clockwise' },
    ];
  }
  if (value === 1 || value === -1) {
    return [
      { value: 1, label: 'Clockwise' },
      { value: -1, label: 'Counter-clockwise' },
    ];
  }
  return enumOptions(value, DIRECTION_OPTIONS);
}
const ALL_PASS_OPTIONS: RuleOption[] = [
  { value: 'redeal', label: 'Redeal the hand' },
  { value: 'minusFive', label: 'Dealer team −5' },
];
const PAIR_TIMING_OPTIONS: RuleOption[] = [
  { value: 'beforeTrump', label: 'Before trump' },
  { value: 'afterTrump', label: 'After trump' },
];

function RuleSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <div class="rule">
      <span class="rule__label">{label}</span>
      <button type="button" class="switch-btn" role="switch" aria-checked={!!checked} aria-label={label} onClick={onChange} />
    </div>
  );
}

function RuleNumber({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  const current = Number.isFinite(Number(value)) ? Number(value) : min;
  return (
    <div class="rule">
      <span class="rule__label">{label}</span>
      <span class="stepper">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={current <= min}
          onClick={() => onChange(Math.max(min, current - step))}
        >
          <Icon name="minus" size={13} stroke={2.4} />
        </button>
        <span class="stepper__value" aria-live="polite">{current}</span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={current >= max}
          onClick={() => onChange(Math.min(max, current + step))}
        >
          <Icon name="plus" size={13} stroke={2.4} />
        </button>
      </span>
    </div>
  );
}

function RuleSeg({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: any;
  options: RuleOption[];
  onChange: (next: any) => void;
}) {
  const opts = enumOptions(value, options);
  return (
    <div class="rule rule--wide">
      <span class="rule__label">{label}</span>
      <span class="seg" role="group" aria-label={label}>
        {opts.map((option) => (
          <button
            type="button"
            key={String(option.value)}
            aria-pressed={String(option.value) === String(value)}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </span>
    </div>
  );
}

function Lobby({ c }: { c: any }) {
  const {
    seats,
    mySeat,
    mode,
    roomCode,
    locked,
    setLocked,
    rules: rawRules,
    updateRules,
    moveToSeat,
    startMatchFromLobby,
    leaveToHome,
    seatLabel,
    teamOfSeat,
    partnerSeat,
  } = c;
  const [copied, setCopied] = useState(false);
  const rules = rawRules || {};
  const seatSlots: Seat[] = [0, 1, 2, 3];
  const seatList: any[] = Array.isArray(seats) ? seats : [];
  const mySeatValue: number | null = typeof mySeat === 'number' ? mySeat : null;
  const filled = seatSlots.filter((seat) => seatList.some((person: any) => person.seat === seat)).length;
  const roomLabel = roomCode || (mode === 'lan' ? 'LOCAL' : 'ROOM');

  const copyRoom = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const personAt = (seat: Seat) => seatList.find((person: any) => person.seat === seat);

  return (
    <div class="screen lobby">
      <header class="topbar">
        <div class="brand" aria-label="Kiln Club 29">
          <span class="brand-mark" aria-hidden="true">29</span>
          <span class="brand-word">
            Kiln Club
            <small>South Asian card room</small>
          </span>
        </div>
        <div class="topbar-actions">
          <button type="button" class="btn btn--ghost" onClick={() => leaveToHome()}>
            <Icon name="leave" size={17} />
            Leave room
          </button>
        </div>
      </header>

      <main class="lobby-main">
        <section aria-label="Seats and room code">
          <h1 class="lobby-title">Fill the table.</h1>
          <p class="lobby-lede">
            {mode === 'lan'
              ? 'Everyone on this Wi-Fi network can join with the room code. Tap an open seat to move there.'
              : 'Send the room code to your partners. Tap any open seat to switch seats before the first deal.'}
          </p>

          <div class="room-ticket">
            <div class="room-ticket__main">
              <div>
                <span class="room-ticket__label">{mode === 'lan' ? 'Local Wi-Fi room code' : 'Online room code'}</span>
                <strong class="room-code" aria-label={`Room code ${roomLabel}`}>{roomLabel}</strong>
              </div>
            </div>
            <div class="room-ticket__actions">
              <button type="button" class="btn btn--sm" onClick={copyRoom} disabled={!roomCode}>
                <Icon name={copied ? 'check' : 'copy'} size={16} />
                {copied ? 'Copied' : 'Copy code'}
              </button>
              <button
                type="button"
                class="btn btn--sm"
                aria-pressed={!!locked}
                title={locked ? 'Room is locked. Tap to reopen it.' : 'Room is open. Tap to lock it.'}
                onClick={() => setLocked(!locked)}
              >
                <Icon name="lock" size={16} />
                {locked ? 'Room locked' : 'Room open'}
              </button>
            </div>
          </div>

          <div class="seat-grid" role="group" aria-label="Table seats">
            {seatSlots.map((seat) => {
              const occupant = personAt(seat);
              const team = teamOfSeat(seat);
              const isMe = !!occupant && mySeatValue === seat;
              const isPartner = mySeatValue !== null && seat === partnerSeat(mySeatValue) && !isMe;
              const seatRole = occupant
                ? occupant.isBot
                  ? 'Bot'
                  : isMe
                    ? 'You'
                    : isPartner
                      ? 'Partner'
                      : occupant.isHost
                        ? 'Host'
                        : 'Player'
                : '';
              return (
                <button
                  type="button"
                  key={seat}
                  class={`lobby-seat team-${team}${isMe ? ' is-me' : ''}${!occupant ? ' is-empty' : ''}`}
                  disabled={!!occupant}
                  aria-label={
                    occupant
                      ? `${seatLabel(seat)}: ${occupant.name}, ${TEAM_NAMES[team]}, ${seatRole}`
                      : `${seatLabel(seat)} is open. Sit here on ${TEAM_NAMES[team]}.`
                  }
                  onClick={() => {
                    if (!occupant) moveToSeat(seat);
                  }}
                >
                  <span class="lobby-seat__top">
                    {occupant ? (
                      <span class="lobby-seat__avatar">
                        <AvatarSeal avatarKey={occupant.avatarKey} />
                      </span>
                    ) : (
                      <span class="lobby-seat__plus" aria-hidden="true"><Icon name="plus" size={22} /></span>
                    )}
                    <span class="lobby-seat__team">{TEAM_NAMES[team]}</span>
                  </span>
                  {occupant ? (
                    <span>
                      <span class="lobby-seat__name">{occupant.name || seatLabel(seat)}</span>
                      <span class="lobby-seat__meta">
                        <span>{seatRole}</span>
                        {occupant.isHost && seatRole !== 'Host' ? <span>· Host</span> : null}
                        {occupant.isBot && seatRole !== 'Bot' ? <span>· Bot</span> : null}
                        {occupant.connected === false ? <span>· Reconnecting</span> : null}
                      </span>
                    </span>
                  ) : (
                    <span class="lobby-seat__empty">
                      <span class="lobby-seat__name">Open seat</span>
                      <span class="lobby-seat__cta">
                        Sit here
                        <Icon name="arrowRight" size={15} />
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <aside class="lobby-side" aria-label="House rules and start">
          <section class="rules-sheet">
            <div class="rules-head">
              <h2 class="rules-title">House rules</h2>
              <span class="rules-note">{filled} of 4 seats taken</span>
            </div>
            <div class="rules-scroll">
              <div class="rules-group">
                <h3 class="rules-group__title">Bidding &amp; turn</h3>
                <div class="rule-grid">
                  <RuleSeg
                    label="Turn direction"
                    value={rules.direction}
                    options={directionOptions(rules.direction)}
                    onChange={(value) => updateRules({ direction: value })}
                  />
                  <RuleNumber
                    label="Minimum bid"
                    value={rules.minBid}
                    min={15}
                    max={20}
                    step={1}
                    onChange={(value) => updateRules({ minBid: value })}
                  />
                  <RuleNumber
                    label="Turn timer (seconds)"
                    value={rules.turnTimerSeconds}
                    min={10}
                    max={60}
                    step={5}
                    onChange={(value) => updateRules({ turnTimerSeconds: value })}
                  />
                  <RuleNumber
                    label="Match target score"
                    value={rules.matchTargetScore}
                    min={50}
                    max={500}
                    step={50}
                    onChange={(value) => updateRules({ matchTargetScore: value })}
                  />
                  <RuleSwitch
                    label="Allow voice chat"
                    checked={!!rules.voiceAllowed}
                    onChange={() => updateRules({ voiceAllowed: !rules.voiceAllowed })}
                  />
                  <RuleSwitch
                    label="Last-trick bonus"
                    checked={!!rules.lastTrickBonus}
                    onChange={() => updateRules({ lastTrickBonus: !rules.lastTrickBonus })}
                  />
                  <RuleSwitch
                    label="Auto-double a high bid"
                    checked={!!rules.autoDoubleHighBid}
                    onChange={() => updateRules({ autoDoubleHighBid: !rules.autoDoubleHighBid })}
                  />
                </div>
              </div>

              <div class="rules-group">
                <h3 class="rules-group__title">Trump, doubles &amp; pairs</h3>
                <div class="rule-grid">
                  <RuleSwitch
                    label="Seventh card as trump"
                    checked={!!rules.allowSeventhCardTrump}
                    onChange={() => updateRules({ allowSeventhCardTrump: !rules.allowSeventhCardTrump })}
                  />
                  <RuleSwitch
                    label="Reveal trump when void"
                    checked={!!rules.mustRevealWhenVoid}
                    onChange={() => updateRules({ mustRevealWhenVoid: !rules.mustRevealWhenVoid })}
                  />
                  <RuleSwitch
                    label="Must overtrump"
                    checked={!!rules.mustOvertrump}
                    onChange={() => updateRules({ mustOvertrump: !rules.mustOvertrump })}
                  />
                  <RuleSwitch
                    label="Allow double &amp; redouble"
                    checked={!!rules.allowDoubleRedouble}
                    onChange={() => updateRules({ allowDoubleRedouble: !rules.allowDoubleRedouble })}
                  />
                  <RuleSwitch
                    label="Allow single hand"
                    checked={!!rules.allowSingleHand}
                    onChange={() => updateRules({ allowSingleHand: !rules.allowSingleHand })}
                  />
                  <RuleSeg
                    label="Pair timing"
                    value={rules.pairTiming}
                    options={PAIR_TIMING_OPTIONS}
                    onChange={(value) => updateRules({ pairTiming: value })}
                  />
                  <RuleSeg
                    label="If everyone passes"
                    value={rules.allPassAction}
                    options={ALL_PASS_OPTIONS}
                    onChange={(value) => updateRules({ allPassAction: value })}
                  />
                </div>
              </div>

              <div class="rules-group">
                <h3 class="rules-group__title">Redeals</h3>
                <div class="rule-grid">
                  <RuleSwitch
                    label="Redeal zero-point first hand"
                    checked={!!rules.redealZeroPointInitialHand}
                    onChange={() => updateRules({ redealZeroPointInitialHand: !rules.redealZeroPointInitialHand })}
                  />
                  <RuleSwitch
                    label="Redeal four Jacks"
                    checked={!!rules.redealFourJacks}
                    onChange={() => updateRules({ redealFourJacks: !rules.redealFourJacks })}
                  />
                  <RuleSwitch
                    label="Redeal bidder with no trump"
                    checked={!!rules.redealBidderNoTrump}
                    onChange={() => updateRules({ redealBidderNoTrump: !rules.redealBidderNoTrump })}
                  />
                </div>
              </div>
            </div>
          </section>

          <div class="lobby-actions">
            <button
              type="button"
              class="btn btn--primary btn--lg btn--block"
              disabled={filled < 4}
              onClick={() => startMatchFromLobby()}
            >
              <Icon name="play" size={17} />
              {filled < 4 ? `Waiting for ${4 - filled} more ${4 - filled === 1 ? 'player' : 'players'}` : 'Deal the first hand'}
            </button>
            <p class="start-hint">
              {filled < 4
                ? `${roomLabel} stays open while seats fill. Share the code, or leave and start a bots match instead.`
                : 'All four seats are taken. Check the house rules, then deal.'}
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}

/* TSX_LOBBY_END */

function TrickSlot({
  play,
  position,
  isWinner,
  points,
}: {
  play: { seat: number; card: Card };
  position: string;
  isWinner: boolean;
  points: number;
}) {
  return (
    <div class={`trick-slot trick-slot--${position}${isWinner ? ' is-winner' : ''}`}>
      {isWinner ? (
        <span class="winner-flag" title="Trick winner">
          <Icon name="crown" size={12} />
        </span>
      ) : null}
      <ClayCard card={play.card} />
      {points > 0 ? (
        <span class="point-flag" aria-label={`${points} card points`}>{points}</span>
      ) : null}
    </div>
  );
}

function SeatPod({
  position,
  name,
  seatLabel,
  person,
  relation,
  isTurn,
  speech,
  highestBid,
  passed,
  cardsLeft,
  hasPair,
  timer,
}: {
  position: string;
  name: string;
  seatLabel: string;
  person: any;
  relation: string;
  isTurn: boolean;
  speech?: string;
  highestBid?: number | null;
  passed?: boolean;
  cardsLeft?: number;
  hasPair?: boolean;
  timer?: number;
}) {
  return (
    <div
      class={`seat seat--${position}${isTurn ? ' is-turn' : ''}`}
      role="group"
      aria-label={`${seatLabel}: ${name}, ${relation}${isTurn ? ', their turn' : ''}`}
    >
      <span class="seat__avatar">
        <AvatarSeal avatarKey={person?.avatarKey} />
      </span>
      <span class="seat__info">
        <span class="seat__name">{name}</span>
        <span class="seat__meta">
          <span>{relation}</span>
          {isTurn && timer && timer > 0 ? (
            <span class="seat__chip"><Icon name="clock" size={11} />{timer}s</span>
          ) : null}
          {highestBid !== null && highestBid !== undefined ? (
            <span class="seat__chip seat__chip--bid">Bid {highestBid}</span>
          ) : null}
          {passed ? <span class="seat__chip seat__chip--pass">Pass</span> : null}
          {hasPair ? <span class="seat__chip">Pair</span> : null}
          {cardsLeft && cardsLeft > 0 ? (
            <span class="seat__chip" title={`${cardsLeft} cards left`}>
              <Icon name="cards" size={11} />{cardsLeft}
            </span>
          ) : null}
        </span>
      </span>
      {speech ? (
        <span class="seat__speech" role="status">{speech}</span>
      ) : null}
    </div>
  );
}

const EMOTES = ['Nice bid!', 'Well played', 'Your lead', 'So close!', 'Good game', 'Take your time'];

function signed(value: number) {
  return `${value > 0 ? '+' : ''}${value}`;
}

function Table({ c }: { c: any }) {
  const {
    view,
    hand,
    sortedHand,
    legalPlayableIds,
    canBidAmounts,
    canPassBid,
    canChooseTrump,
    canSeventhCard,
    canDouble,
    canPassDouble,
    canRedouble,
    canPassRedouble,
    canSingleHand,
    canRevealTrump,
    canDeclarePair,
    isMyTurn,
    activeSpeech,
    eventLog,
    turnSecondsLeft,
    maxBid,
    seats,
    mySeat,
    fourColor,
    roomCode,
    mode,
    rules: topRules,
    placeBid,
    passBid,
    chooseTrump,
    chooseSeventhCardTrump,
    playCard,
    revealTrump,
    declarePair,
    nextHand,
    rematch,
    sendEmote,
    dispatch,
    leaveToHome,
    seatLabel,
    teamOfSeat,
    partnerSeat,
    leftSeat,
    rightSeat,
    pointsOf,
  } = c;
  const [asideOpen, setAsideOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAsideOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!view || !hand) {
    return (
      <div class="screen table-screen" data-fourcolor={fourColor ? 'true' : 'false'}>
        <div class="overlay" style={{ position: 'absolute' }}>
          <div class="result-card" role="status">
            <span class="result-badge"><Icon name="cards" size={26} /></span>
            <h1 class="result-title">Setting the table.</h1>
            <p class="result-text">The cards are on their way. This will only take a moment.</p>
            <div class="result-actions">
              <button type="button" class="btn btn--primary" onClick={() => leaveToHome()}>
                <Icon name="leave" size={17} />
                Back to home
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const me: number = typeof mySeat === 'number' ? mySeat : typeof view.seat === 'number' ? view.seat : 0;
  const myTeam: number = typeof view.team === 'number' ? view.team : teamOfSeat(me);
  const partner = partnerSeat(me);
  const left = leftSeat(me);
  const right = rightSeat(me);
  const phase = hand.phase;
  const scores: number[] = Array.isArray(view.teamScores) ? view.teamScores : [0, 0];
  const cardPoints: number[] = Array.isArray(hand.teamCardPoints) ? hand.teamCardPoints : [0, 0];
  const rules = view.rules || topRules || {};
  const target = hand.effectiveTarget ?? rules.matchTargetScore ?? 0;
  const multiplier = 1 << Math.max(0, Number(hand.doubleLevel) || 0);
  const topBid = hand.highestBid ?? null;
  const bidderSeat = hand.highestBidder;
  const passedBidders: number[] = Array.isArray(hand.passedBidders) ? hand.passedBidders : [];
  const trick = hand.currentTrick;
  const lastTrick = hand.lastCompletedTrick;
  const visibleTrump: Suit | null =
    hand.visibleTrumpSuit || (SUITS.includes(hand.trumpRevealed) ? hand.trumpRevealed : null);
  const timerTotal = Math.max(1, Number(rules.turnTimerSeconds) || 30);
  const timerPct = Math.max(0, Math.min(100, ((Number(turnSecondsLeft) || 0) / timerTotal) * 100));

  const posOf = (seat: number) =>
    seat === me ? 'bottom' : seat === partner ? 'top' : seat === left ? 'left' : seat === right ? 'right' : null;

  const personFor = (seat: number) => (seats || []).find((person: any) => person.seat === seat);
  const nameFor = (seat: number) => personFor(seat)?.name || seatLabel(seat);
  const turnSeat = hand.turnSeat;
  const turnName = typeof turnSeat === 'number' ? nameFor(turnSeat) : 'the table';
  const relationFor = (seat: number) =>
    seat === partner ? `Partner · ${TEAM_NAMES[teamOfSeat(seat)]}` : `${seat === me ? 'You' : 'Opponent'} · ${TEAM_NAMES[teamOfSeat(seat)]}`;

  const hasPair = (seat: number) =>
    Array.isArray(hand.pairDeclaredBySeat)
      ? hand.pairDeclaredBySeat.includes(seat)
      : hand.pairDeclaredBySeat === seat;

  const idOf = (seat: number) => (seat === partner ? 'partner' : seat === left ? 'left' : seat === right ? 'right' : 'self');

  const seatPod = (seat: number) => {
    const position = idOf(seat) === 'partner' ? 'partner' : idOf(seat);
    const person = personFor(seat);
    const self = seat === me;
    return (
      <SeatPod
        key={seat}
        position={position}
        name={nameFor(seat)}
        seatLabel={seatLabel(seat)}
        person={person}
        relation={relationFor(seat)}
        isTurn={turnSeat === seat && phase !== 'HAND_OVER' && phase !== 'MATCH_OVER'}
        speech={activeSpeech ? activeSpeech[seat as Seat] : undefined}
        highestBid={bidderSeat === seat ? topBid : null}
        passed={passedBidders.includes(seat)}
        cardsLeft={self ? 0 : hand.cardCounts ? hand.cardCounts[seat] : 0}
        hasPair={hasPair(seat)}
        timer={turnSeat === seat ? turnSecondsLeft : 0}
      />
    );
  };

  const canPlayNow = phase === 'PLAYING' && !!isMyTurn;
  const cards: Card[] = Array.isArray(sortedHand) ? sortedHand : [];
  const myBidTurn = (Array.isArray(canBidAmounts) && canBidAmounts.length > 0) || !!canPassBid;
  const myTrumpTurn = !!canChooseTrump;
  const myDoubleTurn = !!(canDouble || canPassDouble || canRedouble || canPassRedouble);
  const trickPlays: any[] = trick && Array.isArray(trick.plays) ? trick.plays : [];
  const lastPlays: any[] = lastTrick && Array.isArray(lastTrick.plays) ? lastTrick.plays : [];
  const logs: string[] = Array.isArray(eventLog) ? eventLog.slice(-24).reverse() : [];
  const phaseLabel: Record<string, string> = {
    WAITING_DEAL: 'Dealing',
    BIDDING: 'Bidding',
    CHOOSE_TRUMP: 'Choosing trump',
    DOUBLE_REDOUBLE: 'Double window',
    PLAYING: 'Playing tricks',
    HAND_OVER: 'Hand complete',
    MATCH_OVER: 'Match complete',
  };

  let arenaIcon = 'cards';
  let arenaTitle = 'Dealing the clay';
  let arenaSub = 'Shuffling the 32-card deck';
  if (phase === 'BIDDING') {
    arenaIcon = 'star';
    arenaTitle = topBid !== null ? `Bid at ${topBid}` : 'Bids are open';
    arenaSub = `Min ${rules.minBid ?? 15} · Max ${maxBid ?? 28}`;
  } else if (phase === 'CHOOSE_TRUMP') {
    arenaIcon = 'spark';
    arenaTitle = 'Trump to be named';
    arenaSub = hand.isSeventhCardTrump ? 'Seventh card plays as trump' : 'Trump stays hidden until played';
  } else if (phase === 'DOUBLE_REDOUBLE') {
    arenaIcon = 'flag';
    arenaTitle = 'Double window';
    arenaSub = hand.doubleStage
      ? prettyValue(hand.doubleStage)
      : hand.doubleLevel
        ? `Stakes now ×${multiplier}`
        : 'Stakes are still single';
  } else if (phase === 'PLAYING') {
    arenaIcon = 'cards';
    arenaTitle = isMyTurn ? (trickPlays.length ? 'Play a card' : 'Lead a card') : `Waiting for ${turnName}`;
    arenaSub = trick && trick.ledSuit
      ? `Led suit: ${SUIT_SHORT[trick.ledSuit as Suit]}`
      : `Trick ${(Array.isArray(hand.completedTricks) ? hand.completedTricks.length : 0) + 1}`;
  } else if (phase === 'HAND_OVER') {
    arenaIcon = 'trophy';
    arenaTitle = 'Hand complete';
    arenaSub = 'Scores are on the table';
  } else if (phase === 'MATCH_OVER') {
    arenaIcon = 'trophy';
    arenaTitle = 'Match complete';
    arenaSub = 'The kiln has cooled';
  }

  let handTip = `${cards.length} cards in hand`;
  if (phase === 'PLAYING') {
    if (isMyTurn) {
      if (trick && trick.ledSuit) {
        const count = cards.filter((card) => legalPlayableIds && legalPlayableIds.has(card.id)).length;
        handTip = count < cards.length
          ? `Follow ${SUIT_SHORT[trick.ledSuit as Suit]} if you can. Gold rings mark legal cards.`
          : 'Any card in your hand is legal. Choose one to play.';
      } else {
        handTip = 'You have the lead. Any card in your hand is legal.';
      }
    } else {
      handTip = `Waiting for ${turnName} to play a card.`;
    }
  } else if (phase === 'BIDDING') {
    handTip = myBidTurn ? 'Make a bid or pass. The highest bid wins trump.' : `Waiting for ${turnName} to bid.`;
  } else if (phase === 'CHOOSE_TRUMP') {
    handTip = canChooseTrump ? 'Name the trump suit, or make the seventh card trump.' : `Waiting for ${nameFor(bidderSeat ?? turnSeat ?? me)} to name trump.`;
  } else if (phase === 'DOUBLE_REDOUBLE') {
    handTip = myDoubleTurn ? 'Raise the stakes or pass.' : 'The table is deciding whether to double.';
  } else if (phase === 'WAITING_DEAL') {
    handTip = 'The next hand is being dealt.';
  }

  const dealerName = typeof hand.dealer === 'number' ? nameFor(hand.dealer) : '—';
  const isOverlay = phase === 'HAND_OVER' || phase === 'MATCH_OVER';
  const outcome = hand.outcome;
  const matchWinner =
    typeof view.winnerTeam === 'number'
      ? view.winnerTeam
      : typeof hand.winnerTeam === 'number'
        ? hand.winnerTeam
        : scores[1] > scores[0]
          ? 1
          : 0;

  const deltaValue = outcome && outcome.gamePointsDelta;
  let deltaText = '';
  if (Array.isArray(deltaValue)) {
    deltaText = `${TEAM_NAMES[0]} ${signed(Number(deltaValue[0]) || 0)} · ${TEAM_NAMES[1]} ${signed(Number(deltaValue[1]) || 0)}`;
  } else if (typeof deltaValue === 'number') {
    deltaText = `${TEAM_NAMES[outcome.biddingTeam ?? 0]} ${signed(deltaValue)} game points`;
  }
  const biddingTeam = outcome && typeof outcome.biddingTeam === 'number' ? outcome.biddingTeam : teamOfSeat(bidderSeat ?? me);

  const renderActionPanel = () => {
    if (phase === 'BIDDING') {
      return (
        <>
          <div class={`turn-line${myBidTurn ? ' is-me' : ''}`}>
            <span class="turn-dot" aria-hidden="true" />
            {myBidTurn ? (
              <>
                <strong>Your bid</strong>
                <span>Pass or raise the bid.</span>
              </>
            ) : (
              <>
                <strong>{turnName}</strong>
                <span>is bidding…</span>
              </>
            )}
          </div>
          {myBidTurn ? (
            <div class="action-row">
              <div class="bid-grid" role="group" aria-label="Bid amounts">
                {(Array.isArray(canBidAmounts) ? canBidAmounts : []).map((amount: number) => (
                  <button type="button" key={amount} class="bid-btn" onClick={() => placeBid(amount)} aria-label={`Bid ${amount}`}>
                    {amount}
                  </button>
                ))}
              </div>
              {canPassBid ? (
                <button type="button" class="btn" onClick={() => passBid()}>
                  Pass
                </button>
              ) : null}
            </div>
          ) : (
            <span class="empty-note">
              {topBid !== null
                ? `Highest bid so far: ${topBid} by ${nameFor(bidderSeat ?? me)}.`
                : `Bids open from ${rules.minBid ?? 15} to ${maxBid ?? 28}.`}
            </span>
          )}
        </>
      );
    }

    if (phase === 'CHOOSE_TRUMP') {
      return (
        <>
          <div class={`turn-line${myTrumpTurn || canSeventhCard ? ' is-me' : ''}`}>
            <span class="turn-dot" aria-hidden="true" />
            {myTrumpTurn || canSeventhCard ? (
              <>
                <strong>Name trump</strong>
                <span>Pick the suit that lifts your hand.</span>
              </>
            ) : (
              <>
                <strong>{nameFor(bidderSeat ?? turnSeat ?? me)}</strong>
                <span>is choosing trump…</span>
              </>
            )}
          </div>
          {myTrumpTurn || canSeventhCard ? (
            <div class="action-row">
              {myTrumpTurn ? (
                <div class="suit-picker" role="group" aria-label="Choose trump suit">
                  {SUITS.map((suit) => (
                    <button type="button" key={suit} class="suit-btn" data-suit={suit} onClick={() => chooseTrump(suit)} aria-label={`Make ${SUIT_NAMES[suit]} trump`}>
                      <SuitMark suit={suit} />
                      {SUIT_NAMES[suit]}
                    </button>
                  ))}
                </div>
              ) : null}
              {canSeventhCard ? (
                <button type="button" class="btn btn--ochre" onClick={() => chooseSeventhCardTrump()}>
                  <Icon name="cards" size={15} />
                  Seventh-card trump
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      );
    }

    if (phase === 'DOUBLE_REDOUBLE') {
      return (
        <>
          <div class={`turn-line${myDoubleTurn ? ' is-me' : ''}`}>
            <span class="turn-dot" aria-hidden="true" />
            {myDoubleTurn ? (
              <>
                <strong>Raise the stakes?</strong>
                <span>Double, redouble, or pass.</span>
              </>
            ) : (
              <>
                <strong>{turnName}</strong>
                <span>is considering the double…</span>
              </>
            )}
          </div>
          {canDouble || canPassDouble || canRedouble || canPassRedouble ? (
            <div class="action-row">
              {canDouble ? (
                <button type="button" class="btn btn--ochre" onClick={() => dispatch({ type: 'DOUBLE' })}>
                  Double
                </button>
              ) : null}
              {canPassDouble ? (
                <button type="button" class="btn" aria-label="Pass the double" onClick={() => dispatch({ type: 'PASS_DOUBLE' })}>
                  Pass
                </button>
              ) : null}
              {canRedouble ? (
                <button type="button" class="btn btn--cream" onClick={() => dispatch({ type: 'REDOUBLE' })}>
                  Redouble
                </button>
              ) : null}
              {canPassRedouble ? (
                <button type="button" class="btn" aria-label="Pass the redouble" onClick={() => dispatch({ type: 'PASS_REDOUBLE' })}>
                  Pass
                </button>
              ) : null}
            </div>
          ) : (
            <span class="empty-note">Stakes are at ×{multiplier}. The bidding side and defenders take turns deciding.</span>
          )}
        </>
      );
    }

    if (phase === 'PLAYING') {
      return (
        <>
          <div class={`turn-line${isMyTurn ? ' is-me' : ''}`}>
            <span class="turn-dot" aria-hidden="true" />
            {isMyTurn ? (
              <>
                <strong>Your turn</strong>
                <span>{trickPlays.length ? 'Follow the lead if you can.' : 'Lead the next trick.'}</span>
              </>
            ) : (
              <>
                <strong>{turnName}</strong>
                <span>is playing…</span>
              </>
            )}
          </div>
          {canRevealTrump || canDeclarePair || canSingleHand ? (
            <div class="action-row">
              {canRevealTrump ? (
                <button type="button" class="btn btn--ochre" onClick={() => revealTrump()}>
                  <Icon name="eye" size={15} />
                  Reveal trump
                </button>
              ) : null}
              {canDeclarePair ? (
                <button type="button" class="btn btn--cream" onClick={() => declarePair()}>
                  <Icon name="star" size={15} />
                  Declare pair
                </button>
              ) : null}
              {canSingleHand ? (
                <button type="button" class="btn btn--ochre" onClick={() => dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                  <Icon name="spark" size={15} />
                  Single hand
                </button>
              ) : null}
            </div>
          ) : (
            <span class="empty-note">
              {trick && trick.ledSuit ? `Led suit: ${SUIT_NAMES[trick.ledSuit as Suit]}.` : 'The trick is open.'} Match target: {target}.
            </span>
          )}
        </>
      );
    }

    if (phase === 'WAITING_DEAL') {
      return (
        <div class="turn-line">
          <span class="turn-dot" aria-hidden="true" />
          <strong>Dealing</strong>
          <span>The cards are being shuffled.</span>
        </div>
      );
    }

    return (
      <div class="turn-line">
        <span class="turn-dot" aria-hidden="true" />
        <strong>{phaseLabel[phase] || prettyValue(phase)}</strong>
        <span>Use the result card to continue.</span>
      </div>
    );
  };

  return (
    <div class="screen table-screen" data-fourcolor={fourColor ? 'true' : 'false'}>
      <div class="table-shell">
        <div class="table-main">
          <header class="table-bar">
            <div class="table-bar__left">
              <button type="button" class="btn" onClick={() => leaveToHome()} aria-label="Leave table and return home">
                <Icon name="leave" size={16} />
                Leave
              </button>
              <span class="room-chip" title="Room code">
                <Icon name="cards" size={14} />
                <b>{roomCode || (mode === 'lan' ? 'LOCAL' : '29')}</b>
              </span>
            </div>
            <div class="table-bar__right">
              <span class="table-title">
                Hand {hand.handNumber ?? 1} · Dealer {dealerName}
              </span>
              <button
                type="button"
                class="btn mobile-log-toggle"
                onClick={() => setAsideOpen(true)}
                aria-expanded={asideOpen}
                aria-controls="table-notes"
              >
                <Icon name="log" size={16} />
                Notes
              </button>
            </div>
          </header>

          <div class="score-ribbon" role="group" aria-label="Scores and contract">
            <div class={`team-score${myTeam === 0 ? ' is-mine' : ''}`}>
              <span class="team-score__label">
                <span class="team-score__name">
                  {TEAM_NAMES[0]}
                  {myTeam === 0 ? <span class="team-score__tag">You</span> : null}
                </span>
                <span class="team-score__sub">Card pts {cardPoints[0] ?? 0}</span>
              </span>
              <span class="team-score__value" aria-label={`${TEAM_NAMES[0]} match score ${scores[0] ?? 0}`}>{scores[0] ?? 0}</span>
            </div>

            <div class="contract-strip" role="group" aria-label="Contract">
              <span class="pill">Target <b>{target}</b></span>
              <span class="pill pill--ochre">Bid <b>{topBid ?? '—'}</b></span>
              <span class="pill" title="Current multiplier">×{multiplier}</span>
              <span class={`pill pill--trump${visibleTrump ? ' pill--cream' : ''}`}>
                {visibleTrump ? (
                  <>
                    <SuitMark suit={visibleTrump} size={13} />
                    {SUIT_NAMES[visibleTrump]}
                  </>
                ) : (
                  <>
                    <Icon name="eye" size={13} />
                    {hand.isSeventhCardTrump ? 'Seventh-card trump' : 'Trump hidden'}
                  </>
                )}
              </span>
              {typeof hand.singleHandSeat === 'number' ? <span class="pill pill--ochre">Single hand</span> : null}
              {hand.pairDeclaredByTeam !== null && hand.pairDeclaredByTeam !== undefined ? (
                <span class="pill">Pair called</span>
              ) : null}
            </div>

            <div class={`team-score team-score--rivals${myTeam === 1 ? ' is-mine' : ''}`}>
              <span class="team-score__label">
                <span class="team-score__name">
                  {TEAM_NAMES[1]}
                  {myTeam === 1 ? <span class="team-score__tag">You</span> : null}
                </span>
                <span class="team-score__sub">Card pts {cardPoints[1] ?? 0}</span>
              </span>
              <span class="team-score__value" aria-label={`${TEAM_NAMES[1]} match score ${scores[1] ?? 0}`}>{scores[1] ?? 0}</span>
            </div>
          </div>

          <div class="felt" role="group" aria-label="Card table">
            {typeof partner === 'number' ? seatPod(partner) : null}
            {typeof left === 'number' ? seatPod(left) : null}
            {typeof right === 'number' ? seatPod(right) : null}
            {seatPod(me)}

            <div class="arena" role="group" aria-label="Current trick">
              {turnSeat !== null && turnSeat !== undefined && Number(turnSecondsLeft) > 0 && !isOverlay && phase !== 'WAITING_DEAL' ? (
                <div class="arena__timer" title="Seconds left on the turn">
                  <Icon name="clock" size={12} />
                  <span>{turnSecondsLeft}s</span>
                  <span class="arena__timer-bar" aria-hidden="true">
                    <span style={{ width: `${timerPct}%` }} />
                  </span>
                </div>
              ) : null}

              <div class="trick-grid">
                {trickPlays.map((play: any) => {
                  const position = posOf(play.seat);
                  if (!position) return null;
                  return (
                    <TrickSlot
                      key={`trick-${play.seat}-${play.card?.id}`}
                      play={play}
                      position={position}
                      isWinner={trick && trick.winner !== null && trick.winner !== undefined && trick.winner === play.seat}
                      points={Number(pointsOf(play.card)) || 0}
                    />
                  );
                })}

                {trickPlays.length === 0 ? (
                  <div class="arena__center">
                    <span class="arena__glyph"><Icon name={arenaIcon} size={20} /></span>
                    <span class="arena__text">{arenaTitle}</span>
                    <span class="arena__sub">{arenaSub}</span>
                  </div>
                ) : (
                  <div class="arena__center arena__center--occupied">
                    {trick && trick.ledSuit && !(trick.winner !== null && trick.winner !== undefined) ? (
                      <>
                        <span class="arena__glyph"><SuitMark suit={trick.ledSuit as Suit} size={20} /></span>
                        <span class="arena__text">{SUIT_SHORT[trick.ledSuit as Suit]} led</span>
                      </>
                    ) : (
                      <>
                        <span class="arena__glyph"><Icon name="crown" size={20} /></span>
                        <span class="arena__text">{trick && trick.winner !== null && trick.winner !== undefined ? 'Trick taken' : 'In play'}</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div class="hand-dock">
            <div class="action-panel" role="group" aria-label="Your actions">
              {renderActionPanel()}
              {phase !== 'PLAYING' && phase !== 'HAND_OVER' && phase !== 'MATCH_OVER' && canSingleHand ? (
                <div class="action-row">
                  <button type="button" class="btn btn--ochre" onClick={() => dispatch({ type: 'DECLARE_SINGLE_HAND' })}>
                    <Icon name="spark" size={15} />
                    Single hand
                  </button>
                </div>
              ) : null}
            </div>

            <div class="hand-wrap">
              <div class="hand-row" role="group" aria-label="Your hand">
                {cards.length === 0 ? (
                  <span class="hand-empty">No cards in hand right now.</span>
                ) : (
                  cards.map((card) => {
                    const legal = !!(legalPlayableIds && legalPlayableIds.has(card.id));
                    const playable = canPlayNow && legal;
                    const locked = canPlayNow && !legal;
                    const isSeventh = !!hand.myHiddenSeventhCardId && hand.myHiddenSeventhCardId === card.id;
                    const cardName = `${card.rank} of ${SUIT_NAMES[card.suit]}`;
                    return (
                      <button
                        type="button"
                        key={card.id}
                        class={`card-play${isSeventh ? ' is-seventh' : ''}`}
                        disabled={!playable}
                        onClick={() => playCard(card.id)}
                        aria-label={playable ? `Play ${cardName}` : `${cardName}${locked ? ', not legal this turn' : ''}`}
                        title={playable ? `Play ${cardName}` : cardName}
                      >
                        <ClayCard card={card} playable={playable} locked={locked} />
                      </button>
                    );
                  })
                )}
              </div>
              <p class="hand-tip" aria-live="polite">{handTip}</p>
            </div>
          </div>
        </div>

        {asideOpen ? (
          <button type="button" class="aside-scrim" aria-label="Close table notes" onClick={() => setAsideOpen(false)} />
        ) : null}

        <aside id="table-notes" class={`table-aside${asideOpen ? ' is-open' : ''}`} aria-label="Last trick, hand log and quick words">
          <div class="aside-head">
            <h2 class="aside-title">Table notes</h2>
            <button type="button" class="icon-btn aside-close" onClick={() => setAsideOpen(false)} aria-label="Close table notes">
              <Icon name="close" size={19} />
            </button>
          </div>

          <section class="aside-section">
            <h3 class="aside-section__title">Last trick</h3>
            {lastPlays.length > 0 ? (
              <>
                <div class="last-trick__cards">
                  {lastPlays.map((play: any) => (
                    <span class="last-trick__card" key={`last-${play.seat}-${play.card?.id}`}>
                      <ClayCard card={play.card} xs />
                      <span class="last-trick__who">{nameFor(play.seat)}</span>
                    </span>
                  ))}
                </div>
                <p class="last-trick__summary">
                  {lastTrick && lastTrick.winner !== null && lastTrick.winner !== undefined
                    ? `${nameFor(lastTrick.winner)} took the trick`
                    : 'Trick complete'}
                  {typeof lastTrick?.points === 'number' ? ` · ${lastTrick.points} card pts` : ''}.
                </p>
              </>
            ) : (
              <p class="empty-note">Nothing here yet. The first finished trick will be laid out for review.</p>
            )}
          </section>

          <section class="aside-section">
            <h3 class="aside-section__title">Hand log</h3>
            {logs.length > 0 ? (
              <ul class="log-list">
                {logs.map((line, index) => (
                  <li key={`${index}-${line}`}>{line}</li>
                ))}
              </ul>
            ) : (
              <p class="empty-note">Bids, trumps and tricks will be noted here as the hand unfolds.</p>
            )}
          </section>

          <section class="aside-section">
            <h3 class="aside-section__title">Quick words</h3>
            <div class="emote-grid">
              {EMOTES.map((text) => (
                <button type="button" key={text} class="emote-btn" onClick={() => sendEmote(text)}>
                  {text}
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>

      {isOverlay ? (
        <div class="overlay">
          {phase === 'MATCH_OVER' ? (
            <div class="result-card" role="dialog" aria-modal="true" aria-labelledby="result-title">
              <span class={`result-badge${matchWinner === myTeam ? '' : ' result-badge--cobalt'}`}>
                <Icon name="trophy" size={27} />
              </span>
              <h2 class="result-title" id="result-title">
                {matchWinner === myTeam ? 'Your team takes the match.' : `${TEAM_NAMES[matchWinner]} takes the match.`}
              </h2>
              <p class="result-text">
                {matchWinner === myTeam
                  ? 'Sharp bids, steady trump and a partner who turned up at the right trick. The table is yours.'
                  : 'The other side strung together the better contracts. Shuffle up and take the rematch.'}
              </p>
              <div class="result-scores" role="group" aria-label="Final match score">
                <div class={`result-team${myTeam === 0 ? ' is-mine' : ''}`}>
                  <span>{TEAM_NAMES[0]}{myTeam === 0 ? ' · You' : ''}</span>
                  <strong>{scores[0] ?? 0}</strong>
                </div>
                <span class="result-vs">vs</span>
                <div class={`result-team${myTeam === 1 ? ' is-mine' : ''}`}>
                  <span>{TEAM_NAMES[1]}{myTeam === 1 ? ' · You' : ''}</span>
                  <strong>{scores[1] ?? 0}</strong>
                </div>
              </div>
              <div class="result-actions">
                <button type="button" class="btn btn--primary btn--lg" onClick={() => rematch()}>
                  <Icon name="refresh" size={17} />
                  Rematch
                </button>
                <button type="button" class="btn btn--ghost btn--lg" onClick={() => leaveToHome()}>
                  <Icon name="leave" size={17} />
                  Leave table
                </button>
              </div>
            </div>
          ) : (
            <div class="result-card" role="dialog" aria-modal="true" aria-labelledby="result-title">
              {outcome && outcome.type === 'REDEAL' ? (
                <>
                  <span class="result-badge result-badge--clay"><Icon name="refresh" size={27} /></span>
                  <h2 class="result-title" id="result-title">Redeal.</h2>
                  <p class="result-text">
                    Back into the kiln these cards go{outcome.reason ? ` — ${prettyValue(outcome.reason).toLowerCase()}` : ''}. No
                    score changes; the next hand starts fresh.
                  </p>
                </>
              ) : (
                <>
                  <span class={`result-badge${outcome && outcome.madeContract ? '' : ' result-badge--clay'}`}>
                    <Icon name={outcome && outcome.madeContract ? 'trophy' : 'refresh'} size={27} />
                  </span>
                  <h2 class="result-title" id="result-title">
                    {outcome && outcome.madeContract ? 'Contract made.' : 'Contract broken.'}
                  </h2>
                  <p class="result-text">
                    {outcome
                      ? `${TEAM_NAMES[biddingTeam]} ${outcome.madeContract ? 'carried' : 'missed'} the ${topBid ?? '—'} bid${
                          outcome.isSingleHand ? ' on a bold single hand' : ''
                        }. ${Number(outcome.bidderPoints) || 0} card points to the bidding side, ${Number(outcome.defenderPoints) || 0} to the defenders.`
                      : 'The hand is scored and the next deal is ready.'}
                  </p>
                  <div class="result-scores" role="group" aria-label="Current match score">
                    <div class={`result-team${myTeam === 0 ? ' is-mine' : ''}`}>
                      <span>{TEAM_NAMES[0]}{myTeam === 0 ? ' · You' : ''}</span>
                      <strong>{scores[0] ?? 0}</strong>
                    </div>
                    <span class="result-vs">vs</span>
                    <div class={`result-team${myTeam === 1 ? ' is-mine' : ''}`}>
                      <span>{TEAM_NAMES[1]}{myTeam === 1 ? ' · You' : ''}</span>
                      <strong>{scores[1] ?? 0}</strong>
                    </div>
                  </div>
                  {deltaText || (outcome && outcome.effectiveTarget !== undefined) ? (
                    <div class="result-delta">
                      {deltaText ? <span>{deltaText}</span> : null}
                      {outcome && outcome.effectiveTarget !== undefined ? (
                        <span>Target {outcome.effectiveTarget}</span>
                      ) : null}
                    </div>
                  ) : null}
                </>
              )}
              <div class="result-actions">
                <button type="button" class="btn btn--primary btn--lg" onClick={() => nextHand()}>
                  Next hand
                  <Icon name="arrowRight" size={17} />
                </button>
                <button type="button" class="btn btn--ghost btn--lg" onClick={() => leaveToHome()}>
                  <Icon name="leave" size={17} />
                  Leave table
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

/* TSX_TABLE_END */

function App() {
  const ctrl = useGameController() as any;
  if (ctrl.screen === 'lobby') return <Lobby c={ctrl} />;
  if (ctrl.screen === 'table') return <Table c={ctrl} />;
  return <Home c={ctrl} />;
}

render(<App />, document.getElementById('app')!);
