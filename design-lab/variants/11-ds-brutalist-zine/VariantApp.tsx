import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useGameController } from '@lab/shared/useGameController';

type Lang = 'en' | 'bn';
type Suit = 'S' | 'H' | 'D' | 'C';
type Rank = 'J' | '9' | 'A' | '10' | 'K' | 'Q' | '8' | '7';
type CardT = { id: string; suit: Suit; rank: Rank };
type Ctl = ReturnType<typeof useGameController>;

/* ------------------------------------------------------------------ */
/* Copy — English & Bengali, set like a bilingual street broadsheet.   */
/* ------------------------------------------------------------------ */
const T: Record<string, [string, string]> = {
  tagline: ['The Street Edition', 'স্ট্রিট সংস্করণ'],
  dateLine: ['Friday Night · Late Edition', 'শুক্রবার রাত · শেষ সংস্করণ'],
  live: ['Playable now', 'এখনই খেলুন'],
  flag: ['4 players · 1 trump · no mercy', '৪ খেলোয়াড় · ১ ট্রাম্প · ছাড় নেই'],
  subScript: ['the late edition.', 'শেষ সংস্করণ।'],
  bengali: ['উনত্রিশ', 'উনত্রিশ'],
  posterCopy: ['A card game from the subcontinent, printed loud. Bid what you can take, pick the trump that saves you, and let the seventh card settle the argument.', 'উপমহাদেশের পুরোনো তাসখেলা, এবার জোরালো ছাপায়। যত তুলতে পারবে তত ডাকো, ট্রাম্প বেছে নাও, আর সপ্তম কার্ডের উপর ছেড়ে দাও শেষ কথা।'],
  foot1Title: ['29 points or bust.', '২৯ পয়েন্ট, নইলে ফাঁকা হাত।'],
  foot1Body: ['The bidding team must reach its target. Miss it and the defenders bank every point they took.', 'ডাকের দলকে লক্ষ্যে পৌঁছাতেই হবে। না পারলে প্রতিপক্ষ তুলে নেয় সব পয়েন্ট।'],
  foot2Title: ['Six players? No. Four.', 'ছয়জন? না, চারজন।'],
  foot2Body: ['Two teams of two, twelve cards each, one card face down. The 7 of trumps flips the whole night.', 'দুই দলে দুইজন, প্রত্যেকের হাতে বারোটি কার্ড, একটি মুখ নিচে। ট্রাম্পের ৭ পুরো রাত পাল্টে দেয়।'],
  takeSeat: ['Take a seat', 'চেয়ার নিন'],
  nick: ['Your name on the placard', 'প্ল্যাকার্ডে আপনার নাম'],
  nickPh: ['e.g. Rumi', 'যেমন: রুমি'],
  avatar: ['Pick a rubber stamp', 'রাবার স্ট্যাম্প বাছুন'],
  playBots: ['Play bots', 'বটদের সাথে খেলুন'],
  hostOnline: ['Host online', 'অনলাইনে হোস্ট'],
  hostLan: ['Host local Wi-Fi', 'লোকাল ওয়াই-ফাই'],
  connecting: ['Setting the table…', 'টেবিল সাজানো হচ্ছে…'],
  orJoin: ['or crash a table', 'অথবা কারও টেবিলে ঢুকে পড়ুন'],
  joinPh: ['Room code', 'রুম কোড'],
  joinBtn: ['Join', 'যোগ দিন'],
  joinErr: ['Enter the room code your host shared.', 'হোস্ট যে রুম কোড দিয়েছেন সেটি লিখুন।'],
  joining: ['Knocking…', 'দরজা নাড়ছি…'],
  regulars: ['The regulars', 'নিয়মিত খেলোয়াড়েরা'],
  noFriends: ["Nobody's around yet. Host a table and they'll see you here.", 'এখন কেউ নেই। টেবিল খুলুন, তারপর এখানেই দেখা যাবে।'],
  online: ['Online', 'অনলাইন'],
  in_game: ['In a game', 'খেলায় ব্যস্ত'],
  offline: ['Offline', 'অফলাইন'],
  howTitle: ['How to', 'কীভাবে'],
  howEm: ['play — without weeping.', 'খেলবেন — কাঁদতে হবে না।'],
  step1Title: ['Bid the points you will take', 'যত পয়েন্ট তুলবেন তত ডাকুন'],
  step1Body: ['Bids start at 15 and climb to 29. The highest bidder names trumps and needs that many card points from the 29 in play.', 'ডাক শুরু ১৫ থেকে, শেষ ২৯-এ। সর্বোচ্চ ডাকদাতা ট্রাম্প ঠিক করে এবং খেলায় থাকা ২৯ পয়েন্ট থেকে তত পয়েন্ট তুলতে হবে।'],
  step2Title: ['Nominate a trump, hide the 7', 'ট্রাম্প বাছুন, ৭ লুকিয়ে রাখুন'],
  step2Body: ['The bidder picks a suit. The facedown card is revealed; if it is the 7 of trumps, it switches to the bidder’s hand as the seventh trump.', 'ডাকদাতা একটি রঙ বাছেন। নিচের কার্ডটি খোলা হয়; সেটি ট্রাম্পের ৭ হলে সেটি ডাকদাতার হাতে সপ্তম ট্রাম্প হয়ে যায়।'],
  step3Title: ['Follow suit, win tricks', 'রঙ মেনে চাল দিন, ট্রিক জিতুন'],
  step3Body: ['Play the suit that was led if you can. Highest trump takes it, otherwise the highest card of the led suit. Take points, protect your partner.', 'যে রঙ চালানো হয়েছে সেটি থাকলে সেটিই খেলুন। ট্রাম্প থাকলে সর্বোচ্চ ট্রাম্প জেতে, নাহলে চালানো রঙের সর্বোচ্চ কার্ড। পয়েন্ট নিন, সঙ্গীকে বাঁচান।'],
  step4Title: ['Bank the target, take the night', 'লক্ষ্য পূরণ করুন, রাত জিতুন'],
  step4Body: ['Make the contract and your team scores the target. Fail and the defenders take the table. First team to the match target owns the town.', 'চুক্তি রক্ষা করলে আপনার দল লক্ষ্য পায়। ব্যর্থ হলে প্রতিপক্ষ টেবিল নেয়। ম্যাচের লক্ষ্যে আগে পৌঁছানো দলই শহরের মালিক।'],
  settingsSound: ['Sound', 'শব্দ'],
  settingsVibrate: ['Vibrate', 'ভাইব্রেট'],
  settingsFour: ['4-color deck', '৪ রঙের ডেক'],
  settingsLang: ['বাংলা', 'English'],
  settingsLangAria: ['Switch language to Bengali', 'Switch language to English'],
  colophon: ['Set in Anton, Instrument Serif, Archivo & Space Mono. Printed on warm paper, somewhere near Dhaka.', 'অ্যান্টন, ইন্সট্রুমেন্ট সেরিফ, আর্চিভো ও স্পেস মোনো হরফে ছাপা। উষ্ণ কাগজে, ঢাকার কাছাকাছি কোথাও।'],
  lobbyTitleA: ['Pull up', 'চেয়ার'],
  lobbyTitleB: ['a chair.', 'টেনে নিন।'],
  roomCode: ['Room code', 'রুম কোড'],
  copy: ['Copy', 'কপি'],
  copied: ['Copied', 'কপি হয়েছে'],
  soloRoom: ['Practice table · bots on demand', 'প্র্যাকটিস টেবিল · বট তৈরি'],
  seatsTitle: ['Four seats, one argument.', 'চারটি চেয়ার, এক তর্ক।'],
  seatsLocked: ['Seats locked', 'চেয়ার লক'],
  openSeat: ['Open seat', 'খালি চেয়ার'],
  tapSeat: ['Tap to sit here', 'এখানে বসতে চাপুন'],
  takeSeatHint: ['Take seat', 'এই চেয়ার নিন'],
  yourSeat: ['Your seat', 'আপনার চেয়ার'],
  swapHint: ['Tap any chair to move there.', 'যেকোনো চেয়ারে চাপ দিয়ে সেখানে যান।'],
  lockedHint: ['Seats are locked by the host.', 'হোস্ট চেয়ার লক করেছেন।'],
  hostTag: ['Host', 'হোস্ট'],
  botTag: ['Bot', 'বট'],
  awayTag: ['Away', 'নেই'],
  lockSeats: ['Lock seats', 'চেয়ার লক'],
  unlockSeats: ['Unlock seats', 'লক খুলুন'],
  rulesTitle: ['The small print.', 'সূক্ষ্ম নিয়ম।'],
  rulesNote: ['House rules for this table. The host can adjust them before the deal.', 'এই টেবিলের ঘরের নিয়ম। হোস্ট চালু করার আগে বদলাতে পারেন।'],
  grpFlow: ['The evening', 'সন্ধ্যার নিয়ম'],
  grpDeals: ['Redeals & doubles', 'পুনর্বণ্টন ও ডাবল'],
  grpPlay: ['Tricks & table', 'ট্রিক ও টেবিল'],
  direction: ['Direction of play', 'খেলার দিক'],
  minBid: ['Minimum bid', 'সর্বনিম্ন ডাক'],
  lastTrickBonus: ['Last trick bonus', 'শেষ ট্রিকের বোনাস'],
  allPassAction: ['If all pass', 'সবাই পাস করলে'],
  turnTimer: ['Turn timer (sec)', 'পালার সময় (সে.)'],
  matchTarget: ['Match target', 'ম্যাচের লক্ষ্য'],
  pairTiming: ['Pair timing', 'পেয়ার ঘোষণার সময়'],
  reedZero: ['Redeal on zero-point hand', 'শূন্য পয়েন্টের হাতে পুনর্বণ্টন'],
  reedJacks: ['Redeal on four jacks', 'চার জ্যাক হলে পুনর্বণ্টন'],
  reedNoTrump: ['Redeal if bidder has no trump', 'ডাকদাতার ট্রাম্প না থাকলে পুনর্বণ্টন'],
  allowDouble: ['Allow double / redouble', 'ডাবল / রিডাবল'],
  autoDouble: ['Auto-double at 20+', '২০+ ডাকে স্বয়ংক্রিয় ডাবল'],
  singleHand: ['Allow single hand', 'একক হাতের খেলা'],
  seventhTrump: ['7th card can be trump', 'সপ্তম কার্ড ট্রাম্প হতে পারে'],
  revealVoid: ['Reveal trump when void', 'ট্রাম্প না থাকলে দেখাতে হবে'],
  overtrump: ['Must overtrump', 'অবশ্যই ওভারট্রাম্প'],
  voice: ['Voice table', 'ভয়েস টেবিল'],
  startMatch: ['Start the match', 'ম্যাচ শুরু করুন'],
  waitingHost: ['Waiting for the host to deal…', 'হোস্টের তাস দেওয়ার অপেক্ষায়…'],
  leaveTable: ['Leave table', 'টেবিল ছাড়ুন'],
  backHome: ['Back to the front page', 'প্রথম পাতায় ফিরুন'],
  seat: ['Seat', 'চেয়ার'],
  team: ['Team', 'দল'],
  you: ['You', 'আপনি'],
  partner: ['Partner', 'সঙ্গী'],
  left: ['Left', 'বাম'],
  right: ['Right', 'ডান'],
  cardsLeft: ['cards', 'কার্ড'],
  pts: ['pts', 'পয়েন্ট'],
  cardPts: ['Card pts', 'কার্ড পয়েন্ট'],
  target: ['Target', 'লক্ষ্য'],
  bid: ['Bid', 'ডাক'],
  mult: ['×', '×'],
  trump: ['Trump', 'ট্রাম্প'],
  hiddenTrump: ['Hidden', 'গোপন'],
  seventhTag: ['7th trump!', '৭ম ট্রাম্প!'],
  singleTag: ['Single hand', 'একক হাত'],
  doubleTag: ['Doubled', 'ডাবল'],
  redoubleTag: ['Redoubled', 'রিডাবল'],
  pairTag: ['Pair called', 'পেয়ার'],
  dealer: ['Dealer', 'বিতরণকারী'],
  thinking: ['on the clock', 'পালা চলছে'],
  theTrick: ['The trick', 'এই ট্রিক'],
  trickEmptyTitle: ['The table is holding its breath.', 'টেবিল নিঃশ্বাস আটকে আছে।'],
  trickEmptySub: ['The leader lays the first card.', 'প্রথম কার্ডটি নামবে এখনই।'],
  waitingDeal: ['Shuffling the deck…', 'তাস মেলানো হচ্ছে…'],
  trickNo: ['Trick', 'ট্রিক'],
  led: ['Led', 'চালানো'],
  lastTrick: ['Last trick', 'শেষ ট্রিক'],
  noLastTrick: ['No trick finished yet.', 'এখনও কোনো ট্রিক শেষ হয়নি।'],
  logTitle: ['The wire', 'খবরের টেলিগ্রাম'],
  logFoot: ['Live from the table', 'টেবিল থেকে সরাসরি'],
  cheer: ['Send a cheer', 'শাবাশ পাঠান'],
  logEmpty: ['Quiet so far. The cards will talk soon.', 'এখনও চুপ। কার্ডই বলবে বাকিটা।'],
  logMobile: ['Log', 'লগ'],
  dockBid: ['Your bid?', 'আপনার ডাক?'],
  dockBidSub: ['Pick a number or pass.', 'সংখ্যা বাছুন বা পাস করুন।'],
  pass: ['Pass', 'পাস'],
  dockTrump: ['Name your trump.', 'ট্রাম্প বলুন।'],
  dockTrumpSub: ['Four suits. One lifeline.', 'চারটি রঙ। একটি ভরসা।'],
  dockSeventh: ['Keep the seventh card?', 'সপ্তম কার্ডটি রাখবেন?'],
  dockSeventhSub: ['It is the 7 of trumps — add it to your hand.', 'এটি ট্রাম্পের ৭ — হাতে নিয়ে নিন।'],
  takeSeventh: ['Take the 7th trump', '৭ম ট্রাম্প নিন'],
  dockDouble: ['Double or let it ride?', 'ডাবল করবেন নাকি ছাড়বেন?'],
  dockDoubleSub: ['Raise the stakes before the first lead.', 'প্রথম কার্ডের আগেই বাজি বাড়ান।'],
  double: ['Double', 'ডাবল'],
  redouble: ['Redouble', 'রিডাবল'],
  noThanks: ['Let it ride', 'থাক'], 
  dockPair: ['Call your pair?', 'পেয়ার ঘোষণা করবেন?'],
  declarePair: ['Declare pair', 'পেয়ার ঘোষণা'],
  dockReveal: ['Reveal your trump?', 'ট্রাম্প দেখাবেন?'],
  revealTrump: ['Reveal trump', 'ট্রাম্প দেখান'],
  dockSingle: ['Declare a single hand?', 'একক হাত ঘোষণা করবেন?'],
  declareSingle: ['Play single hand', 'একক হাত খেলুন'],
  dockPlay: ['Your lead.', 'আপনার চাল।'],
  dockPlaySub: ['Pick a glowing card. Follow suit if you can.', 'জ্বলজ্বলে কার্ড বাছুন। রঙ থাকলে সেই রঙই দিন।'],
  dockWait: ['Waiting on', 'অপেক্ষায়'],
  dockWaitSub: ['The table turns to them.', 'সবার চোখ এখন তাদের দিকে।'],
  dockHandOver: ['Hand closed.', 'হাত শেষ।'],
  dockHandOverSub: ['Read the tally, then deal again.', 'হিসাব দেখে নিয়ে আবার তাস নিন।'],
  dockMatchOver: ['The night is decided.', 'রাতের ফয়সালা হয়ে গেছে।'],
  dockMatchOverSub: ['Count the winnings and raise a glass.', 'জেতা গুনে নিন, এক কাপ চা তুলুন।'],
  hiddenHand: ['No cards in hand', 'হাতে কার্ড নেই'],
  emotes: ['Quick words', 'ছোট কথা'],
  e_good: ['Good one!', 'বাহ!'],
  e_oops: ['Oops.', 'ওহো।'],
  e_hurry: ['Come on!', 'চলুন না!'],
  e_29: ['Twenty-nine!', 'উনত্রিশ!'],
  handOver: ['Hand', 'হাত'],
  handOverEnd: ['is in the books.', 'শেষ হলো।'],
  redealTitle: ['Deal again.', 'আবার বিতরণ।'],
  redealLede: ['The cards were rude to everyone. Nobody scores; shuffle and start over.', 'কার্ডগুলো কারও সাথে ভালো ব্যবহার করেনি। কেউ পায়নি; আবার মেলান।'],
  redealReason: ['Reason', 'কারণ'],
  scored: ['Scored', 'স্কোর হয়েছে'],
  made: ['Contract made', 'চুক্তি রক্ষা'],
  busted: ['Contract broken', 'চুক্তি ভাঙা'],
  biddingTeam: ['Bidding team', 'ডাকের দল'],
  bidderPoints: ['Bidder points', 'ডাকদাতার পয়েন্ট'],
  defenderPoints: ['Defender points', 'প্রতিপক্ষের পয়েন্ট'],
  targetLine: ['Target', 'লক্ষ্য'],
  gamePoints: ['Hand points', 'হাতের পয়েন্ট'],
  singleLine: ['Single hand', 'একক হাত'],
  yes: ['Yes', 'হ্যাঁ'],
  no: ['No', 'না'],
  nextHand: ['Next hand', 'পরের হাত'],
  matchOver: ['Match over', 'ম্যাচ শেষ'],
  champs: ['take the night.', 'রাত জিতে নিল।'],
  matchLede: ['The scores are in. One team leaves with bragging rights; the other leaves with a story.', 'হিসাব শেষ। এক দল নিয়ে যায় গর্ব, অন্য দল গল্প।'],
  finalScore: ['Final score', 'চূড়ান্ত স্কোর'],
  rematch: ['Rematch', 'আবার খেলুন'],
  win: ['Winners', 'বিজয়ী'],
  lost: ['Runners-up', 'রানার-আপ'],
  close: ['Close', 'বন্ধ'],
  firstBid: ['First bid', 'প্রথম ডাক'],
  yourTurn: ['Your turn', 'আপনার পালা'],
  roomLabel: ['Room', 'রুম'],
  offlineMockNote: ['Demo table', 'ডেমো টেবিল'],
  unknown: ['Unknown', 'অজানা'],
};

function tr(lang: Lang, key: string): string {
  return T[key]?.[lang === 'bn' ? 1 : 0] ?? key;
}

/** Some table decisions live behind the controller's generic dispatch hatch. */
function dispatchFirst(ctl: Ctl, types: string[]) {
  let lastError: unknown;
  for (const type of types) {
    try {
      const result = ctl.dispatch({ type } as never) as unknown;
      if (result === false) continue;
      return;
    } catch (err) { lastError = err; }
  }
  if (lastError) throw lastError;
}
const ACT = {
  singleHand: ['DECLARE_SINGLE_HAND', 'SINGLE_HAND'],
  double: ['DOUBLE'],
  redouble: ['REDOUBLE'],
  passDouble: ['PASS_DOUBLE', 'DECLINE_DOUBLE'],
  passRedouble: ['PASS_REDOUBLE', 'DECLINE_REDOUBLE'],
};

const AVATARS = ['tiger', 'peacock', 'lotus', 'kite', 'tabla', 'auto', 'elephant', 'chai'] as const;
const AVATAR_NAMES: Record<string, [string, string]> = {
  tiger: ['Tiger', 'বাঘ'], peacock: ['Peacock', 'ময়ূর'], lotus: ['Lotus', 'পদ্ম'], kite: ['Kite', 'ঘুড়ি'],
  tabla: ['Tabla', 'তবলা'], auto: ['Auto', 'অটো'], elephant: ['Elephant', 'হাতি'], chai: ['Chai', 'চা'],
};

const SUIT_NAME: Record<Suit, [string, string]> = { S: ['Spades', 'ইস্পাত'], H: ['Hearts', 'হরতন'], D: ['Diamonds', 'রুইতন'], C: ['Clubs', 'চিঁড়ি'] };

/* ------------------------------------------------------------------ */
/* Drawn marks: suits, interface icons, rubber-stamp avatars.          */
/* ------------------------------------------------------------------ */
function SuitMark({ suit, size = 18, className }: { suit: Suit; size?: number; className?: string }) {
  const common = { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true', class: className, fill: 'currentColor' };
  if (suit === 'H') return <svg {...common}><path d="M12 21.2S2.6 15.6 2.6 8.9A5.2 5.2 0 0 1 12 5.5a5.2 5.2 0 0 1 9.4 3.4c0 6.7-9.4 12.3-9.4 12.3Z" /></svg>;
  if (suit === 'D') return <svg {...common}><path d="M12 1.8 20.3 12 12 22.2 3.7 12Z" /></svg>;
  if (suit === 'S') return <svg {...common}><path d="M12 1.8C9 5.9 2.8 9.4 2.8 14.1a4.7 4.7 0 0 0 7.8 3.4c-.4 2-1.2 3.6-2.4 4.7h7.6c-1.2-1.1-2-2.7-2.4-4.7a4.7 4.7 0 0 0 7.8-3.4c0-4.7-6.2-8.2-9.2-12.3Z" /></svg>;
  return <svg {...common}><circle cx="12" cy="6.6" r="3.6" /><circle cx="6.2" cy="13.2" r="3.6" /><circle cx="17.8" cy="13.2" r="3.6" /><path d="M10.3 12.8h3.4l1.6 9.4H8.7Z" /></svg>;
}

type IconName = 'volume' | 'mute' | 'copy' | 'check' | 'lock' | 'unlock' | 'wifi' | 'globe' | 'bot' | 'users' | 'play' | 'arrow' | 'x' | 'clock' | 'cards' | 'send' | 'trophy' | 'eye' | 'plus' | 'crown' | 'list' | 'spark';
function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const p = { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round' as const, 'stroke-linejoin': 'round' as const, 'aria-hidden': 'true', class: 'icon' };
  switch (name) {
    case 'volume': return <svg {...p}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /></svg>;
    case 'mute': return <svg {...p}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" /><path d="m16 9.5 5 5m0-5-5 5" /></svg>;
    case 'copy': return <svg {...p}><rect x="8" y="8" width="11" height="12" rx="1.5" /><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v10A1.5 1.5 0 0 0 5.5 17H8" /></svg>;
    case 'check': return <svg {...p}><path d="m4.5 12.5 5 5 10-11" /></svg>;
    case 'lock': return <svg {...p}><rect x="5" y="10.5" width="14" height="9.5" rx="1.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>;
    case 'unlock': return <svg {...p}><rect x="5" y="10.5" width="14" height="9.5" rx="1.5" /><path d="M8 10.5V8a4 4 0 0 1 7.5-1.8" /></svg>;
    case 'wifi': return <svg {...p}><path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.4a9.4 9.4 0 0 1 12.4 0M9 15.8a4.6 4.6 0 0 1 6 0" /><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" /></svg>;
    case 'globe': return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg>;
    case 'bot': return <svg {...p}><rect x="4" y="8" width="16" height="11" rx="2" /><path d="M12 4v4M9 13h.01M15 13h.01M9 16.5h6M2 12v3M22 12v3" /></svg>;
    case 'users': return <svg {...p}><circle cx="9" cy="8" r="3.2" /><path d="M2.8 19.5c.4-3.4 2.8-5.5 6.2-5.5s5.8 2.1 6.2 5.5M16 5.2a3.2 3.2 0 0 1 0 6M18 14.5c2 .6 3.2 2.4 3.4 5" /></svg>;
    case 'play': return <svg {...p}><path d="M7 4.5 19 12 7 19.5Z" fill="currentColor" /></svg>;
    case 'arrow': return <svg {...p}><path d="M4 12h15m-6-6 6 6-6 6" /></svg>;
    case 'x': return <svg {...p}><path d="m5.5 5.5 13 13m0-13-13 13" /></svg>;
    case 'clock': return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5.3l3.5 2.2" /></svg>;
    case 'cards': return <svg {...p}><rect x="7.5" y="4" width="11" height="15" rx="1.5" /><path d="M4.5 7v11.5A1.5 1.5 0 0 0 6 20h9" /></svg>;
    case 'send': return <svg {...p}><path d="M3 11.5 21 3l-6 18-3.5-7.5Z" /><path d="m11.5 13.5 4-4" /></svg>;
    case 'trophy': return <svg {...p}><path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8M9 18h6" /></svg>;
    case 'eye': return <svg {...p}><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="2.8" /></svg>;
    case 'plus': return <svg {...p}><path d="M12 5v14M5 12h14" /></svg>;
    case 'crown': return <svg {...p}><path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5Z" /></svg>;
    case 'list': return <svg {...p}><path d="M8 6.5h12M8 12h12M8 17.5h12M4 6.5h.01M4 12h.01M4 17.5h.01" /></svg>;
    default: return <svg {...p}><path d="m12 3 2.6 6 6.4.5-4.9 4.2 1.5 6.3L12 16.6 6.4 20l1.5-6.3L3 9.5 9.4 9Z" /></svg>;
  }
}

function Avatar({ name }: { name?: string }) {
  const k = name && (AVATARS as readonly string[]).includes(name) ? name : 'tiger';
  switch (k) {
    case 'peacock': return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 27C11 26 5 18 7 9c8 0 15 5 17 14C26 14 33 9 41 9c2 9-4 17-17 18Z" fill="#14654a" stroke="#17130f" stroke-width="2" /><circle cx="13" cy="15" r="2.6" fill="#f0b429" /><circle cx="35" cy="15" r="2.6" fill="#f0b429" /><circle cx="24" cy="20" r="2.4" fill="#1f3fb0" /><ellipse cx="24" cy="34" rx="6.5" ry="10" fill="#1f3fb0" stroke="#17130f" stroke-width="2" /><path d="M24 27v14" stroke="#f1e7d3" stroke-width="2" /></svg>;
    case 'lotus': return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 38C10 34 6 22 8 12c10 4 15 12 16 26Z" fill="#c8261c" stroke="#17130f" stroke-width="2" /><path d="M24 38C38 34 42 22 40 12c-10 4-15 12-16 26Z" fill="#c8261c" stroke="#17130f" stroke-width="2" /><path d="M24 9c6 7 6 21 0 29-6-8-6-22 0-29Z" fill="#f0b429" stroke="#17130f" stroke-width="2" /><path d="M9 39c8 2 22 2 30 0" stroke="#14654a" stroke-width="4" stroke-linecap="round" /></svg>;
    case 'kite': return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 39 18 24 36 9 18Z" fill="#f0b429" stroke="#17130f" stroke-width="2" /><path d="M24 4v32M9 18h30" stroke="#17130f" stroke-width="1.8" /><path d="M24 36c-4 4 3 6 -1 9" fill="none" stroke="#c8261c" stroke-width="2.5" stroke-linecap="round" /><path d="m20 41 4-2 4 2" fill="none" stroke="#c8261c" stroke-width="2" /></svg>;
    case 'tabla': return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 22h15v12a7 7 0 0 1-14 0Z" fill="#c8261c" stroke="#17130f" stroke-width="2" /><ellipse cx="12.5" cy="22" rx="7.5" ry="3.5" fill="#f1e7d3" stroke="#17130f" stroke-width="2" /><path d="M27 16h15l-1 20a7 7 0 0 1-13 0Z" fill="#1f3fb0" stroke="#17130f" stroke-width="2" /><ellipse cx="34.5" cy="16" rx="7.5" ry="3.5" fill="#f1e7d3" stroke="#17130f" stroke-width="2" /><circle cx="12.5" cy="22" r="2.2" fill="#17130f" /><circle cx="34.5" cy="16" r="2.2" fill="#17130f" /></svg>;
    case 'auto': return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 34V18c0-3 7-7 13-7h10l7 10h3v13Z" fill="#f0b429" stroke="#17130f" stroke-width="2" /><path d="M8 25h33" stroke="#17130f" stroke-width="2" /><path d="M18 12v13M12 23v11" stroke="#17130f" stroke-width="2" /><circle cx="16" cy="35" r="4.5" fill="#17130f" /><circle cx="35" cy="35" r="4.5" fill="#17130f" /><circle cx="16" cy="35" r="1.7" fill="#f1e7d3" /><circle cx="35" cy="35" r="1.7" fill="#f1e7d3" /></svg>;
    case 'elephant': return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 25c0-9 5-15 14-15s14 6 14 15v6h-5v-4c0-3-2-5-4-5-2 5-1 11 2 16-4 2-9 0-10-6l-3 0v3h-5Z" fill="#8fa3bf" stroke="#17130f" stroke-width="2" /><circle cx="19" cy="21" r="1.8" fill="#17130f" /><path d="M37 27c4 1 4 5 2 8" fill="none" stroke="#17130f" stroke-width="2.4" stroke-linecap="round" /></svg>;
    default: return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 22h30v8a10 10 0 0 1-10 10H18A10 10 0 0 1 8 30Z" fill="#fbf5e8" stroke="#17130f" stroke-width="2" /><path d="M41 25h3v7h-3" fill="none" stroke="#17130f" stroke-width="2.5" /><path d="M14 29c6 5 13 5 19 0" fill="none" stroke="#c8261c" stroke-width="3" stroke-linecap="round" /><path d="M19 16c-2-3 2-4 0-7M27 16c-2-3 2-4 0-7" fill="none" stroke="#17130f" stroke-width="2" stroke-linecap="round" /></svg>;
  }
}

function avatarLabel(key: string | undefined, lang: Lang): string {
  const pair = key ? AVATAR_NAMES[key] : undefined;
  return pair ? pair[lang === 'bn' ? 1 : 0] : tr(lang, 'unknown');
}

/* ------------------------------------------------------------------ */
/* Playing card — cut-paper corners, big drawn pip, four-color option. */
/* ------------------------------------------------------------------ */
function PlayingCard({ card, fourColor, playable, dim, onClick, style, back, label }: {
  card?: CardT; fourColor?: boolean; playable?: boolean; dim?: boolean; onClick?: () => void; style?: Record<string, string | number>; back?: boolean; label?: string;
}) {
  const cls = ['pcard', card ? `s-${card.suit}` : '', fourColor ? 'four' : '', back ? 'back' : '', playable ? 'playable' : '', dim ? 'dim' : ''].filter(Boolean).join(' ');
  if (back || !card) {
    return <div class={cls} role={onClick ? 'button' : undefined} aria-label={label ?? 'Face-down card'}><span class="back-mark"><b>29</b><span>twenty-nine</span></span></div>;
  }
  const isFace = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  const isTen = card.rank === '10';
  const faceWord = card.rank === 'J' ? 'Jack' : card.rank === 'Q' ? 'Queen' : card.rank === 'K' ? 'King' : card.rank === 'A' ? 'Ace' : '';
  const corner = (
    <>
      <span class={`pc-rank ${isTen ? 'ten' : ''}`}>{card.rank}</span>
      <SuitMark suit={card.suit} className="pc-suit" />
    </>
  );
  return (
    <button
      type="button" class={cls} style={style} onClick={onClick} disabled={!onClick}
      aria-label={`${card.rank} of ${SUIT_NAME[card.suit][0]}${playable ? ' — legal play' : ''}`}
      data-card-id={card.id}
    >
      <span class="pc-corner pc-tl">{corner}</span>
      <span class="pc-center">
        <SuitMark suit={card.suit} className="pc-pip" />
        {isFace && <span class="pc-face">{card.rank}</span>}
      </span>
      {faceWord && <span class="pc-name">{faceWord}</span>}
      <span class="pc-corner pc-br" aria-hidden="true">{corner}</span>
    </button>
  );
}

function MiniCard({ card, fourColor }: { card: CardT; fourColor: boolean }) {
  return <span class={`mini-card s-${card.suit} ${fourColor ? 'four' : ''}`}>{card.rank}</span>;
}

/* ------------------------------------------------------------------ */
/* Shared little views                                                 */
/* ------------------------------------------------------------------ */
function Masthead({ lang, screen }: { lang: Lang; screen: string }) {
  return (
    <header class="masthead">
      <div class="brand">TWENTY—NINE <em>29!</em></div>
      <div class="mast-meta">
        <span class="hide-sm">{tr(lang, 'dateLine')}</span>
        <span class="dot" aria-hidden="true" />
        <span>{tr(lang, screen === 'table' ? 'live' : 'tagline')}</span>
      </div>
    </header>
  );
}

function LogList({ ctl, lang, limit }: { ctl: Ctl; lang: Lang; limit?: number }) {
  const entries = limit ? ctl.eventLog.slice(-limit) : ctl.eventLog;
  if (!entries.length) return <p class="log-empty">{tr(lang, 'logEmpty')}</p>;
  return <ul class="log-list">{entries.map((line, i) => <li key={`${entries.length - i}-${line}`}>{line}</li>)}</ul>;
}

function PlayerBadge({ ctl, lang, seat, area }: { ctl: Ctl; lang: Lang; seat: number; area: 'partner' | 'left' | 'right' | 'me' }) {
  const seatInfo = ctl.seats[seat] ?? { seat, name: `Seat ${seat + 1}`, handle: '', isBot: false, isHost: false, connected: false, avatarKey: 'tiger' };
  const h = ctl.view?.hand;
  const view = ctl.view;
  const isTurn = h?.turnSeat === seat && !['HAND_OVER', 'MATCH_OVER', 'WAITING_DEAL'].includes(h.phase);
  const isMe = seat === ctl.mySeat;
  const isPartner = seat === ctl.partnerSeat;
  const isDealer = h?.dealer === seat;
  const isBidder = h?.highestBidder === seat;
  const cards = h?.cardCounts?.[seat] ?? 0;
  const role = area === 'me' ? tr(lang, 'you') : area === 'partner' ? tr(lang, 'partner') : area === 'left' ? tr(lang, 'left') : tr(lang, 'right');
  const speech = ctl.activeSpeech?.[seat as keyof typeof ctl.activeSpeech];
  const single = h?.singleHandSeat === seat;
  const myTeamNo = ctl.teamOfSeat(seat);
  const pairRaw = h?.pairDeclaredByTeam as unknown;
  const pairTeam = Array.isArray(pairRaw) ? pairRaw.includes(myTeamNo) : pairRaw === myTeamNo;
  const teamCls = myTeamNo === 0 ? 'a' : 'b';
  const hasDouble = (h?.doubleLevel ?? 0) > 0;
  return (
    <div class={`player ${area} ${isTurn ? 'turn' : ''}`} data-seat={seat} data-team={teamCls}>
      {speech && <span class="speech" role="status">{speech}</span>}
      <span class="pav"><Avatar name={seatInfo.avatarKey} /></span>
      <span class="pmeta">
        <span class="pname">{seatInfo.name}</span>
        <span class="prole">{role}{isPartner && !isMe ? ` · ${tr(lang, 'partner')}` : ''}{isDealer ? ` · ${tr(lang, 'dealer')}` : ''}</span>
        <span class="pbadges">
          {isTurn && <span class="pmini red">{tr(lang, 'thinking')}</span>}
          {isBidder && h?.phase === 'PLAYING' && <span class="pmini blue">{tr(lang, 'bid')} {h.highestBid}</span>}
          {single && <span class="pmini gold">{tr(lang, 'singleTag')}</span>}
          {pairTeam && <span class="pmini gold">{tr(lang, 'pairTag')}</span>}
          {hasDouble && h?.highestBidder === seat && <span class="pmini ink">{h.doubleLevel === 4 ? tr(lang, 'redoubleTag') : tr(lang, 'doubleTag')}</span>}
        </span>
      </span>
      <span class="pcount" aria-label={`${cards} ${tr(lang, 'cardsLeft')}`}><Icon name="cards" size={12} /> {cards}</span>
    </div>
  );
}

const RULE_COPY: Record<string, string> = {
  direction: 'direction', minBid: 'minBid', lastTrickBonus: 'lastTrickBonus', allPassAction: 'allPassAction',
  redealZeroPointInitialHand: 'reedZero', redealFourJacks: 'reedJacks', redealBidderNoTrump: 'reedNoTrump',
  mustRevealWhenVoid: 'revealVoid', mustOvertrump: 'overtrump', allowSeventhCardTrump: 'seventhTrump',
  allowSingleHand: 'singleHand', pairTiming: 'pairTiming', autoDoubleHighBid: 'autoDouble', allowDoubleRedouble: 'allowDouble',
  turnTimerSeconds: 'turnTimer', voiceAllowed: 'voice', matchTargetScore: 'matchTarget',
};
const RULE_BOOL_GROUPS: { title: string; keys: string[] }[] = [
  { title: 'grpDeals', keys: ['redealZeroPointInitialHand', 'redealFourJacks', 'redealBidderNoTrump', 'allowSeventhCardTrump', 'allowSingleHand', 'allowDoubleRedouble', 'autoDoubleHighBid'] },
  { title: 'grpPlay', keys: ['mustRevealWhenVoid', 'mustOvertrump', 'voiceAllowed'] },
];
const RULE_NUM_KEYS: { key: string; min: number; max: number; step: number }[] = [
  { key: 'minBid', min: 15, max: 28, step: 1 },
  { key: 'lastTrickBonus', min: 0, max: 10, step: 1 },
  { key: 'turnTimerSeconds', min: 0, max: 120, step: 5 },
  { key: 'matchTargetScore', min: 29, max: 1000, step: 10 },
];

function RuleEditor({ ctl, lang, disabled }: { ctl: Ctl; lang: Lang; disabled?: boolean }) {
  const rules = ctl.rules as unknown as Record<string, unknown>;
  const set = (key: string, value: unknown) => ctl.updateRules({ [key]: value } as never);
  return (
    <div class="rules-inner">
      <div class="rules-cols">
        <div class="rule-group">
          <h3>{tr(lang, 'grpFlow')}</h3>
          <label class="rule-field">
            <span>{tr(lang, 'direction')}</span>
            <select value={String(rules.direction ?? '')} disabled={disabled} onChange={(e) => { if (e.currentTarget.value) set('direction', e.currentTarget.value); }}>
              <option value="clockwise">{lang === 'bn' ? 'ঘড়ির কাঁটায়' : 'Clockwise'}</option>
              <option value="counterclockwise">{lang === 'bn' ? 'ঘড়ির উল্টোদিকে' : 'Counter-clockwise'}</option>
              {!['clockwise', 'counterclockwise', ''].includes(String(rules.direction ?? '')) && <option value={String(rules.direction)}>{String(rules.direction)}</option>}
            </select>
          </label>
          {RULE_NUM_KEYS.slice(0, 2).map(({ key, min, max, step }) => (
            <label class="rule-field" key={key}>
              <span>{tr(lang, RULE_COPY[key] ?? key)}</span>
              <input class="rule-num" type="number" min={min} max={max} step={step} disabled={disabled} value={Number(rules[key] ?? 0)}
                onChange={(e) => { const n = Number(e.currentTarget.value); if (Number.isFinite(n)) set(key, n); }} />
            </label>
          ))}
          <label class="rule-field">
            <span>{tr(lang, 'allPassAction')}</span>
            <input class="rule-text" type="text" disabled={disabled} value={String(rules.allPassAction ?? '')} aria-label={tr(lang, 'allPassAction')}
              onChange={(e) => set('allPassAction', e.currentTarget.value)} />
          </label>
          {RULE_NUM_KEYS.slice(2).map(({ key, min, max, step }) => (
            <label class="rule-field" key={key}>
              <span>{tr(lang, RULE_COPY[key] ?? key)}</span>
              <input class="rule-num" type="number" min={min} max={max} step={step} disabled={disabled} value={Number(rules[key] ?? 0)}
                onChange={(e) => { const n = Number(e.currentTarget.value); if (Number.isFinite(n)) set(key, n); }} />
            </label>
          ))}
          <label class="rule-field">
            <span>{tr(lang, 'pairTiming')}</span>
            <input class="rule-text" type="text" disabled={disabled} value={String(rules.pairTiming ?? '')} aria-label={tr(lang, 'pairTiming')}
              onChange={(e) => set('pairTiming', e.currentTarget.value)} />
          </label>
        </div>
        {RULE_BOOL_GROUPS.map((g) => (
          <div class="rule-group" key={g.title}>
            <h3>{tr(lang, g.title)}</h3>
            {g.keys.map((key) => (
              <label class="rule-check" key={key}>
                <input type="checkbox" disabled={disabled} checked={Boolean(rules[key])} onChange={(e) => set(key, e.currentTarget.checked)} />
                <span>{tr(lang, RULE_COPY[key] ?? key)}</span>
              </label>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* HOME — the front page                                               */
/* ------------------------------------------------------------------ */
function HomeScreen({ ctl, lang }: { ctl: Ctl; lang: Lang }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [actionError, setActionError] = useState('');

  const run = async (key: string, fn: () => unknown) => {
    if (busy) return;
    setBusy(key);
    setActionError('');
    try {
      await Promise.resolve(fn());
    } catch (err) {
      setActionError(err instanceof Error && err.message ? err.message : tr(lang, 'unknown'));
    } finally {
      setBusy(null);
    }
  };
  const submitJoin = (e: Event) => {
    e.preventDefault();
    const code = joinCode.trim();
    if (!code) { setJoinError(tr(lang, 'joinErr')); return; }
    setJoinError('');
    void run('join', () => ctl.joinLobby(code));
  };
  const steps = [1, 2, 3, 4].map((n) => ({ n, title: tr(lang, `step${n}Title`), body: tr(lang, `step${n}Body`) }));
  const posterText = tr(lang, 'posterCopy');
  const dropChar = Array.from(posterText)[0] ?? '';

  return (
    <div class="screen">
      <Masthead lang={lang} screen="home" />
      <main class="home sheet">
        <div class="home-grid">
          <section class="poster" aria-labelledby="home-title">
            <h1 id="home-title">
              <span class="line">Twenty</span>
              <span class="line line-two">Nine<span class="bang">!</span></span>
            </h1>
            <div class="poster-sub">
              <span class="script">{tr(lang, 'subScript')}</span>
              <span class="bengali" lang="bn">উনত্রিশ · ২৯</span>
            </div>
            <span class="poster-flag">{tr(lang, 'flag')}</span>

            <div class="poster-art">
              <p class="poster-copy"><span class="drop" aria-hidden="true">{dropChar}</span>{Array.from(posterText).slice(1).join('')}</p>
              <div class="card-stack" aria-hidden="true">
                <div class="cs-1"><PlayingCard card={{ id: 'art-s', suit: 'S', rank: 'J' }} fourColor={ctl.fourColor} /></div>
                <div class="cs-2"><PlayingCard card={{ id: 'art-h', suit: 'H', rank: '10' }} fourColor={ctl.fourColor} /></div>
                <div class="cs-3"><PlayingCard card={{ id: 'art-d', suit: 'D', rank: '7' }} fourColor={ctl.fourColor} /></div>
                <div class="stamp"><span><b>29</b>points<br />to win</span></div>
              </div>
            </div>

            <div class="poster-foot">
              <div class="pfoot-cell">
                <h3>{tr(lang, 'foot1Title')}</h3>
                <p>{tr(lang, 'foot1Body')}</p>
              </div>
              <div class="pfoot-cell">
                <h3>{tr(lang, 'foot2Title')}</h3>
                <p>{tr(lang, 'foot2Body')}</p>
              </div>
            </div>
          </section>

          <section class="desk" aria-labelledby="desk-title">
            <div class="desk-head">
              <h2 id="desk-title">{tr(lang, 'takeSeat')}</h2>
              <span class="tag gold">{tr(lang, 'live')}</span>
            </div>
            <div class="desk-body">
              <div class="nick-row">
                <label for="nick-input">
                  <span class="field-label">{tr(lang, 'nick')}</span>
                  <input id="nick-input" class="input" type="text" maxLength={18} autocomplete="nickname" placeholder={tr(lang, 'nickPh')}
                    value={ctl.nickname} onInput={(e) => ctl.setNickname(e.currentTarget.value)} />
                </label>
                <div class="avatar-opt on" title={avatarLabel(ctl.avatarKey, lang)} aria-hidden="true"><Avatar name={ctl.avatarKey} /></div>
              </div>

              <div>
                <span class="field-label" id="avatar-label">{tr(lang, 'avatar')}</span>
                <div class="avatar-row" role="group" aria-labelledby="avatar-label">
                  {AVATARS.map((key) => (
                    <button type="button" key={key} class={`avatar-opt ${ctl.avatarKey === key ? 'on' : ''}`} aria-pressed={ctl.avatarKey === key}
                      aria-label={avatarLabel(key, lang)} title={avatarLabel(key, lang)} onClick={() => ctl.setAvatarKey(key)}>
                      <Avatar name={key} />
                    </button>
                  ))}
                </div>
              </div>

              <div class="play-grid">
                <button type="button" class="btn red big span2" disabled={busy !== null} onClick={() => void run('bots', () => ctl.startBotsMatch())}>
                  {busy === 'bots' ? <span class="spin-dot" aria-hidden="true" /> : <Icon name="bot" />} {busy === 'bots' ? tr(lang, 'connecting') : tr(lang, 'playBots')}
                </button>
                <button type="button" class="btn ink" disabled={busy !== null} onClick={() => void run('online', () => ctl.createLobby('online'))}>
                  <Icon name="globe" /> {busy === 'online' ? tr(lang, 'connecting') : tr(lang, 'hostOnline')}
                </button>
                <button type="button" class="btn" disabled={busy !== null} onClick={() => void run('lan', () => ctl.createLobby('lan'))}>
                  <Icon name="wifi" /> {busy === 'lan' ? tr(lang, 'connecting') : tr(lang, 'hostLan')}
                </button>
              </div>

              <div class="desk-sep">{tr(lang, 'orJoin')}</div>
              <form class="join-row" onSubmit={submitJoin} noValidate>
                <label class="sr-only" for="join-code">{tr(lang, 'joinPh')}</label>
                <input id="join-code" class="input" type="text" maxLength={12} autoCapitalize="characters" autoComplete="off" spellcheck={false}
                  placeholder={tr(lang, 'joinPh')} value={joinCode} aria-invalid={joinError ? 'true' : undefined} aria-describedby={joinError ? 'join-error' : undefined}
                  onInput={(e) => { setJoinCode(e.currentTarget.value); if (joinError) setJoinError(''); }} />
                <button type="submit" class="btn blue" disabled={busy !== null || !joinCode.trim()}>
                  <Icon name="arrow" /> {busy === 'join' ? tr(lang, 'joining') : tr(lang, 'joinBtn')}
                </button>
              </form>
              {joinError && <p class="error" id="join-error" role="alert">{joinError}</p>}
              {actionError && <p class="notice" role="alert">{actionError}</p>}

              <div class="friends-head">
                <h3>{tr(lang, 'regulars')}</h3>
                <span class="tag">{ctl.friends.length}</span>
              </div>
              {ctl.friends.length === 0 ? (
                <p class="friends-empty">{tr(lang, 'noFriends')}</p>
              ) : (
                <ul class="friends-list">
                  {ctl.friends.map((f) => (
                    <li class="friend" key={f.id}>
                      <span class={`fdot ${f.status}`} aria-hidden="true" />
                      <span class="fname">{f.name}</span>
                      <span class={`fstate ${f.status}`}>{tr(lang, f.status)}</span>
                      <span class="frating" title="Rating">{Math.round(f.rating)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div class="settings-strip" role="group" aria-label="Settings">
              <button type="button" class="toggle" aria-pressed={ctl.soundOn} onClick={ctl.toggleSound}>
                <Icon name={ctl.soundOn ? 'volume' : 'mute'} size={15} /> {tr(lang, 'settingsSound')}
              </button>
              <button type="button" class="toggle" aria-pressed={ctl.vibrateOn} onClick={ctl.toggleVibrate}>
                <span class="led" aria-hidden="true" /> {tr(lang, 'settingsVibrate')}
              </button>
              <button type="button" class="toggle" aria-pressed={ctl.fourColor} onClick={ctl.toggleFourColor}>
                <span class="led" aria-hidden="true" /> {tr(lang, 'settingsFour')}
              </button>
              <span class="spacer" />
              <button type="button" class="toggle" aria-label={tr(lang, 'settingsLangAria')} onClick={ctl.toggleLang}>
                <Icon name="globe" size={15} /> {tr(lang, 'settingsLang')}
              </button>
            </div>
          </section>
        </div>

        <section class="manual" aria-labelledby="manual-title">
          <h2 id="manual-title">{tr(lang, 'howTitle')} <em>{tr(lang, 'howEm')}</em></h2>
          <div class="manual-body">
            {steps.map((s) => (
              <div class="manual-item" key={s.n}>
                <span class="manual-num" aria-hidden="true">{s.n}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer style={{ marginTop: '28px', paddingTop: '12px', borderTop: '2px solid var(--ink)', display: 'flex', flexWrap: 'wrap', gap: '6px 18px', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: '600', color: 'var(--muted)' }}>
          <span>{tr(lang, 'colophon')}</span>
          <span class="mono">VOL. 29 · № 11</span>
        </footer>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* LOBBY — the guest list and the house rules                          */
/* ------------------------------------------------------------------ */
function LobbyScreen({ ctl, lang }: { ctl: Ctl; lang: Lang }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const copyTimer = useRef<number | null>(null);
  useEffect(() => () => { if (copyTimer.current) window.clearTimeout(copyTimer.current); }, []);

  const code = ctl.roomCode || '';
  const myInfo = ctl.seats[ctl.mySeat];
  const isHost = Boolean(myInfo?.isHost) || ctl.seats.some((s) => s.isBot) || !code || (ctl.mode !== 'online' && ctl.mode !== 'lan');
  const codeLocked = ctl.locked || !isHost;

  const copyCode = async () => {
    setCopyError('');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const ta = document.createElement('textarea');
        ta.value = code; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy'); ta.remove();
        if (!ok) throw new Error('copy blocked');
      }
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(code);
    }
  };
  const act = async (key: string, fn: () => unknown) => {
    if (busy) return;
    setBusy(key);
    try { await Promise.resolve(fn()); } finally { setBusy(null); }
  };

  return (
    <div class="screen">
      <Masthead lang={lang} screen="lobby" />
      <main class="lobby sheet">
        <div class="lobby-top">
          <h1>{tr(lang, 'lobbyTitleA')} <em>{tr(lang, 'lobbyTitleB')}</em></h1>
          {code ? (
            <div class="room-ticket" aria-label={`${tr(lang, 'roomCode')}: ${code}`}>
              <div class="rt-main">
                <span class="rt-label">{tr(lang, 'roomCode')}</span>
                <span class="rt-code">{code}</span>
              </div>
              <button type="button" class="rt-copy" onClick={() => void copyCode()}>
                <Icon name={copied ? 'check' : 'copy'} size={19} />
                {copied ? tr(lang, 'copied') : tr(lang, 'copy')}
              </button>
            </div>
          ) : (
            <div class="room-ticket solo"><div class="rt-main"><span class="rt-label">{tr(lang, 'roomLabel')}</span><span class="rt-code" style={{ fontSize: '1.2rem', letterSpacing: '0.02em' }}>{tr(lang, 'soloRoom')}</span></div></div>
          )}
        </div>
        {copyError && <p class="notice" role="alert" style={{ marginTop: '12px' }}>{tr(lang, 'copy')}: <b class="mono" style={{ userSelect: 'all' }}>{copyError}</b></p>}

        <div class="lobby-grid">
          <section aria-labelledby="seats-title">
            <div class="seats-head">
              <h2 id="seats-title">{tr(lang, 'seatsTitle')}</h2>
              <button type="button" class="btn sm ghost" disabled={!isHost} aria-pressed={ctl.locked} onClick={() => ctl.setLocked(!ctl.locked)}>
                <Icon name={ctl.locked ? 'lock' : 'unlock'} size={15} /> {ctl.locked ? tr(lang, 'unlockSeats') : tr(lang, 'lockSeats')}
              </button>
            </div>
            <div class="seat-grid">
              {[0, 1, 2, 3].map((seatNo) => {
                const s = ctl.seats.find((x) => x.seat === seatNo);
                const occupied = Boolean(s && (s.name || s.isBot));
                const mine = seatNo === ctl.mySeat;
                const otherHuman = Boolean(occupied && !mine && !s?.isBot);
                const canMove = !mine && !ctl.locked && !otherHuman;
                const team = ctl.teamOfSeat(seatNo);
                return (
                  <button
                    type="button" key={seatNo} disabled={!canMove} aria-label={occupied ? `${s?.name ?? tr(lang, 'openSeat')}${mine ? ` — ${tr(lang, 'yourSeat')}` : canMove ? ` — ${tr(lang, 'takeSeatHint')}` : ''}` : `${tr(lang, 'openSeat')} — ${canMove ? tr(lang, 'tapSeat') : ''}`}
                    class={`seat-card ${mine ? 'mine' : ''} ${occupied ? '' : 'empty'}`} onClick={() => { if (canMove) ctl.moveToSeat(seatNo); }}
                  >
                    <span class="s-seatno" aria-hidden="true">{seatNo + 1}</span>
                    {occupied && s ? (
                      <>
                        <span class="av"><Avatar name={s.avatarKey} /></span>
                        <span class="seat-info">
                          <span class="sn">{s.name}</span>
                          <span class="sh">{s.handle || (s.isBot ? '@bot' : tr(lang, 'team'))} · {tr(lang, 'team')} {team + 1}</span>
                          <span class="sbadges">
                            {mine && <span class="tag gold">{tr(lang, 'you')}</span>}
                            {s.isHost && <span class="tag ink">{tr(lang, 'hostTag')}</span>}
                            {s.isBot && <span class="tag blue">{tr(lang, 'botTag')}</span>}
                            {!s.connected && !s.isBot && <span class="tag red">{tr(lang, 'awayTag')}</span>}
                          </span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span class="av" style={{ background: 'transparent', borderStyle: 'dashed' }} aria-hidden="true"><Icon name="plus" size={20} /></span>
                        <span class="seat-info seat-empty-copy">
                          <b>{tr(lang, 'openSeat')}</b>
                          <span>{canMove ? tr(lang, 'tapSeat') : mine ? tr(lang, 'yourSeat') : ''}</span>
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
            <div class="seat-actions">
              <p class="hint">{ctl.locked ? tr(lang, 'lockedHint') : tr(lang, 'swapHint')}</p>
              <button type="button" class="btn sm" disabled={busy !== null} onClick={() => void act('leave', () => ctl.leaveToHome())}>
                <Icon name="x" size={15} /> {tr(lang, 'leaveTable')}
              </button>
            </div>
          </section>

          <section aria-labelledby="rules-title">
            <div class="rules-head">
              <h2 id="rules-title">{tr(lang, 'rulesTitle')}</h2>
              {ctl.locked && <span class="tag red"><Icon name="lock" size={12} /> {tr(lang, 'seatsLocked')}</span>}
            </div>
            <div class="rules-sheet">
              <p class="rules-note">{tr(lang, 'rulesNote')}</p>
              <RuleEditor ctl={ctl} lang={lang} disabled={codeLocked} />
              <div class="rules-foot">
                <p class="hint">{isHost ? tr(lang, 'rulesNote') : tr(lang, 'waitingHost')}</p>
                <button type="button" class="btn red big" disabled={!isHost || busy !== null} onClick={() => void act('start', () => ctl.startMatchFromLobby())}>
                  <Icon name="play" size={16} /> {busy === 'start' ? tr(lang, 'connecting') : tr(lang, 'startMatch')}
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TABLE — the centre spread                                           */
/* ------------------------------------------------------------------ */
function cleanRole(seat: number, partnerSeat: number, leftSeat: number, rightSeat: number, mySeat: number): 'partner' | 'left' | 'right' | 'me' {
  if (seat === mySeat) return 'me';
  if (seat === partnerSeat) return 'partner';
  if (seat === leftSeat) return 'left';
  return seat === rightSeat ? 'right' : 'partner';
}

function HandOverSheet({ ctl, lang }: { ctl: Ctl; lang: Lang }) {
  const h = ctl.view?.hand;
  const view = ctl.view;
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  if (!h || !view || !h.outcome) return null;
  const outcome = h.outcome;
  const teamName = (team: number) => {
    const names = ctl.seats.filter((s) => ctl.teamOfSeat(s.seat) === team && s.name).map((s) => s.name);
    return names.join(' & ') || `${tr(lang, 'team')} ${team + 1}`;
  };
  const next = async () => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try { await Promise.resolve(ctl.nextHand()); } finally { busyRef.current = false; setBusy(false); }
  };
  const goHome = () => { void Promise.resolve(ctl.leaveToHome()).catch(() => undefined); };

  if (outcome.type === 'REDEAL') {
    return (
      <div class="overlay" role="presentation">
        <section class="extrasheet redeal" role="dialog" aria-modal="true" aria-labelledby="handover-title">
          <span class="tag gold">{tr(lang, 'handOver')} {h.handNumber}</span>
          <h2 id="handover-title" style={{ marginTop: '10px' }}>{tr(lang, 'redealTitle')}</h2>
          <p class="lede">{tr(lang, 'redealLede')}</p>
          <ul class="contract-notes">
            <li><span>{tr(lang, 'redealReason')}</span><b>{String(outcome.reason).replace(/_/g, ' ').toLowerCase()}</b></li>
            <li><span>{tr(lang, 'finalScore')}</span><b>{teamName(0)} {view.teamScores[0]} — {view.teamScores[1]} {teamName(1)}</b></li>
          </ul>
          <div class="extrasheet-actions">
            <button type="button" class="btn gold big" disabled={busy} onClick={() => void next()}>
              <Icon name="cards" /> {busy ? tr(lang, 'connecting') : tr(lang, 'nextHand')}
            </button>
            <button type="button" class="btn ghost" style={{ color: 'var(--paper-hi)', borderColor: 'var(--paper-hi)' }} onClick={goHome}>
              <Icon name="arrow" /> {tr(lang, 'leaveTable')}
            </button>
          </div>
        </section>
      </div>
    );
  }

  const myTeam = view.team;
  const won = (outcome.biddingTeam === myTeam) === outcome.madeContract;
  const delta = outcome.gamePointsDelta as unknown;
  const deltaText = typeof delta === 'number'
    ? `${delta > 0 ? '+' : ''}${delta}`
    : Array.isArray(delta)
      ? `${Number(delta[0]) > 0 ? '+' : ''}${delta[0]} / ${Number(delta[1]) > 0 ? '+' : ''}${delta[1]}`
      : String(delta ?? '');
  return (
    <div class="overlay" role="presentation">
      <section class={`extrasheet ${won ? 'win' : 'lose'}`} role="dialog" aria-modal="true" aria-labelledby="handover-title">
        <span class="tag ink">{tr(lang, 'handOver')} {h.handNumber} · {tr(lang, 'scored')}</span>
        <h2 id="handover-title" style={{ marginTop: '10px' }}>{outcome.madeContract ? tr(lang, 'made') : tr(lang, 'busted')}<em>.</em></h2>
        <p class="lede">{tr(lang, 'biddingTeam')}: {teamName(outcome.biddingTeam)}. {outcome.madeContract ? (lang === 'bn' ? 'লক্ষ্য ছোঁয়া হয়েছে।' : 'The target was reached.') : (lang === 'bn' ? 'লক্ষ্য থেকে পিছিয়ে পড়েছে।' : 'They fell short of the mark.')}</p>
        <span class="delta">{tr(lang, 'gamePoints')} {deltaText}</span>
        <div class="score-tally">
          <div class="tally-side"><span>{tr(lang, 'bidderPoints')}</span><b>{outcome.bidderPoints}</b></div>
          <span class="tally-vs">of {outcome.effectiveTarget ?? outcome.bidderPoints}</span>
          <div class="tally-side" style={{ textAlign: 'right' }}><span>{tr(lang, 'defenderPoints')}</span><b>{outcome.defenderPoints}</b></div>
        </div>
        <ul class="contract-notes">
          <li><span>{tr(lang, 'targetLine')}</span><b>{outcome.effectiveTarget}</b></li>
          <li><span>{tr(lang, 'singleLine')}</span><b>{outcome.isSingleHand ? tr(lang, 'yes') : tr(lang, 'no')}</b></li>
          <li><span>{teamName(0)}</span><b>{view.teamScores[0]}</b></li>
          <li><span>{teamName(1)}</span><b>{view.teamScores[1]}</b></li>
        </ul>
        <div class="extrasheet-actions">
          <button type="button" class="btn red big" disabled={busy} onClick={() => void next()}>
            <Icon name="cards" /> {busy ? tr(lang, 'connecting') : tr(lang, 'nextHand')}
          </button>
          <button type="button" class="btn" onClick={goHome}><Icon name="arrow" /> {tr(lang, 'leaveTable')}</button>
        </div>
      </section>
    </div>
  );
}

function MatchOverSheet({ ctl, lang }: { ctl: Ctl; lang: Lang }) {
  const view = ctl.view;
  const [busy, setBusy] = useState(false);
  const ref = useRef(false);
  if (!view) return null;
  const teamName = (team: number) => {
    const names = ctl.seats.filter((s) => ctl.teamOfSeat(s.seat) === team && s.name).map((s) => s.name);
    return names.join(' & ') || `${tr(lang, 'team')} ${team + 1}`;
  };
  const won = view.winnerTeam === view.team;
  const rematch = async () => {
    if (ref.current) return;
    ref.current = true; setBusy(true);
    try { await Promise.resolve(ctl.rematch()); } finally { ref.current = false; setBusy(false); }
  };
  const goHome = () => { void Promise.resolve(ctl.leaveToHome()).catch(() => undefined); };
  return (
    <div class="overlay" role="presentation">
      <section class={`extrasheet ${won ? 'win' : 'lose'}`} role="dialog" aria-modal="true" aria-labelledby="matchover-title">
        <div class="match-trophy">
          <span class="cup"><Icon name={won ? 'trophy' : 'spark'} size={30} /></span>
          <span class="tag ink">{tr(lang, 'matchOver')}</span>
        </div>
        <h2 id="matchover-title">{teamName(view.winnerTeam ?? 0)} <em>{tr(lang, 'champs')}</em></h2>
        <p class="lede">{tr(lang, 'matchLede')}</p>
        <div class="score-tally">
          <div class="tally-side"><span>{teamName(0)} · {view.winnerTeam === 0 ? tr(lang, 'win') : tr(lang, 'lost')}</span><b>{view.teamScores[0]}</b></div>
          <span class="tally-vs">final</span>
          <div class="tally-side" style={{ textAlign: 'right' }}><span>{teamName(1)} · {view.winnerTeam === 1 ? tr(lang, 'win') : tr(lang, 'lost')}</span><b>{view.teamScores[1]}</b></div>
        </div>
        <div class="extrasheet-actions">
          <button type="button" class="btn red big" disabled={busy} onClick={() => void rematch()}>
            <Icon name="spark" /> {busy ? tr(lang, 'connecting') : tr(lang, 'rematch')}
          </button>
          <button type="button" class="btn" onClick={goHome}><Icon name="arrow" /> {tr(lang, 'leaveTable')}</button>
        </div>
      </section>
    </div>
  );
}

function TableScreen({ ctl, lang }: { ctl: Ctl; lang: Lang }) {
  const h = ctl.view?.hand;
  const view = ctl.view;
  const [leaving, setLeaving] = useState(false);

  const teamName = (team: number) => {
    const names = (ctl.seats || []).filter((s) => ctl.teamOfSeat(s.seat) === team && s.name).map((s) => s.name);
    return names.join(' & ') || `${tr(lang, 'team')} ${team + 1}`;
  };
  const resolveCard = (value: unknown): CardT | undefined => {
    if (!value) return undefined;
    if (typeof value === 'string') return ctl.sortedHand.find((c) => c.id === value);
    const v = value as Partial<CardT>;
    return v.suit && v.rank ? (v as CardT) : undefined;
  };
  const roleWord = (seat: number) => {
    const r = cleanRole(seat, ctl.partnerSeat, ctl.leftSeat, ctl.rightSeat, ctl.mySeat);
    return tr(lang, r === 'me' ? 'you' : r);
  };

  if (!h || !view) {
    return (
      <div class="screen table-screen">
        <Masthead lang={lang} screen="table" />
        <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: '30px', textAlign: 'center' }}>
          <div>
            <h1 class="display" style={{ fontSize: 'clamp(3rem, 8vw, 6rem)' }}>{tr(lang, 'waitingDeal')}</h1>
            <p class="serif-i" style={{ fontSize: '24px', margin: '12px 0 20px' }}>{tr(lang, 'trickEmptySub')}</p>
            <button type="button" class="btn" onClick={() => { void Promise.resolve(ctl.leaveToHome()).catch(() => undefined); }}><Icon name="arrow" /> {tr(lang, 'leaveTable')}</button>
          </div>
        </div>
      </div>
    );
  }

  const phase = h.phase;
  const isPlaying = phase === 'PLAYING';
  const isBidding = phase === 'BIDDING';
  const isTrump = phase === 'CHOOSE_TRUMP';
  const isDouble = phase === 'DOUBLE_REDOUBLE';
  const over = phase === 'HAND_OVER' || phase === 'MATCH_OVER';
  const trick = h.currentTrick;
  const plays = trick?.plays ?? [];
  const lastTrick = h.lastCompletedTrick;
  const visibleTrump = (h.visibleTrumpSuit as Suit | null | undefined) ?? null;
  const target = h.effectiveTarget ?? ctl.rules.matchTargetScore;
  const bid = h.highestBid ?? 0;
  const mult = h.doubleLevel === 2 ? 4 : h.doubleLevel === 1 ? 2 : 1;
  const totalPoints = trick?.points ?? 0;
  const pairRaw = h.pairDeclaredByTeam as unknown;
  const pairDeclared = Array.isArray(pairRaw) ? pairRaw.length > 0 : pairRaw != null && pairRaw !== false;
  const showTimer = typeof ctl.turnSecondsLeft === 'number' && ctl.turnSecondsLeft > 0 && !over;
  const emotes: { key: string; text: string }[] = [
    { key: 'e_29', text: tr(lang, 'e_29') }, { key: 'e_good', text: tr(lang, 'e_good') },
    { key: 'e_oops', text: tr(lang, 'e_oops') }, { key: 'e_hurry', text: tr(lang, 'e_hurry') },
  ];
  const leave = async () => {
    if (leaving) return;
    setLeaving(true);
    try { await Promise.resolve(ctl.leaveToHome()); } finally { setLeaving(false); }
  };
  const trickNo = trick && typeof trick.index === 'number' ? trick.index + 1 : 1;

  const renderDock = () => {
    if (isBidding) {
      if (ctl.isMyTurn) {
        const amounts = [...(ctl.canBidAmounts ?? [])].sort((a, b) => a - b);
        return (
          <>
            <div class="dock-title"><b>{tr(lang, 'dockBid')}</b><span>{tr(lang, 'dockBidSub')}</span></div>
            <div class="dock-actions" role="group" aria-label={tr(lang, 'dockBid')}>
              {amounts.map((n, i) => (
                <button type="button" key={n} class={`btn bid-btn ${i === amounts.length - 1 ? 'hot' : 'blue'}`} onClick={() => ctl.placeBid(n)}>{n}</button>
              ))}
              <button type="button" class="btn" disabled={!ctl.canPassBid} onClick={() => ctl.passBid()}>{tr(lang, 'pass')}</button>
              {ctl.canSingleHand && <button type="button" class="btn gold" onClick={() => dispatchFirst(ctl, ACT.singleHand)}><Icon name="spark" size={15} /> {tr(lang, 'declareSingle')}</button>}
              {ctl.canDeclarePair && <button type="button" class="btn gold" onClick={() => ctl.declarePair()}>{tr(lang, 'declarePair')}</button>}
            </div>
          </>
        );
      }
      return <WaitDock ctl={ctl} lang={lang} />;
    }
    if (isTrump) {
      if (ctl.isMyTurn) {
        const suits: Suit[] = ['S', 'H', 'D', 'C'];
        const onlySeventh = ctl.canSeventhCard && !ctl.canChooseTrump;
        return (
          <>
            <div class="dock-title"><b>{tr(lang, onlySeventh ? 'dockSeventh' : 'dockTrump')}</b><span>{tr(lang, onlySeventh ? 'dockSeventhSub' : 'dockTrumpSub')}</span></div>
            <div class="dock-actions" role="group" aria-label={tr(lang, 'dockTrump')}>
              {ctl.canChooseTrump && suits.map((s) => (
                <button type="button" key={s} class={`btn suit-btn big-suit s-${s} ${ctl.fourColor ? 'four' : ''}`} onClick={() => ctl.chooseTrump(s)}>
                  <SuitMark suit={s} size={19} /> {SUIT_NAME[s][lang === 'bn' ? 1 : 0]}
                </button>
              ))}
              {ctl.canSeventhCard && (
                <button type="button" class="btn gold" onClick={() => ctl.chooseSeventhCardTrump()}><Icon name="spark" size={15} /> {tr(lang, 'takeSeventh')}</button>
              )}
              {ctl.canDeclarePair && <button type="button" class="btn gold" onClick={() => ctl.declarePair()}>{tr(lang, 'declarePair')}</button>}
              {ctl.canSingleHand && <button type="button" class="btn" onClick={() => dispatchFirst(ctl, ACT.singleHand)}>{tr(lang, 'declareSingle')}</button>}
            </div>
          </>
        );
      }
      return <WaitDock ctl={ctl} lang={lang} />;
    }
    if (isDouble) {
      const hasAction = ctl.canDouble || ctl.canRedouble || ctl.canPassDouble || ctl.canPassRedouble;
      if (hasAction) {
        const isRedouble = ctl.canRedouble || ctl.canPassRedouble;
        return (
          <>
            <div class="dock-title"><b>{tr(lang, 'dockDouble')}</b><span>{tr(lang, 'dockDoubleSub')}</span></div>
            <div class="dock-actions">
              {ctl.canDouble && <button type="button" class="btn red" onClick={() => dispatchFirst(ctl, ACT.double)}>{tr(lang, 'double')}</button>}
              {ctl.canRedouble && <button type="button" class="btn red" onClick={() => dispatchFirst(ctl, ACT.redouble)}>{tr(lang, 'redouble')}</button>}
              {(ctl.canPassDouble || ctl.canPassRedouble) && (
                <button type="button" class="btn" onClick={() => dispatchFirst(ctl, isRedouble ? ACT.passRedouble : ACT.passDouble)}>{tr(lang, 'noThanks')}</button>
              )}
            </div>
          </>
        );
      }
      return <WaitDock ctl={ctl} lang={lang} />;
    }
    if (isPlaying) {
      if (ctl.isMyTurn) {
        return (
          <>
            <div class="dock-title"><b>{tr(lang, 'dockPlay')}</b><span>{tr(lang, 'dockPlaySub')}</span></div>
            <div class="dock-actions">
              {ctl.canDeclarePair && <button type="button" class="btn gold" onClick={() => ctl.declarePair()}><Icon name="spark" size={15} /> {tr(lang, 'declarePair')}</button>}
              {ctl.canRevealTrump && <button type="button" class="btn gold" onClick={() => ctl.revealTrump()}><Icon name="eye" size={15} /> {tr(lang, 'revealTrump')}</button>}
              {ctl.canSingleHand && <button type="button" class="btn" onClick={() => dispatchFirst(ctl, ACT.singleHand)}>{tr(lang, 'declareSingle')}</button>}
            </div>
          </>
        );
      }
      return <WaitDock ctl={ctl} lang={lang} />;
    }
    if (phase === 'WAITING_DEAL') {
      return <div class="dock-wait">{tr(lang, 'waitingDeal')}</div>;
    }
    if (phase === 'MATCH_OVER') {
      return (
        <>
          <div class="dock-title"><b>{tr(lang, 'dockMatchOver')}</b><span>{tr(lang, 'dockMatchOverSub')}</span></div>
          <div class="dock-actions"><button type="button" class="btn red" onClick={() => void Promise.resolve(ctl.rematch()).catch(() => undefined)}><Icon name="spark" size={15} /> {tr(lang, 'rematch')}</button></div>
        </>
      );
    }
    return (
      <>
        <div class="dock-title"><b>{tr(lang, 'dockHandOver')}</b><span>{tr(lang, 'dockHandOverSub')}</span></div>
        <div class="dock-actions"><button type="button" class="btn red" onClick={() => void Promise.resolve(ctl.nextHand()).catch(() => undefined)}><Icon name="cards" size={15} /> {tr(lang, 'nextHand')}</button></div>
      </>
    );
  };

  return (
    <div class="screen table-screen">
      <header class="scorebar" aria-label={tr(lang, 'finalScore')}>
        <div class="sb-brand"><b>29!</b><span>{tr(lang, 'tagline')}</span></div>
        {[0, 1].map((team) => {
          const winning = view.winnerTeam === team || (view.winnerTeam == null && view.teamScores[team] > view.teamScores[1 - team]);
          return (
            <div class={`sb-team ${team === 0 ? 'a' : 'b'}`} key={team}>
              <span class="tname">{tr(lang, 'team')} {team + 1}<small>{teamName(team)}</small></span>
              <b class={`tscore ${winning ? 'win' : ''}`}>{view.teamScores[team]}</b>
            </div>
          );
        })}
        <div class="sb-center">
          <div class="sb-fact"><span>{tr(lang, 'target')}</span><b>{target}</b></div>
          <div class="sb-fact"><span>{tr(lang, 'bid')}</span><b>{bid || '—'}</b></div>
          <div class="sb-fact"><span>{tr(lang, 'mult')}</span><b>×{mult}</b></div>
          <div class="sb-fact"><span>{tr(lang, 'cardPts')}</span><b>{h.teamCardPoints[0]}–{h.teamCardPoints[1]}</b></div>
          <div class="trump-seal" title={tr(lang, 'trump')}>
            <span class={`ts-suit s-${visibleTrump ?? 'S'} ${ctl.fourColor ? 'four' : ''}`} style={{ color: visibleTrump ? (visibleTrump === 'H' || (visibleTrump === 'D' && !ctl.fourColor) ? 'var(--red)' : visibleTrump === 'D' ? 'var(--blue)' : visibleTrump === 'C' ? 'var(--green)' : 'var(--ink)') : 'var(--muted)' }}>
              {visibleTrump ? <SuitMark suit={visibleTrump} size={22} /> : <span style={{ fontFamily: 'var(--display)', fontSize: '20px' }}>?</span>}
            </span>
            <span><span class="ts-label">{h.isSeventhCardTrump ? tr(lang, 'seventhTag') : tr(lang, 'trump')}</span><span class="ts-val">{visibleTrump ? SUIT_NAME[visibleTrump][lang === 'bn' ? 1 : 0] : tr(lang, 'hiddenTrump')}</span></span>
          </div>
          {showTimer && (
            <span class={`timer-chip ${ctl.turnSecondsLeft <= 5 ? 'urgent' : ''}`} role="timer" aria-label={`${ctl.turnSecondsLeft}s`}>
              <Icon name="clock" size={13} /> {ctl.turnSecondsLeft}
            </span>
          )}
        </div>
        <button type="button" class="sb-leave" disabled={leaving} onClick={() => void leave()} aria-label={tr(lang, 'leaveTable')}>
          <Icon name="arrow" size={18} /> {tr(lang, 'leaveTable')}
        </button>
      </header>

      <div class="table-body">
        <div class="arena-col">
          <section class="arena" aria-label={tr(lang, 'theTrick')}>
            <div class="arena-edge" aria-hidden="true"><i /><i /><i /><i /></div>
            <span class="arena-phase-note">{tr(lang, 'handOver')} {h.handNumber} · {phase.replace(/_/g, ' ')}</span>
            <details class="mobile-log">
              <summary><Icon name="list" size={12} /> {tr(lang, 'logMobile')} <span class="mono">{ctl.eventLog.length}</span></summary>
              <div class="ml-panel">
                {ctl.eventLog.length === 0 ? <p class="log-empty" style={{ padding: '12px 14px', margin: 0 }}>{tr(lang, 'logEmpty')}</p> : (
                  <ol>{ctl.eventLog.map((line, i) => <li key={`${ctl.eventLog.length - i}-${line}`}>{line}</li>)}</ol>
                )}
              </div>
            </details>
            <div class="arena-ribbon">
              {h.isSeventhCardTrump && <span class="tag gold">{tr(lang, 'seventhTag')}</span>}
              {h.singleHandSeat != null && <span class="tag ink">{tr(lang, 'singleTag')}</span>}
              {pairDeclared && <span class="tag gold">{tr(lang, 'pairTag')}</span>}
              {h.doubleLevel > 0 && <span class="tag red">{h.doubleLevel === 2 ? tr(lang, 'redoubleTag') : tr(lang, 'doubleTag')} ×{mult}</span>}
            </div>

            <PlayerBadge ctl={ctl} lang={lang} seat={ctl.partnerSeat} area="partner" />
            <PlayerBadge ctl={ctl} lang={lang} seat={ctl.leftSeat} area="left" />
            <PlayerBadge ctl={ctl} lang={lang} seat={ctl.rightSeat} area="right" />

            <div class="trick-area">
              <div class="trick-table" aria-live="polite">
                {plays.length === 0 ? (
                  <div class="trick-empty">
                    <b>{phase === 'WAITING_DEAL' ? tr(lang, 'waitingDeal') : tr(lang, 'trickEmptyTitle')}</b>
                    <span>{tr(lang, 'trickEmptySub')}</span>
                  </div>
                ) : plays.map((play, i) => {
                  const card = resolveCard(play.card);
                  if (!card) return null;
                  const pts = ctl.pointsOf(card);
                  return (
                    <div class={`trick-card ${i === 0 ? 'led' : ''}`} key={`${card.id}-${i}`}>
                      {i === 0 && trick?.ledSuit && <span class="led-mark">{tr(lang, 'led')}</span>}
                      {pts > 0 && <span class="tc-pts">{pts}</span>}
                      <PlayingCard card={card} fourColor={ctl.fourColor} />
                      <span class="tc-owner">{roleWord(play.seat)}</span>
                    </div>
                  );
                })}
              </div>
              <div class="trick-meta">
                {trick?.ledSuit && <span class="tag">{tr(lang, 'led')}: {String(trick.ledSuit)}</span>}
                <span class="tag gold">{tr(lang, 'trickNo')} {trickNo} · {totalPoints} {tr(lang, 'pts')}</span>
                <span class="tag">{tr(lang, 'cardPts')} {h.teamCardPoints[0]}–{h.teamCardPoints[1]}</span>
                {trick?.winner != null && <span class="tag blue">{roleWord(trick.winner)} {tr(lang, 'pts')}</span>}
              </div>
              <div class="last-trick">
                <span class="lt-label">{tr(lang, 'lastTrick')}</span>
                {lastTrick && (lastTrick.plays?.length ?? 0) > 0 ? (
                  <>
                    <span class="lt-cards" aria-label={tr(lang, 'lastTrick')}>
                      {lastTrick.plays.map((p, i) => {
                        const c = resolveCard(p.card);
                        return c ? <MiniCard key={`${c.id}-${i}`} card={c} fourColor={ctl.fourColor} /> : null;
                      })}
                    </span>
                    <span class="lt-meta">{lastTrick.winner != null ? roleWord(lastTrick.winner) : ''} · {lastTrick.points ?? 0} {tr(lang, 'pts')}</span>
                  </>
                ) : <span class="lt-meta">{tr(lang, 'noLastTrick')}</span>}
              </div>
            </div>

            <PlayerBadge ctl={ctl} lang={lang} seat={ctl.mySeat} area="me" />
          </section>

          <section class="dock" aria-label={tr(lang, 'yourTurn')}>
            {renderDock()}
            <div class="dock-emotes" role="group" aria-label={tr(lang, 'emotes')}>
              {emotes.map((e) => (
                <button type="button" key={e.key} class="emote-btn wide" title={e.text} onClick={() => ctl.sendEmote(e.text)}>
                  {e.key === 'e_29' ? '29!' : e.key === 'e_good' ? (lang === 'bn' ? 'বাহ' : 'Nice') : e.key === 'e_oops' ? (lang === 'bn' ? 'ওহো' : 'Oops') : (lang === 'bn' ? 'চলো' : 'Go')}
                </button>
              ))}
            </div>
          </section>

          <section class="hand-tray" aria-label={tr(lang, 'cardsLeft')}>
            <span class="hand-label">{tr(lang, 'you')} · {ctl.sortedHand.length} {tr(lang, 'cardsLeft')}</span>
            <div class="hand-cards">
              {ctl.sortedHand.length === 0 ? (
                <span class="hand-empty">{tr(lang, 'hiddenHand')}</span>
              ) : ctl.sortedHand.map((card, i) => {
                const legal = isPlaying && ctl.isMyTurn && ctl.legalPlayableIds.has(card.id);
                const dim = isPlaying && ctl.isMyTurn && !legal;
                return (
                  <PlayingCard
                    key={card.id} card={card} fourColor={ctl.fourColor} playable={legal} dim={dim}
                    style={{ animationDelay: `${Math.min(i, 12) * 22}ms`, zIndex: i + 1 }}
                    onClick={legal ? () => ctl.playCard(card.id) : undefined}
                  />
                );
              })}
            </div>
          </section>
        </div>

        <aside class="log-col" aria-labelledby="log-title">
          <div class="log-head"><h2 id="log-title">{tr(lang, 'logTitle')}</h2><span>{ctl.eventLog.length} lines</span></div>
          <LogList ctl={ctl} lang={lang} />
          <div class="log-foot">
            <button type="button" class="btn sm" onClick={() => ctl.sendEmote(tr(lang, 'e_good'))}><Icon name="send" size={13} /> {tr(lang, 'cheer')}</button>
          </div>
        </aside>
      </div>

      {phase === 'HAND_OVER' && <HandOverSheet ctl={ctl} lang={lang} />}
      {phase === 'MATCH_OVER' && <MatchOverSheet ctl={ctl} lang={lang} />}
    </div>
  );
}

function WaitDock({ ctl, lang }: { ctl: Ctl; lang: Lang }) {
  const turn = ctl.view?.hand?.turnSeat;
  const name = turn != null ? (ctl.seats.find((s) => s.seat === turn)?.name || `${tr(lang, 'seat')} ${turn + 1}`) : '—';
  return (
    <>
      <div class="dock-title"><b>{tr(lang, 'dockWait')}</b><span>{tr(lang, 'dockWaitSub')}</span></div>
      <div class="dock-actions">
        <p class="dock-wait" style={{ margin: 0 }}><b>{name}</b> · {ctl.seats.find((s) => s.seat === turn)?.isBot ? tr(lang, 'botTag') : `${tr(lang, 'seat')} ${turn != null ? turn + 1 : ''}`}</p>
        {ctl.canDeclarePair && <button type="button" class="btn gold sm" onClick={() => ctl.declarePair()}><Icon name="spark" size={14} /> {tr(lang, 'declarePair')}</button>}
        {ctl.canRevealTrump && <button type="button" class="btn gold sm" onClick={() => ctl.revealTrump()}><Icon name="eye" size={14} /> {tr(lang, 'revealTrump')}</button>}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */
function VariantApp() {
  const ctl = useGameController();
  const lang: Lang = ctl.lang === 'bn' ? 'bn' : 'en';
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  if (ctl.screen === 'lobby') return <LobbyScreen ctl={ctl} lang={lang} />;
  if (ctl.screen === 'table') return <TableScreen ctl={ctl} lang={lang} />;
  return <HomeScreen ctl={ctl} lang={lang} />;
}

render(<VariantApp />, document.getElementById('app')!);
