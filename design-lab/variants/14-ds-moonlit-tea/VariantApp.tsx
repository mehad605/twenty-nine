import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { useGameController } from '@lab/shared/useGameController';

/* ------------------------------------------------------------------ */
/* Icons & suit marks — authored SVG, one stroke weight, no emoji      */
/* ------------------------------------------------------------------ */

type IconName =
  | 'moon'
  | 'copy'
  | 'check'
  | 'lock'
  | 'unlock'
  | 'users'
  | 'volume'
  | 'mute'
  | 'vibrate'
  | 'wifi'
  | 'bot'
  | 'globe'
  | 'play'
  | 'send'
  | 'back'
  | 'clock'
  | 'crown'
  | 'cards'
  | 'star'
  | 'spark'
  | 'cup'
  | 'lamp'
  | 'leaf'
  | 'drop'
  | 'flower'
  | 'eye'
  | 'book'
  | 'settings'
  | 'close'
  | 'coin'
  | 'flag'
  | 'plus'
  | 'info';

const ICON_PATHS: Record<IconName, ComponentChildren> = {
  moon: <path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8.2 8.2 0 1 0 10.1 10.1Z" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
      <path d="M15.5 5.5v-.2a2 2 0 0 0-2-2H6.8a2.3 2.3 0 0 0-2.3 2.3v6.7a2 2 0 0 0 2 2h.2" />
    </>
  ),
  check: <path d="m4.5 12.5 4.8 4.8L19.5 6.8" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 7.5-1.7" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c.4-3.2 2.6-5 5.5-5s5.1 1.8 5.5 5" />
      <path d="M15.5 5.7a3.1 3.1 0 0 1 0 5.7M17.3 14.9c1.9.5 3 2 3.3 4.3" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4Z" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4Z" />
      <path d="m15.5 9.5 5 5m0-5-5 5" />
    </>
  ),
  vibrate: (
    <>
      <rect x="8" y="4" width="8" height="16" rx="2" />
      <path d="M4.5 9v6M19.5 9v6" />
    </>
  ),
  wifi: (
    <>
      <path d="M3.5 9.5a12.5 12.5 0 0 1 17 0M6.5 12.8a8.2 8.2 0 0 1 11 0M9.5 16a3.8 3.8 0 0 1 5 0" />
      <circle cx="12" cy="19" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  bot: (
    <>
      <rect x="4.5" y="8" width="15" height="11" rx="3" />
      <path d="M12 8V4.8M9 13v1.4M15 13v1.4M9.5 16.4h5" />
      <circle cx="12" cy="3.8" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.7 12h16.6M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5S9.4 5.9 12 3.5Z" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5Z" />,
  send: <path d="M4 11.5 20 4l-6.4 16-2.7-6.2L4 11.5Z" />,
  back: <path d="M19 12H5m6-6-6 6 6 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.6V12l3 1.9" />
    </>
  ),
  crown: <path d="m3.5 8 4.6 4L12 5l3.9 7 4.6-4-1.7 10.5H5.2L3.5 8Z" />,
  cards: (
    <>
      <rect x="7.5" y="4.5" width="10" height="14" rx="2" transform="rotate(8 12.5 11.5)" />
      <rect x="5" y="6" width="10" height="14" rx="2" />
    </>
  ),
  star: <path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7L7.2 19l1-5.4-4-3.8 5.4-.7L12 4Z" />,
  spark: <path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.9L12 18.5l-1.8-5.8L4.5 10.8 10.2 9 12 3.5ZM18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" />,
  cup: (
    <>
      <path d="M5 9h12v5.5a4.5 4.5 0 0 1-4.5 4.5h-3A4.5 4.5 0 0 1 5 14.5V9ZM17 10.5h1.3a2.6 2.6 0 0 1 0 5.2H17M4 21h14" />
      <path d="M8.5 3.5c-.8 1 .8 1.6 0 2.8M12.5 3.5c-.8 1 .8 1.6 0 2.8" />
    </>
  ),
  lamp: (
    <>
      <path d="M12 3v2.5M7 9.5c0-1.6 2.2-2.8 5-2.8s5 1.2 5 2.8L15.6 15H8.4L7 9.5ZM9.5 15v3.5h5V15M8 20.5h8" />
    </>
  ),
  leaf: <path d="M5 19C5 10 10 5 19.5 4.5 19 14 14 19 5 19Zm0 0 8.5-8.5" />,
  drop: <path d="M12 3.8c3.3 4 6 7.2 6 10.4a6 6 0 0 1-12 0c0-3.2 2.7-6.4 6-10.4Z" />,
  flower: (
    <>
      <circle cx="12" cy="12" r="2.3" />
      <path d="M12 9.7c-1.4-2.6-1.2-5.2.6-6.2 1.8 1 2 3.6.6 6.2M14.3 12c2.6-1.4 5.2-1.2 6.2.6-1 1.8-3.6 2-6.2.6M12 14.3c1.4 2.6 1.2 5.2-.6 6.2-1.8-1-2-3.6-.6-6.2M9.7 12c-2.6 1.4-5.2 1.2-6.2-.6 1-1.8 3.6-2 6.2-.6" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12S6.3 5.8 12 5.8 21.2 12 21.2 12 17.7 18.2 12 18.2 2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  book: <path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v15H7a2.5 2.5 0 0 0-2.5 2.5v-15ZM4.5 18.5A2.5 2.5 0 0 1 7 16h12.5v4H7a2.5 2.5 0 0 1-2.5-1.5Z" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  coin: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.5v9M9.5 9.8h4a1.9 1.9 0 0 1 0 3.8h-4M9.5 13.6h5" />
    </>
  ),
  flag: <path d="M6 21V4m0 0h11.5l-2.2 4 2.2 4H6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 11v5.2M12 7.8v.4" />
    </>
  ),
};

function Icon({ name, class: cls }: { name: IconName; class?: string }) {
  const filled = name === 'play' || name === 'star' || name === 'send';
  return (
    <svg
      class={cls}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

const SUIT_PATHS: Record<string, string> = {
  S: 'M12 2.8C8.2 7.8 4 10.2 4 13.8a4.2 4.2 0 0 0 7 3.1c-.2 1.9-.8 3.1-1.8 4.2h5.6c-1-1.1-1.6-2.3-1.8-4.2a4.2 4.2 0 0 0 7-3.1c0-3.6-4.2-6-8-11Z',
  H: 'M12 20.6S3.6 15.6 3.6 9.7A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 8.4 2.5c0 5.9-8.4 10.9-8.4 10.9Z',
  D: 'M12 2.6 19.8 12 12 21.4 4.2 12 12 2.6Z',
  C: 'M12 3.2a3.7 3.7 0 0 0-3.1 5.7 3.7 3.7 0 1 0 1.5 6.6c-.1 2-.7 3.3-1.8 4.5h6.8c-1.1-1.2-1.7-2.5-1.8-4.5a3.7 3.7 0 1 0 1.5-6.6A3.7 3.7 0 0 0 12 3.2Z',
};

function Suit({ suit, filled = true }: { suit: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" stroke-width={filled ? 0 : 1.75} stroke-linejoin="round">
      <path d={SUIT_PATHS[suit] ?? SUIT_PATHS.S} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Avatars — ceramic tile marks                                       */
/* ------------------------------------------------------------------ */

const AVATARS: { key: string; icon: IconName }[] = [
  { key: 'moon', icon: 'moon' },
  { key: 'cup', icon: 'cup' },
  { key: 'lamp', icon: 'lamp' },
  { key: 'leaf', icon: 'leaf' },
  { key: 'star', icon: 'star' },
  { key: 'drop', icon: 'drop' },
  { key: 'flower', icon: 'flower' },
  { key: 'eye', icon: 'eye' },
];

function AvatarIcon({ k }: { k?: string }) {
  const found = AVATARS.find((a) => a.key === k) ?? AVATARS[0];
  return <Icon name={found.icon} />;
}

/* ------------------------------------------------------------------ */
/* Bilingual copy — English / বাংলা                                    */
/* ------------------------------------------------------------------ */

const STR = {
  tagline: ['Chai tapri card room', 'চায়ের দোকানের তাসের আসর'],
  heroA: ['The night is warm.', 'রাতটা উষ্ণ।'],
  heroB: ['Your hand is hotter.', 'আর তোমার হাত আরও।'],
  heroLede: [
    'Twenty-Nine, played under a string of lanterns. Four seats, two teams, one steaming glass beside your elbow. Pull up a stool.',
    'লণ্ঠনের নিচে বাইশ-গোনা তাসের আসর। চারটি চেয়ার, দুটি দল, আর কনুইয়ের পাশে ধোঁয়া ওঠা এক গ্লাস চা। চেয়ার টেনে বসো।',
  ],
  sceneCaption: ['Midnight special · 29 points', 'মধ্যরাতের স্পেশাল · ২৯ পয়েন্ট'],
  takeSeat: ['Take your seat', 'চেয়ার নাও'],
  nickname: ['Nickname', 'ডাকনাম'],
  nicknamePh: ['What should the tapri call you?', 'দোকানদার তোমাকে কী বলে ডাকবে?'],
  avatar: ['Table mark', 'টেবিল চিহ্ন'],
  playBots: ['Play with bots', 'বটদের সাথে খেলো'],
  playBotsSub: ['Three regulars, dealt in ten seconds', 'তিন পুরনো খেলোয়াড়, দশ সেকেন্ডেই শুরু'],
  hostOnline: ['Host online', 'অনলাইনে ঘর খোলো'],
  hostOnlineSub: ['Share a room code', 'রুম কোড শেয়ার করো'],
  hostLan: ['Host local Wi-Fi', 'লোকাল ওয়াই-ফাই'],
  hostLanSub: ['Same router, no internet', 'একই রাউটার, ইন্টারনেট ছাড়া'],
  joinRoom: ['Join with a code', 'কোড দিয়ে ঢোকো'],
  joinPh: ['Room code', 'রুম কোড'],
  join: ['Join', 'ঢোকো'],
  friends: ['Tapri regulars', 'নিয়মিত খেলোয়াড়'],
  friendsCount: ['around tonight', 'আজ রাতে আছে'],
  noFriends: ['No regulars around yet. Host a room and share the code.', 'এখনও কেউ আসেনি। ঘর খুলে কোড শেয়ার করো।'],
  online: ['online', 'অনলাইন'],
  inGame: ['in a game', 'খেলায় ব্যস্ত'],
  offline: ['away', 'অনুপস্থিত'],
  invite: ['Invite', 'ডাকো'],
  howTo: ['How to play', 'খেলার নিয়ম'],
  settings: ['Settings', 'সেটিংস'],
  houseNote: ['House rule of the night', 'আজকের ঘরের নিয়ম'],
  houseNoteBody: [
    'Bid for the right to pick trump, then chase 29 points with your partner across the table. Kings, tens and the last trick carry the weight.',
    'ট্রাম্প বাছার অধিকারের জন্য বিড করো, তারপর টেবিলের উল্টো দিকের সঙ্গীর সাথে ২৯ পয়েন্টের দৌড়। রাজা, দশ আর শেষ কাটের দাম সবচেয়ে বেশি।',
  ],
  language: ['Language', 'ভাষা'],
  languageSub: ['Deck language and table talk', 'টেবিলের ভাষা'],
  sound: ['Sound', 'শব্দ'],
  soundSub: ['Card slaps and chirps', 'তাস আর বাজনা'],
  vibrate: ['Vibrate', 'কম্পন'],
  vibrateSub: ['Buzz on your turn (phones)', 'তোমার পালায় কম্পন (ফোনে)'],
  fourColor: ['Four-colour deck', 'চার রঙের ডেক'],
  fourColorSub: ['Spades black, hearts red, diamonds amber, clubs mint', 'স্পেড কালো, হার্ট লাল, ডায়মন্ড অ্যাম্বার, ক্লাব মিন্ট'],
  rulesTitle: ['How Twenty-Nine is played', 'টুয়েন্টি-নাইন কীভাবে খেলবেন'],
  rulesList: [
    ['Bid your points', 'পয়েন্টে বিড করো'],
    ['Everyone gets 8 cards and bids from 15 upward for the right to set trump. Pass and the next seat bids.', 'সবার হাতে ৮টি তাস। ১৫ থেকে বিড শুরু, সবচেয়ে বেশি ডাকলে ট্রাম্প বাছার অধিকার। পাস করলে পরের চেয়ার ডাকে।'],
    ['Pick trump, maybe reveal', 'ট্রাম্প বাছো, চাইলে দেখাও'],
    ['The highest bidder names a suit. The seventh card may be offered as a hidden trump. Partners may declare a pair for bonus points.', 'সবচেয়ে বেশি ডাকার লোক রঙ ঠিক করে। সপ্তম তাস গোপন ট্রাম্প হতে পারে। সঙ্গী জোড়া ঘোষণা করে বোনাস নিতে পারে।'],
    ['Follow suit, take tricks', 'রঙ মানো, কাট জেতো'],
    ['Play the led suit if you can. Highest trump wins a cut. Points sit in kings, tens, aces and the last trick.', 'সামর্থ্য থাকলে যে রঙ চালানো হয়েছে সেটাই খেলতে হবে। সর্বোচ্চ ট্রাম্প কাট জেতে। রাজা, দশ, টেক্কা আর শেষ কাটে পয়েন্ট।'],
    ['Make the contract', 'চুক্তি রক্ষা করো'],
    ['The bidding team must reach its target. Make it and bank the points; fail and defenders collect. First team to the match target lifts the cup.', 'বিড করা দলকে ঘোষিত লক্ষ্যে পৌঁছাতে হবে। পারলে পয়েন্ট তাদের, না পারলে প্রতিপক্ষের। আগে লক্ষ্যে পৌঁছানো দলই চ্যাম্পিয়ন।'],
  ],
  close: ['Close', 'বন্ধ করো'],
  lobbyRoom: ['Room', 'রুম'],
  copy: ['Copy', 'কপি'],
  copied: ['Copied', 'কপি হয়েছে'],
  hostOnlineTag: ['Online room', 'অনলাইন ঘর'],
  hostLanTag: ['Local Wi-Fi', 'লোকাল ওয়াই-ফাই'],
  waiting: ['Waiting for the table to fill', 'টেবিল ভরার অপেক্ষা'],
  tableFull: ['Everyone is seated', 'সবাই বসে গেছে'],
  seatNames: ['Seat', 'চেয়ার'],
  seatTaken: ['Taken', 'দখলে'],
  emptySeat: ['Empty seat — tap to sit', 'খালি চেয়ার — বসতে ট্যাপ করো'],
  moveHint: ['Tap an empty stool to move. The host deals when everyone is ready.', 'খালি চেয়ারে ট্যাপ করে জায়গা নাও। সবাই তৈরি হলে হোস্ট তাস বিলি করবে।'],
  host: ['Host', 'হোস্ট'],
  you: ['You', 'তুমি'],
  bot: ['Bot', 'বট'],
  lockRoom: ['Lock room', 'ঘর লক করো'],
  unlockRoom: ['Unlock room', 'লক খোলো'],
  locked: ['Locked', 'লক'],
  startMatch: ['Deal the first hand', 'প্রথম হাত বিলি করো'],
  waitingHost: ['Waiting for the host to deal…', 'হোস্টের তাস বিলির অপেক্ষা…'],
  leave: ['Leave', 'বেরিয়ে যাও'],
  rules: ['House rules', 'ঘরের নিয়ম'],
  rulesByHost: ['Only the host can change these', 'শুধু হোস্ট এগুলো বদলাতে পারে'],
  rMinBid: ['Minimum bid', 'সর্বনিম্ন বিড'],
  rTarget: ['Match target', 'ম্যাচ লক্ষ্য'],
  rTimer: ['Turn timer', 'পালার সময়'],
  rLastTrick: ['Last trick bonus', 'শেষ কাট বোনাস'],
  rZeroRedeal: ['Redeal on zero-point hand', 'শূন্য পয়েন্টে রিবিল'],
  rFourJacks: ['Redeal on four jacks', 'চার জোকারে রিবিল'],
  rNoTrumpRedeal: ['Redeal if bidder has no trump', 'বিডার ট্রাম্পহীন হলে রিবিল'],
  rRevealVoid: ['Reveal when void', 'রঙ না থাকলে দেখাও'],
  rOvertrump: ['Must overtrump', 'উচ্চতর ট্রাম্প দাও'],
  rSeventh: ['Seventh-card trump', 'সপ্তম তাস ট্রাম্প'],
  rSingle: ['Allow single hand', 'এক হাতের খেলা'],
  rAutoDouble: ['Auto-double high bid', 'উচ্চ বিডে অটো-ডাবল'],
  rDouble: ['Allow double / redouble', 'ডাবল / রিডাবল'],
  rVoice: ['Table voice', 'টেবিল ভয়েস'],
  on: ['On', 'চালু'],
  off: ['Off', 'বন্ধ'],
  hand: ['Hand', 'হাত'],
  target: ['Target', 'লক্ষ্য'],
  bid: ['Bid', 'বিড'],
  noBid: ['No bid', 'বিড নেই'],
  trump: ['Trump', 'ট্রাম্প'],
  hiddenTrump: ['Hidden trump', 'গোপন ট্রাম্প'],
  noTrump: ['Not set', 'এখনও নেই'],
  sevenCardTrump: ['7th card trump', '৭ম তাস ট্রাম্প'],
  doubleLabel: ['Double', 'ডাবল'],
  singleHand: ['Single hand', 'এক হাত'],
  pair: ['Pair', 'জোড়া'],
  us: ['Our team', 'আমাদের দল'],
  them: ['Their team', 'ওদের দল'],
  cardsLeft: ['cards', 'তাস'],
  turn: ['On turn', 'পালা'],
  dealer: ['Dealer', 'বিলি'],
  bidder: ['Bidder', 'বিডার'],
  points: ['pts', 'পয়েন্ট'],
  trick: ['Trick', 'কাট'],
  trickOf: ['Trick', 'কাট'],
  yourTurn: ['Your turn', 'তোমার পালা'],
  waitingTurn: ['Waiting on the table', 'টেবিলের দিকে তাকাও'],
  waitingTurnBody: ['Cards you can legally play will glow when it is your turn.', 'তোমার পালা হলে বৈধ তাসগুলো জ্বলজ্বল করবে।'],
  pickCard: ['Pick a card to play', 'খেলার জন্য একটি তাস বাছো'],
  bidTitle: ['Name your bid', 'তোমার বিড বলো'],
  bidHint: ['Bid above the current high, or pass.', 'বর্তমান সর্বোচ্চের উপরে ডাকো, নয়তো পাস।'],
  pass: ['Pass', 'পাস'],
  highest: ['Highest', 'সর্বোচ্চ'],
  chooseTrumpTitle: ['Choose trump', 'ট্রাম্প বাছো'],
  chooseTrumpHint: ['Pick the suit that will cut the table.', 'যে রঙ টেবিল কাটবে সেটি বাছো।'],
  seventhTrump: ['Use the hidden 7th card as trump', 'গোপন ৭ম তাসকে ট্রাম্প করো'],
  doubleTitle: ['Double or pass', 'ডাবল না পাস'],
  doubleHint: ['Raise the stakes for the bidding team.', 'বিড করা দলের ঝুঁকি বাড়াও।'],
  redoubleTitle: ['Redouble or pass', 'রিডাবল না পাস'],
  redoubleHint: ['Answer the double and raise the pot again.', 'ডাবলের জবাব দিয়ে পয়েন্ট আরও বাড়াও।'],
  doubleBtn: ['Double', 'ডাবল করো'],
  redoubleBtn: ['Redouble', 'রিডাবল করো'],
  chooseTrumpFirst: ['Choose a trump to continue', 'চালিয়ে যেতে ট্রাম্প বাছো'],
  revealTrump: ['Reveal trump', 'ট্রাম্প দেখাও'],
  revealHint: ['Showing your trump doubles the hand.', 'ট্রাম্প দেখালে হাতের দাম দ্বিগুণ।'],
  declarePair: ['Declare pair', 'জোড়া ঘোষণা'],
  declarePairHint: ['You hold two natural trump cards — claim the pair bonus.', 'তোমার হাতে দুটি আসল ট্রাম্প তাস — জোড়ার বোনাস নাও।'],
  singleHandBtn: ['Call single hand', 'এক হাত ডাকো'],
  singleHandHint: ['Play the whole hand alone against three defenders.', 'তিন প্রতিপক্ষের বিপক্ষে একাই পুরো হাত খেলো।'],
  dealWait: ['Dealing the cards…', 'তাস বিলি হচ্ছে…'],
  handOver: ['Hand over', 'হাত শেষ'],
  scored: ['Contract made', 'চুক্তি রক্ষা'],
  failed: ['Contract broken', 'চুক্তি ভেঙেছে'],
  redeal: ['Redeal', 'রিবিল'],
  redealBody: ['Cards return to the deck and the same dealer deals again.', 'তাস আবার ডেকে ফিরছে, একই বিলিওয়ালা আবার বিলি করবে।'],
  biddingTeam: ['Bidding team', 'বিড করা দল'],
  defenders: ['Defenders', 'প্রতিপক্ষ'],
  gameDelta: ['Game points', 'ম্যাচ পয়েন্ট'],
  singleHandTag: ['Single hand', 'এক হাত'],
  nextHand: ['Next hand', 'পরের হাত'],
  matchOver: ['Match over', 'ম্যাচ শেষ'],
  teamWins: ['team takes the cup', 'দল জিতেছে'],
  finalScore: ['Final score', 'শেষ স্কোর'],
  rematch: ['Rematch', 'আবার খেলো'],
  backHome: ['Back to the tapri', 'দোকানে ফিরে যাও'],
  lastTrick: ['Last trick', 'শেষ কাট'],
  noTricks: ['No tricks finished yet.', 'এখনও কোনো কাট শেষ হয়নি।'],
  tableLog: ['Table log', 'টেবিলের খাতা'],
  noLog: ['The night is young. Events will appear here.', 'রাত এখনও ছোট। খেলার খবর এখানে আসবে।'],
  say: ['Say something', 'কিছু বলো'],
  emoteNice: ['Nice one', 'বাহ্'],
  emoteChai: ['Chai break?', 'চা খাবে?'],
  emoteOops: ['Oops', 'উফ'],
  emoteCome: ['Your move', 'তোমার পালা'],
  emoteWow: ['What a cut!', 'কী কাট!'],
  backToTable: ['Back to the table', 'টেবিলে ফিরো'],
  goodLuck: ['Good luck, partner', 'শুভকামনা, সঙ্গী'],
} as const;

type StrKey = keyof typeof STR;

type Lang = 'en' | 'bn';
const makeT = (lang: Lang) => (key: StrKey) => STR[key][lang === 'bn' ? 1 : 0];

const SUIT_NAMES: Record<string, [string, string]> = {
  S: ['Spades', 'স্পেড'],
  H: ['Hearts', 'হার্ট'],
  D: ['Diamonds', 'ডায়মন্ড'],
  C: ['Clubs', 'ক্লাব'],
};

const SUIT_ORDER = ['S', 'H', 'D', 'C'] as const;

/* Card colours: 2-colour or four-colour deck */
function suitColorClass(suit: string, fourColor: boolean) {
  if (suit === 'H') return 'red';
  if (suit === 'D') return fourColor ? 'amber' : 'red';
  if (suit === 'C') return fourColor ? 'mint' : 'black';
  return 'black';
}

function suitInk(suit: string, fourColor: boolean) {
  if (suit === 'H') return '#d24b33';
  if (suit === 'D') return fourColor ? '#c96a1c' : '#d24b33';
  if (suit === 'C') return fourColor ? '#2f8f74' : '#24150f';
  return '#24150f';
}

function pcClass(rank: string, suit: string, fourColor: boolean) {
  const c = suitColorClass(suit, fourColor);
  return `pcard ${c}`;
}

function rankLabel(rank: string) {
  return rank === '10' ? '10' : rank;
}

function CardFace({
  card,
  fourColor,
  size,
}: {
  card: { id: string; suit: string; rank: string };
  fourColor: boolean;
  size?: 'mini' | 'micro' | '';
}) {
  const color = suitColorClass(card.suit, fourColor);
  const ink = color === 'red' ? '#d24b33' : color === 'amber' ? '#c96a1c' : color === 'mint' ? '#2f8f74' : '#24150f';
  return (
    <div class={`${pcClass(card.rank, card.suit, fourColor)} ${size ?? ''}`} style={{ color: ink }}>
      <span class="pc-corner">
        <span class="pc-rank">{rankLabel(card.rank)}</span>
        <Suit suit={card.suit} />
      </span>
      <span class="pc-pip">
        <Suit suit={card.suit} />
      </span>
    </div>
  );
}

function CardBack({ size }: { size?: 'mini' | 'micro' | '' }) {
  return (
    <div class={`pcard back ${size ?? ''}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
        <path d="M12 2.6 20 8v8l-8 5.4L4 16V8l8-5.4Z" />
        <path d="M12 7.2 16.4 12 12 16.8 7.6 12 12 7.2Z" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
}

/* ---- open, close, and update styles for appended sections -------- */

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                */
/* ------------------------------------------------------------------ */

function Brand({ sub, t }: { sub?: boolean; t: (k: StrKey) => string }) {
  return (
    <div class="brand">
      <span class="brand-mark">
        <Icon name="moon" />
      </span>
      <span>
        <span class="brand-name">Moonlit 29</span>
        {sub !== false && <span class="brand-sub">{t('tagline')}</span>}
      </span>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      class="toggle"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      style={disabled ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
    >
      {label}
      <span class="toggle-track" aria-hidden="true" />
    </button>
  );
}

function HeroScene() {
  return (
    <svg class="scene" viewBox="0 0 520 300" role="img" aria-label="A lantern-lit tapri table with a steaming glass of chai and a fan of cards">
      <defs>
        <radialGradient id="lampGlow" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stop-color="#ffc46b" stop-opacity="0.85" />
          <stop offset="55%" stop-color="#f6a83b" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#f6a83b" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="tableGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3a251d" />
          <stop offset="100%" stop-color="#1f120e" />
        </linearGradient>
        <linearGradient id="chaiGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e6a25a" />
          <stop offset="100%" stop-color="#a35a22" />
        </linearGradient>
      </defs>

      {/* night sky */}
      <path d="M0 0h520v300H0z" fill="none" />

      {/* stars */}
      <g fill="#f7ead4" opacity="0.7">
        <circle cx="62" cy="34" r="1.6" />
        <circle cx="168" cy="22" r="1.2" />
        <circle cx="300" cy="40" r="1.4" />
        <circle cx="468" cy="26" r="1.6" />
        <circle cx="392" cy="62" r="1.1" />
        <circle cx="108" cy="70" r="1.1" />
      </g>

      {/* crescent moon */}
      <path d="M84 42a24 24 0 1 0 22 36 20 20 0 1 1-22-36Z" fill="#ffc46b" />

      {/* lantern string */}
      <path d="M40 86 Q 260 132 488 78" fill="none" stroke="#cbb5a0" stroke-width="1.6" opacity="0.6" />
      {[120, 232, 352, 452].map((x, i) => {
        const y = [106, 120, 117, 98][i];
        return (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle cx="0" cy="16" r="42" fill="url(#lampGlow)" />
            <path d="M0 0v7" stroke="#cbb5a0" stroke-width="1.6" />
            <path d="M-13 10h26l-4 8h-18z" fill="#f6a83b" />
            <path d="M-10 18h20l-3 22a7 7 0 0 1-14 0z" fill="#f6a83b" />
            <path d="M-6 22h12l-2 15a4 4 0 0 1-8 0z" fill="#ffe0a6" opacity="0.85" />
            <path d="M-8 44h16" stroke="#f6a83b" stroke-width="2.4" stroke-linecap="round" />
          </g>
        );
      })}

      {/* table */}
      <ellipse cx="260" cy="272" rx="236" ry="46" fill="url(#tableGrad)" />
      <ellipse cx="260" cy="266" rx="222" ry="40" fill="#2c1a14" />

      {/* glass of chai */}
      <g transform="translate(160 158)">
        <path d="M0 14h74l-8 78a10 10 0 0 1-10 8H18a10 10 0 0 1-10-8z" fill="#f7ead4" opacity="0.16" />
        <path d="M5 34h64l-6 56a8 8 0 0 1-8 7H19a8 8 0 0 1-8-7z" fill="url(#chaiGrad)" />
        <path d="M0 14h74l-3 20H3z" fill="#f7ead4" opacity="0.22" />
        <path d="M12 22 17 92" stroke="#fff" stroke-opacity="0.35" stroke-width="4" stroke-linecap="round" />
        <g fill="none" stroke="#f7ead4" stroke-width="3" stroke-linecap="round" opacity="0.55">
          <path d="M22 10c-7-10 7-16 0-28">
            <animate attributeName="opacity" values="0.2;0.75;0.2" dur="4.5s" repeatCount="indefinite" />
          </path>
          <path d="M38 8c-7-11 7-18 0-31">
            <animate attributeName="opacity" values="0.75;0.25;0.75" dur="5.2s" repeatCount="indefinite" />
          </path>
          <path d="M54 10c-7-10 7-16 0-28">
            <animate attributeName="opacity" values="0.3;0.8;0.3" dur="4.8s" repeatCount="indefinite" />
          </path>
        </g>
      </g>

      {/* fan of cards */}
      <g transform="translate(330 168)">
        <g transform="rotate(-20 40 60)">
          <rect x="0" y="8" width="70" height="100" rx="9" fill="#fbf1de" stroke="#e6d3b4" />
          <text x="12" y="34" font-family="Fraunces, Georgia, serif" font-size="22" font-weight="700" fill="#24150f">K</text>
          <path d="M35 62c-9-11-18-5-18 1 0 8 18 18 18 18s18-10 18-18c0-6-9-12-18-1Z" fill="#d24b33" />
        </g>
        <g transform="rotate(-6 40 60)">
          <rect x="24" y="2" width="70" height="100" rx="9" fill="#fbf1de" stroke="#e6d3b4" />
          <text x="36" y="28" font-family="Fraunces, Georgia, serif" font-size="22" font-weight="700" fill="#c96a1c">10</text>
          <path d="M59 78 75 58l16 20-16 20Z" fill="#c96a1c" />
        </g>
        <g transform="rotate(9 40 60)">
          <rect x="48" y="8" width="70" height="100" rx="9" fill="#fbf1de" stroke="#e6d3b4" />
          <text x="60" y="34" font-family="Fraunces, Georgia, serif" font-size="22" font-weight="700" fill="#2f8f74">A</text>
          <path d="M83 58a9 9 0 0 0-7 14 9 9 0 1 0 3 15c0 4-1 6-3 9h14c-2-3-3-5-3-9a9 9 0 1 0 3-15 9 9 0 0 0-7-14Z" fill="#2f8f74" />
        </g>
        <g transform="rotate(23 40 60)">
          <rect x="72" y="20" width="70" height="100" rx="9" fill="#3f9c80" stroke="#2c7a65" />
          <path d="M107 48l17 12v20l-17 12-17-12V60z" fill="none" stroke="#0f3b30" stroke-width="2.4" />
          <path d="M107 60l8 6-8 6-8-6z" fill="#0f3b30" />
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Sheets: How to Play & Settings                                     */
/* ------------------------------------------------------------------ */

function Sheet({
  title,
  onClose,
  children,
  closeLabel,
}: {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
  closeLabel: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <aside
        class="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="sheet-head">
          <h2>{title}</h2>
          <button type="button" class="icon-btn" aria-label={closeLabel} onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </aside>
    </div>
  );
}

function HowToSheet({ t, onClose }: { t: (k: StrKey) => string; onClose: () => void }) {
  return (
    <Sheet title={t('howTo')} onClose={onClose} closeLabel={t('close')}>
      <ol class="howto-list">
        {STR.rulesList.map(([head, body], i) => (
          <li key={head}>
            <span class="howto-num">{i + 1}</span>
            <span>
              <b>{head[0]}</b>
              <br />
              {body[0]}
            </span>
          </li>
        ))}
      </ol>
    </Sheet>
  );
}

function SettingsSheet({
  t,
  lang,
  toggleLang,
  soundOn,
  toggleSound,
  vibrateOn,
  toggleVibrate,
  fourColor,
  toggleFourColor,
  onClose,
}: {
  t: (k: StrKey) => string;
  lang: Lang;
  toggleLang: () => void;
  soundOn: boolean;
  toggleSound: () => void;
  vibrateOn: boolean;
  toggleVibrate: () => void;
  fourColor: boolean;
  toggleFourColor: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet title={t('settings')} onClose={onClose} closeLabel={t('close')}>
      <div class="set-group">
        <div class="set-row">
          <span class="set-row-label">
            <strong>{t('language')}</strong>
            <small>{t('languageSub')}</small>
          </span>
          <button type="button" class="btn btn-sm" onClick={toggleLang}>
            <Icon name="globe" />
            {lang === 'en' ? 'English · বাংলা' : 'বাংলা · English'}
          </button>
        </div>
        <div class="set-row">
          <span class="set-row-label">
            <strong>{t('sound')}</strong>
            <small>{t('soundSub')}</small>
          </span>
          <Toggle checked={soundOn} onChange={toggleSound} label={soundOn ? t('on') : t('off')} />
        </div>
        <div class="set-row">
          <span class="set-row-label">
            <strong>{t('vibrate')}</strong>
            <small>{t('vibrateSub')}</small>
          </span>
          <Toggle checked={vibrateOn} onChange={toggleVibrate} label={vibrateOn ? t('on') : t('off')} />
        </div>
        <div class="set-row">
          <span class="set-row-label">
            <strong>{t('fourColor')}</strong>
            <small>{t('fourColorSub')}</small>
          </span>
          <Toggle checked={fourColor} onChange={toggleFourColor} label={fourColor ? t('on') : t('off')} />
        </div>
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Home                                                               */
/* ------------------------------------------------------------------ */

function Home({ c }: { c: any }) {
  const t = makeT(c.lang);
  const [code, setCode] = useState('');
  const [sheet, setSheet] = useState<'how' | 'settings' | null>(null);
  const [friendNote, setFriendNote] = useState('');

  const join = () => {
    const clean = code.trim().toUpperCase();
    if (clean.length >= 4) c.joinLobby(clean);
  };

  return (
    <div class="home">
      <header class="home-top">
        <Brand t={t} />
        <div class="home-top-actions">
          <button type="button" class="btn btn-sm btn-ghost" onClick={() => setSheet('how')}>
            <Icon name="book" />
            {t('howTo')}
          </button>
          <button type="button" class="btn btn-sm btn-ghost" onClick={() => setSheet('settings')}>
            <Icon name="settings" />
            {t('settings')}
          </button>
          <button type="button" class="icon-btn" aria-label={t('language')} title={t('language')} onClick={c.toggleLang}>
            <span style={{ fontWeight: 700, fontSize: '0.8rem' }}>{c.lang === 'en' ? 'বাং' : 'EN'}</span>
          </button>
          <button
            type="button"
            class="icon-btn"
            aria-label={t('sound')}
            aria-pressed={c.soundOn}
            title={t('sound')}
            onClick={c.toggleSound}
            style={c.soundOn ? { background: 'var(--mint)', color: 'var(--mint-ink)', borderColor: 'transparent' } : undefined}
          >
            <Icon name={c.soundOn ? 'volume' : 'mute'} />
          </button>
        </div>
      </header>

      <section class="home-hero">
        <div class="hero-copy">
          <h1>
            {t('heroA')} <em>{t('heroB')}</em>
          </h1>
          <p class="hero-lede">{t('heroLede')}</p>
        </div>
        <div class="hero-table-art">
          <HeroScene />
          <div class="hero-caption">
            <span>{t('sceneCaption')}</span>
            <span class="pill pill-amber">
              <Icon name="lamp" />
              <strong>29</strong>
            </span>
          </div>
        </div>
      </section>

      <div class="home-grid">
        <section class="panel entry" aria-label={t('takeSeat')}>
          <div class="entry-head">
            <h2>{t('takeSeat')}</h2>
            <span>{t('nickname')}</span>
          </div>

          <div class="field">
            <label class="field-label" for="nick">
              {t('nickname')}
            </label>
            <input
              id="nick"
              class="input"
              type="text"
              maxLength={18}
              autocomplete="nickname"
              placeholder={t('nicknamePh')}
              value={c.nickname}
              onInput={(e: any) => c.setNickname(e.currentTarget.value)}
            />
          </div>

          <div class="field">
            <span class="field-label" id="avatar-label">
              {t('avatar')}
            </span>
            <div class="avatar-row" role="group" aria-labelledby="avatar-label">
              {AVATARS.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  class="avatar-opt"
                  aria-label={a.key}
                  title={a.key}
                  aria-pressed={c.avatarKey === a.key}
                  onClick={() => c.setAvatarKey(a.key)}
                >
                  <Icon name={a.icon} />
                </button>
              ))}
            </div>
          </div>

          <div class="mode-grid">
            <button type="button" class="mode-btn primary" onClick={() => c.startBotsMatch()}>
              <span class="mode-icon">
                <Icon name="bot" />
              </span>
              <span>
                <strong>{t('playBots')}</strong>
                <small>{t('playBotsSub')}</small>
              </span>
            </button>
            <button type="button" class="mode-btn" onClick={() => c.createLobby('online')}>
              <span class="mode-icon">
                <Icon name="globe" />
              </span>
              <span>
                <strong>{t('hostOnline')}</strong>
                <small>{t('hostOnlineSub')}</small>
              </span>
            </button>
            <button type="button" class="mode-btn mint" onClick={() => c.createLobby('lan')}>
              <span class="mode-icon">
                <Icon name="wifi" />
              </span>
              <span>
                <strong>{t('hostLan')}</strong>
                <small>{t('hostLanSub')}</small>
              </span>
            </button>
          </div>

          <div class="field">
            <label class="field-label" for="code">
              {t('joinRoom')}
            </label>
            <div class="join-row">
              <input
                id="code"
                class="input input-code"
                type="text"
                maxLength={8}
                autocomplete="off"
                spellcheck={false}
                placeholder={t('joinPh')}
                value={code}
                onInput={(e: any) => setCode(e.currentTarget.value.toUpperCase())}
                onKeyDown={(e: any) => {
                  if (e.key === 'Enter') join();
                }}
              />
              <button type="button" class="btn btn-mint" disabled={code.trim().length < 4} onClick={join}>
                <Icon name="send" />
                {t('join')}
              </button>
            </div>
          </div>
        </section>

        <div class="home-side">
          <section class="panel friends" aria-label={t('friends')}>
            <div class="friends-head">
              <h3>{t('friends')}</h3>
              <span class="num">
                {c.friends.filter((f: any) => f.status !== 'offline').length} {t('friendsCount')}
              </span>
            </div>
            {c.friends.length === 0 ? (
              <p class="empty-note">{t('noFriends')}</p>
            ) : (
              <ul class="friend-list">
                {c.friends.map((f: any) => (
                  <li class="friend" key={f.id}>
                    <span class={`friend-dot ${f.status}`} aria-hidden="true" />
                    <span class="friend-meta">
                      <strong>{f.name}</strong>
                      <small>
                        {f.status === 'online' ? t('online') : f.status === 'in_game' ? t('inGame') : t('offline')} ·{' '}
                        <span class="num">{f.rating}</span>
                      </small>
                    </span>
                    <button
                      type="button"
                      class="btn btn-sm btn-ghost"
                      disabled={f.status === 'offline'}
                      onClick={() => {
                        setFriendNote(f.name);
                        c.createLobby('online');
                      }}
                    >
                      {t('invite')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {friendNote && <p class="empty-note">{c.roomCode ? c.roomCode : friendNote}</p>}
          </section>

          <section class="panel tapri-note">
            <Icon name="cup" />
            <div>
              <h3>{t('houseNote')}</h3>
              <p>{t('houseNoteBody')}</p>
            </div>
          </section>
        </div>
      </div>

      {sheet === 'how' && <HowToSheet t={t} onClose={() => setSheet(null)} />}
      {sheet === 'settings' && (
        <SettingsSheet
          t={t}
          lang={c.lang}
          toggleLang={c.toggleLang}
          soundOn={c.soundOn}
          toggleSound={c.toggleSound}
          vibrateOn={c.vibrateOn}
          toggleVibrate={c.toggleVibrate}
          fourColor={c.fourColor}
          toggleFourColor={c.toggleFourColor}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lobby                                                              */
/* ------------------------------------------------------------------ */

const RULE_TOGGLES: { key: string; label: StrKey }[] = [
  { key: 'lastTrickBonus', label: 'rLastTrick' },
  { key: 'redealZeroPointInitialHand', label: 'rZeroRedeal' },
  { key: 'redealFourJacks', label: 'rFourJacks' },
  { key: 'redealBidderNoTrump', label: 'rNoTrumpRedeal' },
  { key: 'mustRevealWhenVoid', label: 'rRevealVoid' },
  { key: 'mustOvertrump', label: 'rOvertrump' },
  { key: 'allowSeventhCardTrump', label: 'rSeventh' },
  { key: 'allowSingleHand', label: 'rSingle' },
  { key: 'autoDoubleHighBid', label: 'rAutoDouble' },
  { key: 'allowDoubleRedouble', label: 'rDouble' },
  { key: 'voiceAllowed', label: 'rVoice' },
];

function Stepper({
  value,
  min,
  max,
  step,
  onChange,
  disabled,
  label,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <span class="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`${label} −`} disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        −
      </button>
      <output class="num">{value}</output>
      <button type="button" aria-label={`${label} +`} disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        +
      </button>
    </span>
  );
}

function Lobby({ c }: { c: any }) {
  const t = makeT(c.lang);
  const [copied, setCopied] = useState(false);
  const me = c.seats.find((s: any) => s.seat === c.mySeat);
  const isHost = !!me?.isHost;
  const canEdit = isHost && !c.locked;
  const rules = c.rules;

  const copyCode = async () => {
    if (!c.roomCode) return;
    try {
      await navigator.clipboard.writeText(c.roomCode);
    } catch {
      /* clipboard blocked — the code is still visible on screen */
    }
    setCopied(true);
  };
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(id);
  }, [copied]);

  return (
    <div class="lobby">
      <header class="lobby-top">
        <Brand t={t} />
        <div class="lobby-ticket">
          {c.roomCode && (
            <span class="room-code">
              <small>{t('lobbyRoom')}</small>
              <strong>{c.roomCode}</strong>
              <button
                type="button"
                class={`btn btn-sm ${copied ? 'btn-mint' : ''}`}
                style={{ marginLeft: 4, minHeight: 34 }}
                onClick={copyCode}
                aria-label={t('copy')}
              >
                <Icon name={copied ? 'check' : 'copy'} />
                {copied ? t('copied') : t('copy')}
              </button>
            </span>
          )}
          <span class={`pill ${c.mode === 'lan' ? 'pill-mint' : 'pill-amber'}`}>
            <Icon name={c.mode === 'lan' ? 'wifi' : 'globe'} />
            {c.mode === 'lan' ? t('hostLanTag') : t('hostOnlineTag')}
          </span>
          {isHost && (
            <button
              type="button"
              class="btn btn-sm"
              aria-pressed={c.locked}
              onClick={() => c.setLocked(!c.locked)}
              style={c.locked ? { background: 'rgba(210,75,51,.18)', borderColor: 'rgba(210,75,51,.55)', color: '#ffc2b3' } : undefined}
            >
              <Icon name={c.locked ? 'lock' : 'unlock'} />
              {c.locked ? t('unlockRoom') : t('lockRoom')}
            </button>
          )}
          <button type="button" class="btn btn-sm btn-danger" onClick={() => c.leaveToHome()}>
            {t('leave')}
          </button>
        </div>
      </header>

      <div class="lobby-grid">
        <section class="panel lobby-seats" aria-label={t('takeSeat')}>
          <div class="lobby-seats-head">
            <h2>{c.seats.length >= 4 ? t('tableFull') : t('waiting')}</h2>
            <p class="num">
              {c.seats.length} / 4
            </p>
          </div>

          <div class="seat-grid">
            {[0, 1, 2, 3].map((i) => {
              const s = c.seats[i];
              if (!s) {
                const label = c.seatLabel(i);
                return (
                  <button
                    key={`empty-${i}`}
                    type="button"
                    class="lobby-seat empty"
                    disabled={c.locked}
                    onClick={() => c.moveToSeat(i)}
                    aria-label={`${t('emptySeat')} — ${label}`}
                  >
                    <span class="seat-avatar empty-av">
                      <Icon name="plus" />
                    </span>
                    <span class="seat-tag">
                      {label}
                    </span>
                    <span class="seat-meta">{c.locked ? t('locked') : t('emptySeat')}</span>
                  </button>
                );
              }
              const mine = s.seat === c.mySeat;
              return (
                <button
                  key={`seat-${s.seat}`}
                  type="button"
                  class={`lobby-seat ${mine ? 'mine' : ''}`}
                  disabled={mine || c.locked}
                  onClick={() => c.moveToSeat(s.seat)}
                  aria-label={`${c.seatLabel(s.seat)} — ${s.name}${mine ? ` (${t('you')})` : ''}`}
                >
                  <span class="seat-tag">{c.seatLabel(s.seat)}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
                    <span class="seat-avatar">
                      <AvatarIcon k={s.avatarKey} />
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <h3>{s.name}</h3>
                      <span class="seat-meta">
                        {s.isBot ? t('bot') : s.connected === false ? t('offline') : t('online')}
                        {s.handle ? ` · ${s.handle}` : ''}
                      </span>
                    </span>
                  </span>
                  <span class="seat-badges">
                    {mine && <span class="seat-badge amber">{t('you')}</span>}
                    {s.isHost && (
                      <span class="seat-badge mint">
                        <Icon name="crown" />
                        {t('host')}
                      </span>
                    )}
                    {s.isBot && <span class="seat-badge">{t('bot')}</span>}
                  </span>
                </button>
              );
            })}
          </div>

          <p class="dock-hint">{t('moveHint')}</p>

          <div class="lobby-actions">
            {isHost ? (
              <button type="button" class="btn btn-amber btn-lg" disabled={c.seats.length < 4} onClick={() => c.startMatchFromLobby()}>
                <Icon name="cards" />
                {t('startMatch')}
              </button>
            ) : (
              <button type="button" class="btn btn-lg" disabled style={{ flex: 1, minWidth: 180 }}>
                <Icon name="clock" />
                {t('waitingHost')}
              </button>
            )}
          </div>
        </section>

        <section class="panel rules-panel" aria-label={t('rules')}>
          <div class="rules-head">
            <h2>{t('rules')}</h2>
            <span>{isHost ? (c.locked ? t('locked') : t('host')) : t('rulesByHost')}</span>
          </div>

          <div class="rules-list">
            <div class="rule-row">
              <span>{t('rMinBid')}</span>
              <Stepper
                label={t('rMinBid')}
                value={rules.minBid}
                min={15}
                max={28}
                step={1}
                disabled={!canEdit}
                onChange={(v) => c.updateRules({ minBid: v })}
              />
            </div>
            <div class="rule-row">
              <span>{t('rTarget')}</span>
              <Stepper
                label={t('rTarget')}
                value={rules.matchTargetScore}
                min={50}
                max={300}
                step={10}
                disabled={!canEdit}
                onChange={(v) => c.updateRules({ matchTargetScore: v })}
              />
            </div>
            <div class="rule-row">
              <span>{t('rTimer')}</span>
              <Stepper
                label={t('rTimer')}
                value={rules.turnTimerSeconds}
                min={0}
                max={60}
                step={5}
                disabled={!canEdit}
                onChange={(v) => c.updateRules({ turnTimerSeconds: v })}
              />
            </div>
            {RULE_TOGGLES.map(({ key, label }) => (
              <div class="rule-row" key={key}>
                <span>{t(label)}</span>
                <Toggle
                  checked={!!rules[key]}
                  disabled={!canEdit}
                  label={rules[key] ? t('on') : t('off')}
                  onChange={(next) => {
                    if (!canEdit) return;
                    c.updateRules({ [key]: next });
                  }}
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Table                                                              */
/* ------------------------------------------------------------------ */

const same = (a: any, b: any) => a !== null && a !== undefined && b !== null && b !== undefined && (a === b || String(a) === String(b));

function Table({ c }: { c: any }) {
  const t = makeT(c.lang);
  const view = c.view;
  const hand = view?.hand;
  const mySeat = c.mySeat ?? view?.seat;
  const seats = c.seats as any[];

  const FALLBACK_SEAT = { seat: '?', name: '—', handle: '', isBot: false, isHost: false, connected: true, avatarKey: 'moon' };
  const seatOf = (seat: any) => seats.find((s) => same(s.seat, seat)) ?? { ...FALLBACK_SEAT, seat };
  const speechFor = (seat: any) => {
    const speech = c.activeSpeech ?? {};
    for (const k of Object.keys(speech)) {
      if (same(k, seat) && speech[k]) return speech[k] as string;
    }
    return '';
  };

  const partner = c.partnerSeat;
  const left = c.leftSeat;
  const right = c.rightSeat;
  const myRole = (seat: any) =>
    same(seat, mySeat) ? 's' : same(seat, partner) ? 'n' : same(seat, left) ? 'w' : same(seat, right) ? 'e' : 's';

  if (!view || !hand) {
    return (
      <div class="table-screen">
        <div class="table-bar">
          <div class="table-bar-left">
            <Brand t={t} sub={false} />
          </div>
          <button type="button" class="btn btn-sm btn-danger" onClick={() => c.leaveToHome()}>
            {t('leave')}
          </button>
        </div>
        <section class="panel feed" style={{ padding: 28 }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: 8 }}>{t('waiting')}</h2>
          <p class="dock-hint">{t('dealWait')}</p>
        </section>
      </div>
    );
  }

  const phase = hand.phase as string;
  const over = phase === 'HAND_OVER' || phase === 'MATCH_OVER';
  const myTurn = !!c.isMyTurn && !over;
  const scores: [number, number] = view.teamScores ?? [0, 0];
  const myTeam: number = view.team ?? 0;
  const otherTeam = myTeam === 0 ? 1 : 0;
  const teamName = (team: number) => {
    const seat = seats.find((s) => same(c.teamOfSeat(s.seat), team));
    return seat ? seat.name : team === myTeam ? t('us') : t('them');
  };

  /* teamCardPoints indexed by team */
  const cardPts: [number, number] = hand.teamCardPoints ?? [0, 0];
  const doubleLevel = hand.doubleLevel ?? 1;
  const target = hand.effectiveTarget ?? view.rules?.matchTargetScore ?? 0;
  const trick = hand.currentTrick;
  const lastTrick = hand.lastCompletedTrick;
  const plays: { seat: any; card: any }[] = trick?.plays ?? [];

  const trumpPill = () => {
    if (hand.isSeventhCardTrump) {
      return (
        <span class="pill pill-mint">
          <Icon name="cards" />
          <strong>{t('sevenCardTrump')}</strong>
        </span>
      );
    }
    if (hand.trumpRevealed && hand.visibleTrumpSuit) {
      return (
        <span class="pill pill-amber">
          <span style={{ width: 15, height: 15, display: 'inline-flex', color: suitInk(hand.visibleTrumpSuit, c.fourColor) === '#24150f' ? 'var(--amber-hi)' : suitInk(hand.visibleTrumpSuit, true) }}>
            <Suit suit={hand.visibleTrumpSuit} />
          </span>
          <strong>
            {t('trump')} · {SUIT_NAMES[hand.visibleTrumpSuit]?.[c.lang === 'bn' ? 1 : 0] ?? hand.visibleTrumpSuit}
          </strong>
        </span>
      );
    }
    if (hand.visibleTrumpSuit) {
      return (
        <span class="pill">
          <Icon name="eye" />
          {t('hiddenTrump')}
        </span>
      );
    }
    return (
      <span class="pill">
        <Icon name="cards" />
        {t('trump')}: <strong>{t('noTrump')}</strong>
      </span>
    );
  };

  const playerChip = (seat: any, role: 'top' | 'left' | 'right' | 'bottom') => {
    const s = seatOf(seat);
    const active = same(hand.turnSeat, seat) && !over;
    const isMine = same(seat, mySeat);
    const speech = speechFor(seat);
    const count = hand.cardCounts?.[seat] ?? hand.cardCounts?.[String(seat)];
    const isBidder = same(hand.highestBidder, seat);
    const isDealer = same(hand.dealer, seat);
    const isSingle = same(hand.singleHandSeat, seat);
    const pairSeat = same(hand.pairDeclaredBySeat, seat);
    const pairTeam = !pairSeat && hand.pairDeclaredByTeam !== null && hand.pairDeclaredByTeam !== undefined && same(c.teamOfSeat(seat), hand.pairDeclaredByTeam);
    return (
      <div class={`arena-seat ${role}`}>
        <div
          class={`player-chip ${active ? 'active' : ''} ${isMine ? 'mine' : ''} ${s.connected === false ? 'disconnected' : ''}`}
        >
          <span class="p-avatar">
            <AvatarIcon k={s.avatarKey} />
          </span>
          <span class="p-name">{s.name || t('seatNames')}</span>
          <span class="p-sub">
            {isMine && <span class="tag amber">{t('you')}</span>}
            {s.isHost && !isMine && (
              <span class="tag">
                <Icon name="crown" />
              </span>
            )}
            {isDealer && <span class="tag">{t('dealer')}</span>}
            {isBidder && <span class="tag amber">{t('bidder')}</span>}
            {isSingle && <span class="tag chili">{t('singleHand')}</span>}
            {(pairSeat || pairTeam) && <span class="tag mint">{t('pair')}</span>}
          </span>
          {typeof count === 'number' && !over && (
            <span class="card-count">
              <Icon name="cards" />
              <span class="num">
                {count} {t('cardsLeft')}
              </span>
            </span>
          )}
          {active && (
            <span class="card-count" style={{ color: 'var(--amber-hi)' }}>
              <Icon name="clock" />
              {t('turn')}
            </span>
          )}
        </div>
        {speech && <span class="speech">{speech}</span>}
      </div>
    );
  };

  /* ---------- Dock content ---------- */

  const bidAmounts: number[] = c.canBidAmounts ?? [];
  const showSecondary = !over && (c.canRevealTrump || c.canDeclarePair || c.canSingleHand);

  let dockBody: ComponentChildren = null;
  let dockTitle = '';
  let dockNote = '';

  if (phase === 'BIDDING') {
    dockTitle = t('bidTitle');
    if (bidAmounts.length > 0 || c.canPassBid) {
      dockBody = (
        <>
          <p class="dock-hint">{t('bidHint')}</p>
          <div class="bid-grid">
            {bidAmounts.map((n: number) => (
              <button key={n} type="button" class="bid-btn num" onClick={() => c.placeBid(n)}>
                {n}
              </button>
            ))}
          </div>
          {c.canPassBid && (
            <div class="dock-btns">
              <button type="button" class="btn btn-sm" onClick={() => c.passBid()}>
                {t('pass')}
              </button>
            </div>
          )}
        </>
      );
    } else {
      dockBody = <p class="dock-hint">{t('waitingTurnBody')}</p>;
    }
  } else if (phase === 'CHOOSE_TRUMP') {
    dockTitle = t('chooseTrumpTitle');
    if (c.canChooseTrump) {
      dockBody = (
        <>
          <p class="dock-hint">{t('chooseTrumpHint')}</p>
          <div class="suit-grid">
            {SUIT_ORDER.map((suit) => (
              <button
                key={suit}
                type="button"
                class="suit-btn"
                style={{ color: suitInk(suit, c.fourColor) }}
                aria-label={SUIT_NAMES[suit][c.lang === 'bn' ? 1 : 0]}
                title={SUIT_NAMES[suit][c.lang === 'bn' ? 1 : 0]}
                onClick={() => c.chooseTrump(suit)}
              >
                <Suit suit={suit} />
              </button>
            ))}
          </div>
          {c.canSeventhCard && (
            <div class="trump-seventh">
              {hand.myHiddenSeventhCardId && c.sortedHand.find((x: any) => x.id === hand.myHiddenSeventhCardId) && (
                <CardFace card={c.sortedHand.find((x: any) => x.id === hand.myHiddenSeventhCardId)} fourColor={c.fourColor} size="micro" />
              )}
              <span style={{ flex: 1 }}>{t('seventhTrump')}</span>
            </div>
          )}
          {c.canSeventhCard && (
            <div class="dock-btns">
              <button type="button" class="btn btn-sm btn-mint" onClick={() => c.chooseSeventhCardTrump()}>
                <Icon name="cards" />
                {t('sevenCardTrump')}
              </button>
            </div>
          )}
        </>
      );
    } else {
      dockBody = (
        <>
          <p class="dock-hint">{t('chooseTrumpFirst')}</p>
          <div class="dock-btns">
            <button type="button" class="btn btn-sm btn-mint" disabled>
              <Icon name="cards" />
              {t('chooseTrumpTitle')}
            </button>
          </div>
        </>
      );
    }
  } else if (phase === 'DOUBLE_REDOUBLE') {
    const canRedouble = !!c.canRedouble;
    dockTitle = canRedouble ? t('redoubleTitle') : t('doubleTitle');
    dockBody = (
      <>
        <p class="dock-hint">{canRedouble ? t('redoubleHint') : t('doubleHint')}</p>
        <div class="dock-btns">
          {c.canDouble && (
            <button type="button" class="btn btn-sm btn-amber" onClick={() => c.dispatch({ type: 'DOUBLE' })}>
              <Icon name="spark" />
              {t('doubleBtn')}
            </button>
          )}
          {c.canRedouble && (
            <button type="button" class="btn btn-sm btn-amber" onClick={() => c.dispatch({ type: 'REDOUBLE' })}>
              <Icon name="spark" />
              {t('redoubleBtn')}
            </button>
          )}
          {c.canPassDouble && (
            <button type="button" class="btn btn-sm" onClick={() => c.dispatch({ type: 'PASS_DOUBLE' })}>
              {t('pass')}
            </button>
          )}
          {c.canPassRedouble && (
            <button type="button" class="btn btn-sm" onClick={() => c.dispatch({ type: 'PASS_REDOUBLE' })}>
              {t('pass')}
            </button>
          )}
        </div>
      </>
    );
  } else if (phase === 'PLAYING') {
    dockTitle = myTurn ? t('yourTurn') : t('waitingTurn');
    dockBody = (
      <p class="dock-hint">{myTurn ? t('pickCard') : t('waitingTurnBody')}</p>
    );
  } else if (phase === 'WAITING_DEAL') {
    dockTitle = t('dealWait');
    dockBody = <p class="dock-hint">{t('waitingTurnBody')}</p>;
  } else {
    dockTitle = t('handOver');
    dockBody = <p class="dock-hint">{hand.outcome?.type === 'REDEAL' ? t('redealBody') : t('nextHand')}</p>;
  }

  /* ---------- Outcome band ---------- */

  const outcome = hand.outcome;
  const matchOver = phase === 'MATCH_OVER';
  let outcomeBand: ComponentChildren = null;
  if (outcome || matchOver) {
    if (matchOver) {
      const winTeam = view.winnerTeam ?? (scores[0] >= scores[1] ? 0 : 1);
      const myWin = same(winTeam, myTeam);
      outcomeBand = (
        <section class="outcome" aria-live="polite">
          <div>
            <h3>
              {teamName(winTeam)} — {t('teamWins')}
            </h3>
            <p>
              {myWin ? t('goodLuck') : t('nextHand')} · {t('finalScore')}: <span class="num">{scores[0]}</span> –{' '}
              <span class="num">{scores[1]}</span>
            </p>
          </div>
          <div class="outcome-stats">
            <span class="pill pill-amber">
              <Icon name="flag" />
              <strong>{teamName(winTeam)}</strong>
            </span>
            <span class="pill pill-mint">
              <Icon name="star" />
              <strong class="num">{scores[winTeam]}</strong>
            </span>
            <span class="pill">
              {t('target')} <strong class="num">{view.rules?.matchTargetScore ?? target}</strong>
            </span>
          </div>
          <div class="outcome-actions">
            <button type="button" class="btn btn-amber btn-lg" onClick={() => c.rematch()}>
              <Icon name="cards" />
              {t('rematch')}
            </button>
            <button type="button" class="btn btn-lg" onClick={() => c.leaveToHome()}>
              {t('backHome')}
            </button>
          </div>
        </section>
      );
    } else if (outcome?.type === 'REDEAL') {
      outcomeBand = (
        <section class="outcome" aria-live="polite">
          <div>
            <h3>{t('redeal')}</h3>
            <p>
              {t('redealBody')} <span style={{ color: 'var(--cream-faint)' }}>({String(outcome.reason ?? '').replace(/_/g, ' ').toLowerCase()})</span>
            </p>
          </div>
          <div class="outcome-actions">
            <button type="button" class="btn btn-amber btn-lg" onClick={() => c.nextHand()}>
              <Icon name="cards" />
              {t('nextHand')}
            </button>
          </div>
        </section>
      );
    } else if (outcome?.type === 'SCORED') {
      const made = outcome.bidderPoints >= outcome.effectiveTarget;
      const single = hand.singleHandSeat !== null && hand.singleHandSeat !== undefined;
      outcomeBand = (
        <section class="outcome" aria-live="polite">
          <div>
            <h3>{made ? t('scored') : t('failed')}</h3>
            <p>
              {t('biddingTeam')}: <b class="num">{outcome.bidderPoints}</b> {t('points')} vs {t('defenders')}:{' '}
              <b class="num">{outcome.defenderPoints}</b> {t('points')} · {t('target')} <b class="num">{outcome.effectiveTarget}</b>
            </p>
          </div>
          <div class="outcome-stats">
            <span class={`pill ${made ? 'pill-mint' : 'pill-chili'}`}>
              <Icon name={made ? 'check' : 'close'} />
              <strong>{made ? t('scored') : t('failed')}</strong>
            </span>
            <span class="pill">
              {t('biddingTeam')} <strong class="num">{outcome.bidderPoints}</strong>
            </span>
            <span class="pill">
              {t('defenders')} <strong class="num">{outcome.defenderPoints}</strong>
            </span>
            <span class="pill pill-amber">
              {t('target')} <strong class="num">{outcome.effectiveTarget}</strong>
            </span>
            {single && (
              <span class="pill pill-chili">
                <Icon name="crown" />
                <strong>{t('singleHandTag')}</strong>
              </span>
            )}
          </div>
          <div class="outcome-actions">
            <button type="button" class="btn btn-amber btn-lg" onClick={() => c.nextHand()}>
              <Icon name="cards" />
              {t('nextHand')}
            </button>
          </div>
        </section>
      );
    }
  }

  const timerVisible = typeof c.turnSecondsLeft === 'number' && !over && phase !== 'WAITING_DEAL';
  const bidPill = hand.highestBid !== null && hand.highestBid !== undefined ? hand.highestBid : null;
  const log: string[] = Array.isArray(c.eventLog) ? c.eventLog : [];

  return (
    <div class="table-screen">
      <header class="table-bar">
        <div class="table-bar-left">
          <Brand t={t} sub={false} />
        </div>
        <div class="scoreboard" aria-label={t('finalScore')}>
          <div class="score-plaque mine">
            <small>
              {t('us')} · {teamName(myTeam)}
            </small>
            <strong class="num">{scores[myTeam]}</strong>
          </div>
          <div class="score-plaque theirs">
            <small>
              {t('them')} · {teamName(otherTeam)}
            </small>
            <strong class="num">{scores[otherTeam]}</strong>
          </div>
        </div>
        <button type="button" class="btn btn-sm btn-danger" onClick={() => c.leaveToHome()}>
          {t('leave')}
        </button>
      </header>

      <div class="table-meta">
        <span class="pill">
          {t('hand')} <strong class="num">#{hand.handNumber}</strong>
        </span>
        <span class="pill">
          {t('target')} <strong class="num">{target}</strong>
        </span>
        <span class={`pill ${bidPill !== null ? 'pill-amber' : ''}`}>
          {t('bid')} <strong class="num">{bidPill !== null ? bidPill : '—'}</strong>
        </span>
        {trumpPill()}
        <span class="pill">
          {t('points')} <strong class="num">{cardPts[myTeam]}</strong> : <strong class="num">{cardPts[otherTeam]}</strong>
        </span>
        {doubleLevel > 1 && (
          <span class="pill pill-chili">
            <Icon name="spark" />
            <strong class="num">×{doubleLevel}</strong>
          </span>
        )}
        <span class="spacer" />
        {timerVisible && (
          <span class={`timer-pill ${c.turnSecondsLeft <= 5 ? 'hot' : ''} ${myTurn ? 'mine' : ''}`} aria-live="off">
            <Icon name="clock" />
            <span class="num">{c.turnSecondsLeft}s</span>
          </span>
        )}
      </div>

      <div class="arena">
        {playerChip(partner, 'top')}
        {playerChip(left, 'left')}
        {playerChip(right, 'right')}

        <div class="trick-stage">
          <div class="trick-ring">
            {(['n', 'w', 'e', 's'] as const).map((slot) => {
              const play = plays.find((p) => myRole(p.seat) === slot);
              if (!play) return null;
              return (
                <div class={`trick-slot ${slot}`} key={`${play.seat}-${play.card?.id}`}>
                  <CardFace card={play.card} fourColor={c.fourColor} size="mini" />
                </div>
              );
            })}
            <div class="trick-center">
              {plays.length === 0 && (
                <span class="trick-empty-mark" aria-hidden="true">
                  <Icon name="cards" />
                </span>
              )}
              {plays.length > 0 && (
                <>
                  <span class="trick-pts">
                    <Icon name="coin" />
                    <span class="num">
                      {trick?.points ?? 0} {t('points')}
                    </span>
                  </span>
                  {trick?.leader !== null && trick?.leader !== undefined && (
                    <small>
                      {seatOf(trick.leader).name} · {t('trick')} {trick.index ?? ''}
                    </small>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {playerChip(mySeat, 'bottom')}
      </div>

      {outcomeBand}

      <div class="hand-dock">
        <div class="my-zone">
          <div class="my-zone-head">
            <h2>{myTurn ? t('yourTurn') : t('hand')}</h2>
            <p>
              {myTurn ? t('pickCard') : t('waitingTurn')}
              {hand.isSeventhCardTrump ? ` · ${t('sevenCardTrump')}` : ''}
            </p>
          </div>
          <div class="hand-row" key={`hand-${hand.handNumber}`} style={{ display: 'flex' }}>
            {(c.sortedHand as any[]).map((card, i) => {
              const legal = c.legalPlayableIds?.has(card.id) ?? false;
              const playable = myTurn && phase === 'PLAYING' && legal;
              return (
                <button
                  key={card.id}
                  type="button"
                  class={`card-btn ${playable ? 'playable' : ''}`}
                  style={{ '--i': i } as any}
                  disabled={!playable}
                  aria-label={`${rankLabel(card.rank)} ${SUIT_NAMES[card.suit]?.[c.lang === 'bn' ? 1 : 0] ?? card.suit}`}
                  onClick={() => c.playCard(card.id)}
                >
                  <CardFace card={card} fourColor={c.fourColor} />
                </button>
              );
            })}
          </div>
        </div>

        <div class="dock" aria-live="polite">
          <div class="dock-title">
            <strong>{dockTitle}</strong>
            {typeof c.maxBid === 'number' && c.maxBid > 0 && phase === 'BIDDING' && (
              <small>
                {t('highest')} {c.maxBid}
              </small>
            )}
            {phase === 'PLAYING' && myTurn && typeof c.turnSecondsLeft === 'number' && (
              <small class="num">{c.turnSecondsLeft}s</small>
            )}
          </div>
          {dockBody}
          {showSecondary && (
            <div class="dock-btns">
              {c.canRevealTrump && (
                <button type="button" class="btn btn-sm btn-mint" onClick={() => c.revealTrump()} title={t('revealHint')}>
                  <Icon name="eye" />
                  {t('revealTrump')}
                </button>
              )}
              {c.canDeclarePair && (
                <button type="button" class="btn btn-sm btn-amber" onClick={() => c.declarePair()} title={t('declarePairHint')}>
                  <Icon name="star" />
                  {t('declarePair')}
                </button>
              )}
              {c.canSingleHand && (
                <button
                  type="button"
                  class="btn btn-sm btn-danger"
                  onClick={() => c.dispatch({ type: 'DECLARE_SINGLE_HAND' })}
                  title={t('singleHandHint')}
                >
                  <Icon name="crown" />
                  {t('singleHandBtn')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div class="table-lower">
        <section class="feed" aria-label={t('lastTrick')}>
          <div class="feed-head">
            <h3>{t('lastTrick')}</h3>
            {lastTrick && (
              <span class="num">
                {lastTrick.points ?? 0} {t('points')}
              </span>
            )}
          </div>
          {lastTrick && Array.isArray(lastTrick.plays) && lastTrick.plays.length > 0 ? (
            <div class="last-trick">
              <span class="lt-label">
                {t('trick')} {lastTrick.index} · {seatOf(lastTrick.winner).name}
              </span>
              {lastTrick.plays.map((p: any) => (
                <CardFace key={`${p.seat}-${p.card?.id}`} card={p.card} fourColor={c.fourColor} />
              ))}
            </div>
          ) : (
            <p class="dock-hint">{t('noTricks')}</p>
          )}
          <div class="feed-head" style={{ marginTop: 14 }}>
            <h3>{t('say')}</h3>
          </div>
          <div class="emote-row">
            {(['emoteNice', 'emoteWow', 'emoteChai', 'emoteOops', 'emoteCome'] as StrKey[]).map((k) => (
              <button key={k} type="button" class="emote-btn" onClick={() => c.sendEmote(t(k))}>
                {t(k)}
              </button>
            ))}
          </div>
        </section>

        <section class="feed" aria-label={t('tableLog')}>
          <div class="feed-head">
            <h3>{t('tableLog')}</h3>
            <span>{t('hand')} #{hand.handNumber}</span>
          </div>
          {log.length === 0 ? (
            <p class="dock-hint">{t('noLog')}</p>
          ) : (
            <ol class="log-list">
              {log
                .slice(-14)
                .reverse()
                .map((line, i) => <li key={`${log.length - i}-${line}`}>{line}</li>)}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                */
/* ------------------------------------------------------------------ */

function VariantApp() {
  const c: any = useGameController();

  if (c.screen === 'lobby') return <Lobby c={c} />;
  if (c.screen === 'table') return <Table c={c} />;
  return <Home c={c} />;
}

render(<VariantApp />, document.getElementById('app')!);
