import { render } from 'preact';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useGameController } from '@lab/shared/useGameController';
import './styles.css';

type Ctl = ReturnType<typeof useGameController>;
type SeatId = Ctl['mySeat'];
type Suit = 'S' | 'H' | 'D' | 'C';
type Lang = 'en' | 'bn';
type CardLike = { suit: Suit; rank: string };
type SeatLike = { seat: number; name: string; handle?: string; isBot: boolean; isHost: boolean; connected: boolean; avatarKey?: string };

const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
const AVATARS = ['sun', 'cat', 'koi', 'crane', 'fox', 'cup', 'pine', 'moon'] as const;
type AvatarKey = (typeof AVATARS)[number];

const SUIT_PATHS: Record<Suit, string> = {
  S: 'M12 2.2C9.5 6 3 10.3 3 14.5 3 17.2 5 19 7.4 19c1.8 0 3.4-.9 4.3-2.4-.1 2.1-.9 3.7-2.7 5.1h6c-1.8-1.4-2.6-3-2.7-5.1.9 1.5 2.5 2.4 4.3 2.4 2.4 0 4.4-1.8 4.4-4.5C21 10.3 14.5 6 12 2.2Z',
  H: 'M12 21s-7.5-4.7-9.4-9.2C1.2 8.4 3.4 4.5 7.4 4.5c2 0 3.6 1 4.6 2.5 1-1.5 2.6-2.5 4.6-2.5 4 0 6.2 3.9 4.8 7.3C19.5 16.3 12 21 12 21Z',
  D: 'M12 2c2.8 3.6 6 6.8 9.6 9.7-3.6 3-6.8 6.2-9.6 10-2.8-3.8-6-7-9.6-10C6 8.8 9.2 5.6 12 2Z',
  C: 'M12 2.5c-2 0-3.6 1.6-3.6 3.6 0 .8.3 1.5.7 2.1-.6-.4-1.3-.6-2.1-.6-2 0-3.6 1.6-3.6 3.6s1.6 3.6 3.6 3.6c1.2 0 2.3-.6 2.9-1.5-.2 2-1.2 3.7-3.1 5.2h10.4c-1.9-1.5-2.9-3.2-3.1-5.2.6.9 1.7 1.5 2.9 1.5 2 0 3.6-1.6 3.6-3.6s-1.6-3.6-3.6-3.6c-.8 0-1.5.2-2.1.6.4-.6.7-1.3.7-2.1 0-2-1.6-3.6-3.6-3.6Z',
};

const T = (lang: Lang, en: string, bn: string) => (lang === 'bn' ? bn : en);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

function hashKey(s: string | undefined | null): number {
  const str = String(s ?? '');
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}
function avatarFor(key: string | undefined | null): AvatarKey {
  if (key && (AVATARS as readonly string[]).includes(key)) return key as AvatarKey;
  return AVATARS[hashKey(key) % AVATARS.length];
}
function seatName(c: Ctl, seat: SeatId | null | undefined): string {
  if (seat === null || seat === undefined) return '—';
  const s = (c.seats as unknown as Array<SeatLike | null | undefined>)[seat as number];
  if (s?.name) return s.name;
  try { return c.seatLabel(seat); } catch { return `Seat ${Number(seat) + 1}`; }
}
function seatEntry(c: Ctl, seat: SeatId): SeatLike | null {
  return (c.seats as unknown as Array<SeatLike | null | undefined>)[seat as number] ?? null;
}
function who(c: Ctl, seat: SeatId | null | undefined, lang: Lang): string {
  if (seat === null || seat === undefined) return '—';
  if (seat === c.mySeat) return T(lang, 'You', 'আপনি');
  return seatName(c, seat);
}
function errorText(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return fallback;
}
function commonSeatValues(cur: unknown, guesses: string[]): string[] {
  const out: string[] = [];
  if (typeof cur === 'string') out.push(cur);
  for (const g of guesses) if (!out.includes(g)) out.push(g);
  return out;
}
function prettyValue(v: string): string {
  const map: Record<string, string> = { cw: 'Clockwise', ccw: 'Counter-clockwise', clockwise: 'Clockwise', counterclockwise: 'Counter-clockwise', counterClockwise: 'Counter-clockwise', 'counter-clockwise': 'Counter-clockwise' };
  if (map[v]) return map[v];
  return v.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/^./, (m) => m.toUpperCase());
}

/* ————— Icons: one authored stroke family ————— */
type IconName = 'bot' | 'globe' | 'wifi' | 'users' | 'arrow' | 'copy' | 'check' | 'lock' | 'unlock' | 'play' | 'x' | 'book' | 'volume' | 'volumeOff' | 'vibrate' | 'palette' | 'refresh' | 'leave' | 'send' | 'clock' | 'crown' | 'plus' | 'cards' | 'user' | 'spark' | 'chat';

const ICON_PATHS: Record<IconName, ComponentChildren> = {
  bot: <><rect x="5" y="8" width="14" height="11" rx="3" /><path d="M12 8V4.5M9.8 4.5h4.4M9 12.5h.01M15 12.5h.01M9 16c1.7.9 4.3.9 6 0" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9S9.4 5.5 12 3Z" /></>,
  wifi: <><path d="M3.5 9.2a13 13 0 0 1 17 0M6.7 12.6a8.4 8.4 0 0 1 10.6 0M9.8 16a4 4 0 0 1 4.4 0" /><circle cx="12" cy="19.2" r="1" fill="currentColor" stroke="none" /></>,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20c.4-3.5 2.6-5.6 6-5.6s5.6 2.1 6 5.6M16 5.2a3.2 3.2 0 0 1 0 6.1M17.5 14.7c2 .7 3.2 2.5 3.5 5.3" /></>,
  arrow: <><path d="M4 12h15M13 6l6 6-6 6" /></>,
  copy: <><rect x="8" y="8" width="11" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" /></>,
  check: <path d="m4 12.5 5 5L20 6.5" />,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.4" /><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9M12 14.6v2.2" /></>,
  unlock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.4" /><path d="M8 10.5V7.6a4 4 0 0 1 7.5-2" /></>,
  play: <path d="M7 4.8v14.4L19.4 12 7 4.8Z" fill="currentColor" stroke="none" />,
  x: <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />,
  book: <><path d="M4 5.2c2.8-.7 5.4-.3 8 1.2 2.6-1.5 5.2-1.9 8-1.2v13c-2.8-.7-5.4-.3-8 1.2-2.6-1.5-5.2-1.9-8-1.2v-13Z" /><path d="M12 6.4v13" /></>,
  volume: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5ZM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.2a8.2 8.2 0 0 1 0 11.6" /></>,
  volumeOff: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5ZM16 9.5l5 5M21 9.5l-5 5" /></>,
  vibrate: <><rect x="8" y="4" width="8" height="16" rx="2" /><path d="M4.5 8.5 3 12l1.5 3.5M19.5 8.5 21 12l-1.5 3.5M1.8 10.2.5 12l1.3 1.8M22.2 10.2 23.5 12l-1.3 1.8" /></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18h1.4a1.9 1.9 0 0 0 1.4-3.2 1.6 1.6 0 0 1 1.2-2.7H18a3 3 0 0 0 3-3A9.3 9.3 0 0 0 12 3Z" /><circle cx="7.7" cy="11.4" r="1" fill="currentColor" stroke="none" /><circle cx="10" cy="7.6" r="1" fill="currentColor" stroke="none" /><circle cx="14.7" cy="7.6" r="1" fill="currentColor" stroke="none" /></>,
  refresh: <><path d="M20 7.5V3.5M20 3.5h-4M20 3.5l-3.2 3.2A8 8 0 1 0 20 12" /></>,
  leave: <><path d="M10 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4M9.5 12h10.5M15.5 7.5 20 12l-4.5 4.5" /></>,
  send: <path d="M21 3 10 14M21 3l-6.5 18-4.5-7-7-4.5L21 3Z" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5.4l3.4 2" /></>,
  crown: <path d="M3.5 8 7 12l5-7 5 7 3.5-4-1.6 10.5H5.1L3.5 8Z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  cards: <><rect x="8" y="5" width="10" height="14" rx="2" transform="rotate(8 13 12)" /><rect x="5" y="5.5" width="10" height="14" rx="2" /></>,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.8 20c.5-3.8 3-6 7.2-6s6.7 2.2 7.2 6" /></>,
  spark: <path d="M12 2.5 14 9l6.5 2-6.5 2-2 6.5-2-6.5L3.5 11 10 9l2-6.5ZM19 3v4M17 5h4" />,
  chat: <path d="M4.5 5.5h15v11h-8L7 20v-3.5H4.5v-11Z" />,
};

function Icon({ name, class: cls = '' }: { name: IconName; class?: string }) {
  return (
    <svg class={`icon ${cls}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICON_PATHS[name]}
    </svg>
  );
}

function SuitIcon({ suit, class: cls = '' }: { suit: Suit; class?: string }) {
  return (
    <svg class={`suit-mark ${cls}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={SUIT_PATHS[suit]} fill="currentColor" />
    </svg>
  );
}

function SunSeal({ size = 36 }: { size?: number }) {
  return (
    <svg class="sun-seal" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="15.5" fill="#d99a4b" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return <line x1={20 + Math.cos(a) * 15.8} y1={20 + Math.sin(a) * 15.8} x2={20 + Math.cos(a) * 19.2} y2={20 + Math.sin(a) * 19.2} stroke="#d99a4b" strokeWidth="2.4" strokeLinecap="round" />;
      })}
      <circle cx="20" cy="20" r="5.4" fill="#21150e" />
      <circle cx="20" cy="20" r="1.7" fill="#f2e4c8" />
    </svg>
  );
}

function CardBack({ mini = false }: { mini?: boolean }) {
  return (
    <div class={`card-back ${mini ? 'is-mini' : ''}`} aria-hidden="true">
      <svg class="card-back-mark" viewBox="0 0 40 40" focusable="false">
        <circle cx="20" cy="20" r="6" fill="currentColor" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <line x1={20 + Math.cos(a) * 9} y1={20 + Math.sin(a) * 9} x2={20 + Math.cos(a) * 17} y2={20 + Math.sin(a) * 17} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />;
        })}
      </svg>
    </div>
  );
}

function Avatar({ k }: { k?: string | null }) {
  const key = avatarFor(k);
  const bg: Record<AvatarKey, string> = { sun: '#d99a4b', cat: '#e6c27a', koi: '#0d4738', crane: '#f2e4c8', fox: '#b23c1f', cup: '#e5d1ab', pine: '#155a47', moon: '#2c3c60' };
  let art: ComponentChildren = null;
  if (key === 'sun') art = <><circle cx="32" cy="32" r="11" fill="#21150e" /><circle cx="32" cy="32" r="4" fill="#f2e4c8" />{Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <line x1={32 + Math.cos(a) * 15} y1={32 + Math.sin(a) * 15} x2={32 + Math.cos(a) * 22} y2={32 + Math.sin(a) * 22} stroke="#21150e" strokeWidth="3.2" strokeLinecap="round" />; })}</>;
  else if (key === 'cat') art = <><path d="M16 26 13 12l13 8h12l13-8-3 14c1 15-8 23-16 23s-17-8-16-23Z" fill="#21150e" /><circle cx="24" cy="32" r="2.4" fill="#e6c27a" /><circle cx="40" cy="32" r="2.4" fill="#e6c27a" /><path d="M29 39c2 2 4 2 6 0" fill="none" stroke="#e6c27a" strokeWidth="2.4" strokeLinecap="round" /><path d="M10 36h8M10 41l8-2M54 36h-8M54 41l-8-2" stroke="#21150e" strokeWidth="2" strokeLinecap="round" /></>;
  else if (key === 'koi') art = <><path d="M10 34c10-14 28-16 40-4-10 14-28 16-40 4Z" fill="#f2e4c8" /><path d="M50 30l10-9v22l-10-9Z" fill="#d99a4b" /><circle cx="21" cy="31" r="2.2" fill="#0d4738" /><path d="M27 24c5 3 8 7 9 11" fill="none" stroke="#b23c1f" strokeWidth="3" strokeLinecap="round" /><circle cx="46" cy="13" r="3" fill="none" stroke="#f2e4c8" strokeWidth="2" /><circle cx="52" cy="9" r="1.6" fill="none" stroke="#f2e4c8" strokeWidth="2" /></>;
  else if (key === 'crane') art = <><circle cx="45" cy="18" r="9" fill="#b23c1f" /><path d="M17 45c8-5 13-13 18-23 2-4 7-6 11-4 3 2 3 6 0 8l-7 4c-1 8-6 14-14 18l-3 7-4-1 1-7-6-1 4-1Z" fill="#21150e" /><circle cx="44" cy="20" r="1.6" fill="#f2e4c8" /><path d="M19 45c-5 1-8 4-10 8M28 51l6 6" fill="none" stroke="#21150e" strokeWidth="2.4" strokeLinecap="round" /></>;
  else if (key === 'fox') art = <><path d="M12 15 26 23h12l14-8-3 21c-2 11-9 18-17 18s-15-7-17-18L12 15Z" fill="#f2e4c8" /><path d="M12 15 26 23l-2 12-9-8-3-12ZM52 15 38 23l2 12 9-8 3-12Z" fill="#21150e" /><circle cx="24" cy="36" r="2.4" fill="#21150e" /><circle cx="40" cy="36" r="2.4" fill="#21150e" /><path d="M32 41v5m-4 2c3 2 5 2 8 0" fill="none" stroke="#21150e" strokeWidth="2.4" strokeLinecap="round" /></>;
  else if (key === 'cup') art = <><path d="M14 25h31v11c0 9-6 15-15.5 15S14 45 14 36V25Z" fill="#21150e" /><path d="M45 29h5c6 0 7 10 0 11h-5" fill="none" stroke="#21150e" strokeWidth="4" /><path d="M11 54h38" stroke="#21150e" strokeWidth="3.4" strokeLinecap="round" /><path d="M24 20c-4-4 3-6 0-11M34 20c-4-4 3-6 0-11" fill="none" stroke="#b23c1f" strokeWidth="3" strokeLinecap="round" /></>;
  else if (key === 'pine') art = <><circle cx="48" cy="15" r="6" fill="#d99a4b" /><path d="M32 9 44 26H36l9 13H19l9-13h-8L32 9Z" fill="#f2e4c8" /><path d="M32 39 46 54H18l14-15Z" fill="#f2e4c8" /><rect x="29" y="52" width="6" height="6" fill="#d99a4b" /></>;
  else art = <><circle cx="30" cy="31" r="18" fill="#f2e4c8" /><circle cx="38" cy="27" r="16" fill="#2c3c60" /><path d="m46 11 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#d99a4b" /><circle cx="17" cy="45" r="2" fill="#d99a4b" /></>;
  return <svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false"><rect width="64" height="64" fill={bg[key]} />{art}</svg>;
}

function CardFace({ card, mini = false }: { card: CardLike; mini?: boolean }) {
  const court = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  return (
    <div class={`pcard ${mini ? 'is-mini' : ''} ${court ? 'is-court' : ''}`} data-suit={card.suit}>
      <span class="pcard-corner"><span class="pcard-rank">{card.rank}</span><SuitIcon suit={card.suit} class="pcard-suit" /></span>
      <span class="pcard-medallion"><SuitIcon suit={card.suit} /></span>
      <span class="pcard-corner br" aria-hidden="true"><span class="pcard-rank">{card.rank}</span><SuitIcon suit={card.suit} class="pcard-suit" /></span>
    </div>
  );
}

const AVATAR_LABELS: Record<AvatarKey, [string, string]> = {
  sun: ['Rising sun', 'উদীয়মান সূর্য'], cat: ['Café cat', 'ক্যাফে বিড়াল'], koi: ['Garden koi', 'বাগানের কোই'], crane: ['Paper crane', 'কাগজের সারস'],
  fox: ['Night fox', 'রাতের শিয়াল'], cup: ['House cup', 'ঘরের কাপ'], pine: ['Pine tree', 'দেবদারু'], moon: ['Quiet moon', 'নীরব চাঁদ'],
};

function HelpDialog({ open, onClose, lang }: { open: boolean; onClose: () => void; lang: Lang }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    document.body.classList.add('is-locked');
    const focusTimer = window.setTimeout(() => sheetRef.current?.querySelector<HTMLElement>('.help-close')?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key !== 'Tab' || !sheetRef.current) return;
      const items = Array.from(sheetRef.current.querySelectorAll<HTMLElement>('button, [href], input, select, [tabindex]:not([tabindex="-1"])')).filter((el) => !el.hasAttribute('disabled'));
      if (!items.length) return;
      const first = items[0]; const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(focusTimer); document.removeEventListener('keydown', onKey); document.body.classList.remove('is-locked'); prev?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!open) return null;
  const steps: Array<[string, string, string, string]> = [
    ['The table', 'টেবিল', 'Four players make two partnerships, with partners sitting opposite. Twenty-Nine is played with a 32-card deck; everyone gets eight cards. Bids climb from the minimum up to 28.', 'চারজন খেলোয়াড় দুই জুটিতে বসে, সঙ্গী থাকে বিপরীত দিকে। ৩২টি তাসের ডেকে প্রত্যেকে আটটি করে তাস পায়। বিড সর্বনিম্ন থেকে ২৮ পর্যন্ত ওঠে।'],
    ['The bid', 'বিড', 'Name a number of points you can take, then set the trump suit when you win the bid — or turn the seventh card if your table allows it. Pass, or raise the highest bid.', 'আপনি কত পয়েন্ট তুলতে পারবেন তা বলুন, বিড জিতলে ট্রাম্প স্যুট ঠিক করুন — ঘরের নিয়মে সপ্তম তাসও বেছে নেওয়া যায়। পাস করুন বা সর্বোচ্চ বিড বাড়ান।'],
    ['The play', 'খেলা', 'Follow the suit that was led. J counts 3 points, 9 counts 2, and A and 10 count 1 each. The highest card of the led suit takes the trick unless a trump is played.', 'যে স্যুটে লিড হয়েছে সেটিই অনুসরণ করুন। J = ৩ পয়েন্ট, 9 = ২, আর A ও 10 = ১। ট্রাম্প না পড়লে লিড স্যুটের সবচেয়ে বড় তাসই কৌশল জেতে।'],
    ['The score', 'স্কোর', 'The bidding side must reach its contract in card points. Make it and bank the target; go set and the defenders collect. First side to the match target wins the session.', 'বিডিং দলকে কার্ড পয়েন্টে নিজেদের লক্ষ্য ছুঁতে হবে। পারলে লক্ষ্য পূর্ণ হয়; না পারলে প্রতিপক্ষ পায়। আগে ম্যাচের লক্ষ্যে পৌঁছানো দল জেতে।'],
  ];
  return (
    <div class="overlay" role="presentation" onMouseDown={(e) => { if (e.currentTarget === e.target) onClose(); }}>
      <div class="help-sheet" role="dialog" aria-modal="true" aria-labelledby="help-title" ref={sheetRef} tabIndex={-1}>
        <div class="help-head">
          <h2 id="help-title" class="help-title">{T(lang, 'How to play Twenty-Nine', 'টুয়েন্টি-নাইন কীভাবে খেলবেন')}</h2>
          <button type="button" class="help-close" aria-label={T(lang, 'Close rules', 'নিয়ম বন্ধ করুন')} onClick={onClose}><Icon name="x" /></button>
        </div>
        <p class="help-lede">{T(lang, 'A trick-taking game for four chairs, two partnerships and a little nerve. Here is the short version before the first bid.', 'চারটি চেয়ার, দুই জুটি আর অল্প একটু সাহসের কৌশল-খেলা। প্রথম বিডের আগে ছোট করে নিয়মগুলো দেখে নিন।')}</p>
        <div class="help-suits" aria-hidden="true">{SUITS.map((s) => <span key={s} class="help-suit" data-suit={s}><SuitIcon suit={s} /></span>)}</div>
        <div class="help-steps">
          {steps.map(([enH, bnH, enP, bnP]) => (
            <div class="help-step" key={enH}>
              <h3>{T(lang, enH, bnH)}</h3>
              <p>{T(lang, enP, bnP)}</p>
            </div>
          ))}
        </div>
        <div class="help-foot">
          <span>{T(lang, 'House variations live in the lobby rules panel.', 'ঘরের নানা নিয়ম লবির রুলস প্যানেলে বদলাতে পারবেন।')}</span>
          <button type="button" class="btn btn-primary btn-sm" onClick={onClose}>{T(lang, 'Back to the room', 'ঘরে ফিরুন')}</button>
        </div>
      </div>
    </div>
  );
}

function HomeScreen({ c, onHelp }: { c: Ctl; onHelp: () => void }) {
  const lang = c.lang as Lang;
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [pickedAvatar, setPickedAvatar] = useState<AvatarKey | null>(null);
  useEffect(() => { if (!copied) return; const t = window.setTimeout(() => setCopied(false), 1800); return () => window.clearTimeout(t); }, [copied]);
  const hookAvatar = String(c.avatarKey ?? '');
  const activeAvatar: AvatarKey = pickedAvatar ?? ((AVATARS as readonly string[]).includes(hookAvatar) ? (hookAvatar as AvatarKey) : 'sun');

  const run = async (kind: string, fn: () => unknown) => {
    if (busy) return;
    setBusy(kind); setError('');
    try { await fn(); } catch (err) { setError(errorText(err, T(lang, 'Could not open the room. Please try again.', 'ঘর খোলা গেল না। আবার চেষ্টা করুন।'))); }
    finally { setBusy(null); }
  };
  const join = () => {
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) { setError(T(lang, 'Enter the room code from your host first.', 'আগে হোস্টের কাছ থেকে পাওয়া রুম কোড লিখুন।')); return; }
    void run('join', () => c.joinLobby(clean));
  };

  return (
    <div class={`home ${lang === 'bn' ? 'lang-bn' : ''}`}>
      <div class="home-wrap">
        <header class="masthead">
          <div class="brand" aria-label="Kissaten 29">
            <SunSeal size={38} />
            <span><span class="brand-word">Kissaten <b>29</b></span><span class="brand-sub">{T(lang, 'A listening room for cards', 'তাসের এক নিভৃত আসর')}</span></span>
          </div>
          <div class="masthead-actions">
            <button type="button" class="btn btn-secondary" onClick={onHelp}><Icon name="book" />{T(lang, 'How to play', 'খেলার নিয়ম')}</button>
          </div>
        </header>

        <div class="home-grid">
          <div class="home-left">
            <section class="hero" aria-labelledby="hero-title">
              <div class="hero-art" aria-hidden="true">
                <div class="vinyl"><div class="vinyl-label" /></div>
                <div class="sleeve">
                  <div class="sleeve-top"><span>Kissaten Records</span><span>Tokyo · 1974</span></div>
                  <div class="sleeve-29">29</div>
                  <div class="sleeve-mid">
                    <span class="sleeve-jp">喫茶二十九</span>
                    <svg class="sleeve-sun" viewBox="0 0 120 120" focusable="false">
                      <circle cx="60" cy="60" r="57" fill="#0d4738" />
                      <circle cx="60" cy="60" r="34" fill="#d99a4b" />
                      <circle cx="60" cy="60" r="46" fill="none" stroke="#f2e4c8" strokeWidth="1.4" opacity="0.7" />
                      <path d="M60 36v48M36 60h48M43 43l34 34M77 43 43 77" stroke="#f2e4c8" strokeWidth="1.4" opacity="0.65" />
                      <circle cx="60" cy="60" r="8" fill="#21150e" />
                      <circle cx="60" cy="60" r="2.4" fill="#f2e4c8" />
                    </svg>
                  </div>
                  <div class="sleeve-bottom"><span>Side A · Four chairs</span><span>33 RPM</span></div>
                </div>
              </div>
              <div class="hero-copy">
                <h1 id="hero-title" class="hero-title">{T(lang, 'Four chairs. One deck. ', 'চারটি চেয়ার। এক ডেক। ')}<em>{T(lang, 'Stay for the last trick.', 'শেষ কৌশলটা দেখে যান।')}</em></h1>
                <p class="hero-lede">{T(lang, 'Twenty-Nine played the slow way — warm cups, emerald baize, and a partner across the table. ', 'ধীরেসুস্থে টুয়েন্টি-নাইন — গরম কাপ, সবুজ বাইজ আর টেবিলের ওপাশে আপনার সঙ্গী। ')}<strong>{T(lang, 'No sign-up, no noise: just four seats and the next hand.', 'কোনো সাইন-আপ নেই, কলহ নেই: শুধু চারটি আসন আর পরের হাত।')}</strong></p>
                <div class="hero-actions">
                  <button type="button" class="btn btn-primary" disabled={busy !== null} onClick={() => void run('bots', () => c.startBotsMatch())}>
                    {busy === 'bots' ? <span class="spinner" aria-hidden="true" /> : <Icon name="play" />}{T(lang, 'Play with bots', 'বটদের সাথে খেলুন')}
                  </button>
                  <button type="button" class="btn btn-secondary" onClick={onHelp}><Icon name="book" />{T(lang, 'Read the table', 'নিয়ম পড়ুন')}</button>
                </div>
              </div>
            </section>

            <section class="friends" aria-labelledby="friends-title">
              <div class="friends-head">
                <h2 id="friends-title" class="friends-title">{T(lang, 'Regulars at the counter', 'কাউন্টারের নিয়মিত অতিথিরা')}</h2>
                <span class="friends-count">{c.friends.length} {T(lang, 'known', 'জন')}</span>
              </div>
              {c.friends.length === 0 ? (
                <p class="empty-note">{T(lang, 'No regulars here yet. Host a room and share the code — the people you play with will show up here.', 'এখনো কোনো নিয়মিত অতিথি নেই। ঘর খুলে কোড শেয়ার করুন — যাদের সাথে খেলবেন তারা এখানে দেখা দেবেন।')}</p>
              ) : (
                <ul class="friends-list">
                  {c.friends.map((f) => (
                    <li class="friend" key={f.id} data-status={f.status}>
                      <span class="friend-avatar"><Avatar k={f.id} /></span>
                      <span class="friend-info"><span class="friend-name">{f.name}</span><span class="friend-status"><span class="status-dot" aria-hidden="true" />{f.status === 'online' ? T(lang, 'Online', 'অনলাইন') : f.status === 'in_game' ? T(lang, 'In a game', 'খেলায় ব্যস্ত') : T(lang, 'Away', 'অনুপস্থিত')}</span></span>
                      <span class="friend-rating" title={T(lang, 'Rating', 'রেটিং')}>{typeof f.rating === 'number' ? Math.round(f.rating) : f.rating}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section class="console paper" aria-labelledby="seat-title">
            <div class="console-head">
              <h2 id="seat-title" class="console-title">{T(lang, 'Take a seat', 'আসন নিন')}</h2>
              <p class="console-sub">{T(lang, 'Tell the room what to call you, then pick how you want to play.', 'ঘরকে আপনার নাম বলুন, তারপর খেলার ধরন বেছে নিন।')}</p>
            </div>
            <label class="field-label" for="nickname">{T(lang, 'Nickname', 'ডাকনাম')}</label>
            <div class="nick-row">
              <div class="avatar-preview" aria-hidden="true"><Avatar k={activeAvatar} /></div>
              <input id="nickname" class="input" type="text" maxLength={16} autoComplete="nickname" placeholder={T(lang, 'e.g. Rupa', 'যেমন: রূপা')} value={c.nickname} onInput={(e) => c.setNickname((e.currentTarget as HTMLInputElement).value)} />
            </div>
            <div class="avatar-grid" role="radiogroup" aria-label={T(lang, 'Choose a table seal', 'টেবিলের সিল বাছুন')}>
              {AVATARS.map((k) => (
                <button key={k} type="button" class="avatar-opt" role="radio" aria-checked={activeAvatar === k} aria-label={T(lang, AVATAR_LABELS[k][0], AVATAR_LABELS[k][1])} title={T(lang, AVATAR_LABELS[k][0], AVATAR_LABELS[k][1])} onClick={() => { setPickedAvatar(k); c.setAvatarKey(k as unknown as Parameters<Ctl['setAvatarKey']>[0]); }}><Avatar k={k} /></button>
              ))}
            </div>

            <div class="action-group">
              <button type="button" class="btn btn-primary btn-block" disabled={busy !== null} onClick={() => void run('bots', () => c.startBotsMatch())}>
                {busy === 'bots' ? <span class="spinner" aria-hidden="true" /> : <Icon name="bot" />}{T(lang, 'Play with bots', 'বটদের সাথে খেলুন')}
              </button>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary" disabled={busy !== null} onClick={() => void run('online', () => c.createLobby('online'))}>
                  {busy === 'online' ? <span class="spinner" aria-hidden="true" /> : <Icon name="globe" />}{T(lang, 'Host online', 'অনলাইনে ঘর খুলুন')}
                </button>
                <button type="button" class="btn btn-secondary" disabled={busy !== null} onClick={() => void run('lan', () => c.createLobby('lan'))}>
                  {busy === 'lan' ? <span class="spinner" aria-hidden="true" /> : <Icon name="wifi" />}{T(lang, 'Host local Wi-Fi', 'লোকাল ওয়াই-ফাই')}
                </button>
              </div>
              <div class="join-row">
                <label class="sr-only" for="room-code">{T(lang, 'Room code', 'রুম কোড')}</label>
                <input id="room-code" class="input" type="text" maxLength={12} autoComplete="off" placeholder={T(lang, 'Room code', 'রুম কোড')} value={code} onInput={(e) => { setCode((e.currentTarget as HTMLInputElement).value.toUpperCase()); if (error) setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') join(); }} />
                <button type="button" class="btn btn-accent" disabled={busy !== null} onClick={join}>
                  {busy === 'join' ? <span class="spinner" aria-hidden="true" /> : <Icon name="arrow" />}{T(lang, 'Join', 'ঢুকুন')}
                </button>
              </div>
            </div>
            {error && <p class="error-note" role="alert">{error}</p>}
            {busy === 'online' || busy === 'lan' ? <p class="status-note" role="status">{T(lang, 'Opening the room and setting the table…', 'ঘর খুলে টেবিল সাজানো হচ্ছে…')}</p> : null}
            {busy === 'join' ? <p class="status-note" role="status">{T(lang, 'Knocking on the door…', 'দরজায় টোকা দিচ্ছি…')}</p> : null}

            <div class="settings">
              <div class="settings-head"><h3 class="settings-title">{T(lang, 'House settings', 'ঘরের সেটিংস')}</h3></div>
              <div class="settings-grid">
                <div class="setting-row">
                  <span>{T(lang, 'Language', 'ভাষা')}</span>
                  <div class="seg" role="group" aria-label={T(lang, 'Language', 'ভাষা')}>
                    <button type="button" class="seg-btn" aria-pressed={lang === 'en'} onClick={() => { if (lang !== 'en') c.toggleLang(); }}>EN</button>
                    <button type="button" class="seg-btn" aria-pressed={lang === 'bn'} onClick={() => { if (lang !== 'bn') c.toggleLang(); }}>বাংলা</button>
                  </div>
                </div>
                <div class="setting-row">
                  <span>{T(lang, 'Sound', 'শব্দ')}</span>
                  <button type="button" class="switch" role="switch" aria-checked={c.soundOn} aria-label={T(lang, 'Sound', 'শব্দ')} onClick={c.toggleSound} />
                </div>
                <div class="setting-row">
                  <span>{T(lang, 'Vibrate', 'কম্পন')}</span>
                  <button type="button" class="switch" role="switch" aria-checked={c.vibrateOn} aria-label={T(lang, 'Vibrate', 'কম্পন')} onClick={c.toggleVibrate} />
                </div>
                <div class="setting-row">
                  <span>{T(lang, 'Four-colour deck', 'চার রঙের ডেক')}</span>
                  <button type="button" class="switch" role="switch" aria-checked={c.fourColor} aria-label={T(lang, 'Four-colour deck', 'চার রঙের ডেক')} onClick={c.toggleFourColor} />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

type RuleKey = keyof Ctl['rules'];
type RuleDef = { key: RuleKey; en: string; bn: string; kind: 'bool' | 'number' | 'select'; options?: number[]; guesses?: string[] };

const RULE_DEFS: RuleDef[] = [
  { key: 'direction', en: 'Turn order', bn: 'পালার ক্রম', kind: 'select', guesses: ['clockwise', 'counterclockwise'] },
  { key: 'minBid', en: 'Minimum bid', bn: 'সর্বনিম্ন বিড', kind: 'number', options: [15, 16, 17, 18, 19, 20] },
  { key: 'lastTrickBonus', en: 'Last-trick bonus', bn: 'শেষ কৌশলে বোনাস', kind: 'bool' },
  { key: 'allPassAction', en: 'If everyone passes', bn: 'সবাই পাস করলে', kind: 'select', guesses: ['redeal', 'dealerBids', 'forcedBid', 'pass'] },
  { key: 'redealZeroPointInitialHand', en: 'Redeal a zero-point hand', bn: 'শূন্য-পয়েন্ট হাতে পুনর্বিলি', kind: 'bool' },
  { key: 'redealFourJacks', en: 'Redeal four jacks', bn: 'চার জ্যাক হলে পুনর্বিলি', kind: 'bool' },
  { key: 'redealBidderNoTrump', en: 'Redeal if bidder has no trump', bn: 'বিডারের ট্রাম্প না থাকলে পুনর্বিলি', kind: 'bool' },
  { key: 'mustRevealWhenVoid', en: 'Reveal trump when void', bn: 'স্যুট শেষ হলে ট্রাম্প দেখান', kind: 'bool' },
  { key: 'mustOvertrump', en: 'Must overtake with trump', bn: 'ট্রাম্প দিয়ে ওভারট্রাম্প বাধ্যতামূলক', kind: 'bool' },
  { key: 'allowSeventhCardTrump', en: 'Seventh-card trump', bn: 'সপ্তম তাসে ট্রাম্প', kind: 'bool' },
  { key: 'allowSingleHand', en: 'Allow single hand', bn: 'সিঙ্গেল হ্যান্ড চালু', kind: 'bool' },
  { key: 'pairTiming', en: 'Pair-call timing', bn: 'পেয়ার ঘোষণার সময়', kind: 'select', guesses: ['beforePlay', 'afterTrump', 'anytime', 'beforeFirstTrick'] },
  { key: 'autoDoubleHighBid', en: 'Auto-double a high bid', bn: 'উচ্চ বিডে স্বয়ংক্রিয় ডাবল', kind: 'bool' },
  { key: 'allowDoubleRedouble', en: 'Doubles & redoubles', bn: 'ডাবল ও রিডাবল', kind: 'bool' },
  { key: 'turnTimerSeconds', en: 'Turn timer', bn: 'পালার সময়', kind: 'number', options: [0, 15, 20, 30, 45, 60] },
  { key: 'voiceAllowed', en: 'Voice at the table', bn: 'টেবিলে ভয়েস', kind: 'bool' },
  { key: 'matchTargetScore', en: 'Match target', bn: 'ম্যাচের লক্ষ্য', kind: 'number', options: [50, 100, 150, 200, 300] },
];

const RULE_ENUM_LABELS: Record<string, [string, string]> = {
  cw: ['Clockwise', 'ঘড়ির কাঁটার দিকে'], clockwise: ['Clockwise', 'ঘড়ির কাঁটার দিকে'], ccw: ['Counter-clockwise', 'ঘড়ির কাঁটার বিপরীতে'], counterclockwise: ['Counter-clockwise', 'ঘড়ির কাঁটার বিপরীতে'], 'counter-clockwise': ['Counter-clockwise', 'ঘড়ির কাঁটার বিপরীতে'],
  redeal: ['Redeal the cards', 'আবার তাস বিলি'], dealerBids: ['Dealer must bid', 'ডিলারকে বিড করতে হবে'], forcedBid: ['Forced minimum bid', 'বাধ্যতামূলক সর্বনিম্ন বিড'], pass: ['Pass the deal on', 'পরের হাতে যাক'],
  beforePlay: ['Before first play', 'প্রথম খেলার আগে'], afterTrump: ['After trump is set', 'ট্রাম্প ঠিক হওয়ার পর'], anytime: ['Any time', 'যখন খুশি'], beforeFirstTrick: ['Before first trick', 'প্রথম কৌশলের আগে'],
};

function ruleOptionLabel(v: string, lang: Lang): string {
  const known = RULE_ENUM_LABELS[v];
  return known ? T(lang, known[0], known[1]) : prettyValue(v);
}
function ruleNumberLabel(key: RuleKey, v: number, lang: Lang): string {
  if (key === 'turnTimerSeconds') return v <= 0 ? T(lang, 'Off', 'বন্ধ') : `${v}s`;
  if (key === 'matchTargetScore') return `${v} ${T(lang, 'pts', 'পয়েন্ট')}`;
  return String(v);
}

function RuleRow({ c, def, lang }: { c: Ctl; def: RuleDef; lang: Lang }) {
  const raw = c.rules[def.key] as unknown;
  const label = T(lang, def.en, def.bn);
  const update = (value: unknown) => c.updateRules({ [def.key]: value } as Partial<Ctl['rules']>);
  const controlId = `rule-${String(def.key)}`;

  if (def.kind === 'bool') {
    return (
      <div class="rule-row">
        <label class="rule-label" for={controlId}>{label}</label>
        <div class="rule-control">
          <button id={controlId} type="button" class="switch" role="switch" aria-checked={Boolean(raw)} aria-label={label} onClick={() => update(!raw)} />
        </div>
      </div>
    );
  }
  if (def.kind === 'number') {
    const cur = Number(raw);
    const opts = Array.from(new Set([...(def.options ?? []), cur])).sort((a, b) => a - b);
    return (
      <div class="rule-row">
        <label class="rule-label" for={controlId}>{label}</label>
        <div class="rule-control">
          <select id={controlId} class="rule-select" style={{ width: '112px' }} value={String(cur)} onChange={(e) => update(Number((e.currentTarget as HTMLSelectElement).value))}>
            {opts.map((n) => <option key={n} value={String(n)}>{ruleNumberLabel(def.key, n, lang)}</option>)}
          </select>
        </div>
      </div>
    );
  }
  const cur = typeof raw === 'string' ? raw : '';
  const vals = commonSeatValues(cur, def.guesses ?? []);
  return (
    <div class="rule-row is-stacked">
      <label class="rule-label" for={controlId}>{label}</label>
      <div class="rule-control">
        <select id={controlId} class="rule-select" value={cur} onChange={(e) => update((e.currentTarget as HTMLSelectElement).value)}>
          {vals.map((v) => <option key={v} value={v}>{ruleOptionLabel(v, lang)}</option>)}
        </select>
      </div>
    </div>
  );
}

function LobbyScreen({ c, onHelp }: { c: Ctl; onHelp: () => void }) {
  const lang = c.lang as Lang;
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = window.setTimeout(() => setCopied(false), 1800); return () => window.clearTimeout(t); }, [copied]);

  const allSeats = [0, 1, 2, 3] as SeatId[];
  const mySeat = c.mySeat;
  const me = seatEntry(c, mySeat);
  const amHost = Boolean(me?.isHost);
  const occupied = allSeats.filter((s) => seatEntry(c, s)).length;
  const allSeated = occupied >= 4;
  const positions: Array<[string, SeatId]> = [['pos-north', c.partnerSeat as SeatId], ['pos-west', c.leftSeat as SeatId], ['pos-east', c.rightSeat as SeatId], ['pos-south', mySeat]];
  const code = c.roomCode ?? '—';
  const fallbackErr = T(lang, 'That seat did not move. Please try again.', 'আসনটি বদলায়নি। আবার চেষ্টা করুন।');

  const run = async (kind: string, fn: () => unknown) => {
    if (busy) return;
    setBusy(kind); setError('');
    try { await fn(); } catch (err) { setError(errorText(err, fallbackErr)); }
    finally { setBusy(null); }
  };
  const copyCode = async () => {
    if (!c.roomCode) return;
    try {
      await navigator.clipboard.writeText(c.roomCode);
      setCopied(true); setError('');
    } catch { setError(T(lang, 'The clipboard is blocked here. Select the code and copy it by hand.', 'এখানে ক্লিপবোর্ড বন্ধ। কোডটি বেছে নিয়ে হাতে কপি করুন।')); }
  };
  const startNote = !amHost
    ? T(lang, 'Only the host can start the match.', 'শুধু হোস্ট ম্যাচ শুরু করতে পারবেন।')
    : !allSeated
      ? T(lang, `Waiting for ${4 - occupied} more to sit down.`, `আরও ${4 - occupied} জনের আসার অপেক্ষা।`)
      : T(lang, 'All four chairs are taken. Deal when you are ready.', 'চারটি চেয়ারই ভরা। তৈরি হলে তাস বিলি করুন।');
  const startBusy = busy === 'start';

  return (
    <div class={`page lobby ${lang === 'bn' ? 'lang-bn' : ''}`}>
      <div class="lobby-wrap">
        <header class="lobby-top">
          <div class="lobby-top-left">
            <div class="brand" aria-label="Kissaten 29">
              <SunSeal size={36} />
              <span><span class="brand-word">Kissaten <b>29</b></span><span class="brand-sub">{T(lang, c.mode === 'lan' ? 'Local Wi-Fi room' : 'Online listening room', c.mode === 'lan' ? 'লোকাল ওয়াই-ফাই ঘর' : 'অনলাইন আসর')}</span></span>
            </div>
            <div class="room-pill">
              <span class="room-pill-label">{T(lang, 'Room', 'ঘর')}</span>
              <span class="room-code" aria-label={`${T(lang, 'Room code', 'রুম কোড')} ${code}`}>{code}</span>
            </div>
          </div>
          <div class="lobby-top-actions">
            <button type="button" class="btn btn-secondary btn-sm" onClick={() => void copyCode()} disabled={!c.roomCode}><Icon name={copied ? 'check' : 'copy'} />{copied ? T(lang, 'Copied', 'কপি হয়েছে') : T(lang, 'Copy code', 'কোড কপি')}</button>
            <button type="button" class="btn btn-secondary btn-sm" aria-pressed={c.locked} onClick={() => c.setLocked(!c.locked)}><Icon name={c.locked ? 'lock' : 'unlock'} />{c.locked ? T(lang, 'Locked', 'লক করা') : T(lang, 'Open', 'খোলা')}</button>
            <button type="button" class="btn btn-secondary btn-sm" onClick={onHelp}><Icon name="book" />{T(lang, 'Rules', 'নিয়ম')}</button>
            <button type="button" class="btn btn-secondary btn-sm" onClick={() => c.leaveToHome()}><Icon name="leave" />{T(lang, 'Leave', 'বেরিয়ে যান')}</button>
          </div>
        </header>

        <div class="lobby-grid">
          <div class="lobby-main">
            <div class="lobby-heading">
              <h1>{T(lang, 'Pull up a chair', 'একটি চেয়ার টেনে নিন')}</h1>
              <p>{T(lang, 'Pick a seat around the table or wait for your friends. The host deals when all four chairs are taken.', 'টেবিলের চারপাশে একটি আসন বেছে নিন বা বন্ধুদের অপেক্ষা করুন। চারটি চেয়ার ভরে গেলে হোস্ট তাস বিলি করবেন।')}</p>
            </div>

            <div class="lobby-table">
              <div class="lobby-felt">
                {positions.map(([pos, seat]) => {
                  const p = seatEntry(c, seat);
                  const isMe = seat === mySeat;
                  const isPartner = seat === (c.partnerSeat as SeatId);
                  const seatBusy = busy === `seat-${Number(seat)}`;
                  if (!p) {
                    const aria = `${T(lang, 'Empty chair', 'খালি চেয়ার')}. ${T(lang, 'Sit here', 'এখানে বসুন')}.`;
                    return (
                      <button key={pos} type="button" class={`lobby-seat ${pos} is-empty`} onClick={() => void run(`seat-${Number(seat)}`, () => c.moveToSeat(seat))} disabled={busy !== null} aria-label={aria}>
                        <span class="seat-plus">{seatBusy ? <span class="spinner" aria-hidden="true" /> : <Icon name="plus" />}</span>
                        <span class="ls-body"><span class="ls-name">{T(lang, 'Empty chair', 'খালি চেয়ার')}</span><span class="ls-meta">{T(lang, 'Sit here', 'এখানে বসুন')}</span></span>
                      </button>
                    );
                  }
                  const name = p.name || seatName(c, seat);
                  const role = isMe ? T(lang, 'You', 'আপনি') : isPartner ? T(lang, 'Partner', 'সঙ্গী') : T(lang, 'Opponent', 'প্রতিপক্ষ');
                  const presence = p.isBot ? T(lang, 'Bot', 'বট') : p.connected ? T(lang, 'Here', 'উপস্থিত') : T(lang, 'Away', 'অনুপস্থিত');
                  const aria = isMe ? `${name}. ${T(lang, 'Your seat', 'আপনার আসন')}.` : `${name}. ${T(lang, 'Move here', 'এখানে আসুন')}.`;
                  return (
                    <button key={pos} type="button" class={`lobby-seat ${pos} is-filled ${isMe ? 'is-me' : ''}`} onClick={() => void run(`seat-${Number(seat)}`, () => c.moveToSeat(seat))} disabled={isMe || busy !== null} aria-label={aria} aria-current={isMe ? 'true' : undefined}>
                      <span class="ls-avatar"><Avatar k={p.avatarKey} /></span>
                      <span class="ls-body">
                        <span class="ls-name">{name}</span>
                        <span class="ls-meta"><strong>{role}</strong> · {presence}</span>
                        <span class="ls-tags">
                          {isMe && <span class="ls-tag">{T(lang, 'You', 'আপনি')}</span>}
                          {p.isHost && <span class="ls-tag"><Icon name="crown" />{T(lang, 'Host', 'হোস্ট')}</span>}
                          {p.isBot && <span class="ls-tag"><Icon name="bot" />{T(lang, 'Bot', 'বট')}</span>}
                        </span>
                      </span>
                    </button>
                  );
                })}
                <div class="lobby-center" aria-hidden="true">
                  <span class="lobby-center-num">29</span>
                  <span class="lobby-center-meta">{occupied}/4 {T(lang, 'seated', 'আসনে')} · {c.locked ? T(lang, 'locked', 'লক') : T(lang, 'open', 'খোলা')}</span>
                </div>
              </div>
            </div>

            <div class="lobby-note" role="status">
              {c.locked
                ? <span><strong>{T(lang, 'The door is locked.', 'দরজা লক করা।')}</strong> {T(lang, 'New players cannot walk in until the host opens the table again.', 'হোস্ট আবার খুলে না দিলে নতুন কেউ ঢুকতে পারবে না।')}</span>
                : <span><strong>{T(lang, 'The table is open.', 'টেবিল খোলা।')}</strong> {T(lang, 'Share the room code, or tap any free chair to change seats.', 'রুম কোডটি শেয়ার করুন, বা খালি চেয়ারে ট্যাপ করে আসন বদলান।')}</span>}
              {error && <p class="error-note" role="alert">{error}</p>}
            </div>
          </div>

          <aside class="lobby-rail" aria-label={T(lang, 'Start match and table rules', 'খেলা শুরু ও টেবিলের নিয়ম')}>
            <section class="paper lobby-start" aria-labelledby="start-title">
              <div class="rules-head">
                <h2 id="start-title" class="panel-title">{T(lang, 'Deal the first hand', 'প্রথম হাত বিলি করুন')}</h2>
                <span class="rules-hint">{occupied}/4</span>
              </div>
              <button type="button" class="btn btn-primary btn-block" disabled={!amHost || !allSeated || busy !== null} onClick={() => void run('start', () => c.startMatchFromLobby())}>
                {startBusy ? <span class="spinner" aria-hidden="true" /> : <Icon name="cards" />}{T(lang, 'Start match', 'খেলা শুরু করুন')}
              </button>
              <p class="lobby-start-note">{startNote}</p>
            </section>

            <section class="paper rules-panel" aria-labelledby="rules-title">
              <div class="rules-head">
                <h2 id="rules-title" class="panel-title">{T(lang, 'Table rules', 'টেবিলের নিয়ম')}</h2>
                <span class="rules-hint">{T(lang, 'Tap to adjust', 'বদলাতে ট্যাপ করুন')}</span>
              </div>
              <div class="rules-scroll">
                {RULE_DEFS.map((def) => <RuleRow key={String(def.key)} c={c} def={def} lang={lang} />)}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

const SUIT_LABELS: Record<Suit, [string, string]> = { S: ['Spades', 'স্পেড'], H: ['Hearts', 'হার্ট'], D: ['Diamonds', 'ডায়মন্ড'], C: ['Clubs', 'ক্লাব'] };
const EMOTES: Record<Lang, string[]> = {
  en: ['Lovely hand', 'Your lead', 'One more cup', 'Hold steady', 'Pass the sugar', 'Well played'],
  bn: ['দারুণ হাত', 'আপনার লিড', 'আরেক কাপ চা', 'সাহস রাখুন', 'চিনি এগিয়ে দিন', 'বেশ খেলেছেন'],
};

type HandView = NonNullable<Ctl['view']>['hand'];
type TrickView = { index?: number; leader?: SeatId; ledSuit?: Suit | null; plays?: Array<{ seat: SeatId; card: CardLike }>; winner?: SeatId | null; points?: number };
type OutcomeLite = { type?: string; reason?: string; effectiveTarget?: number; bidderPoints?: number; defenderPoints?: number; madeContract?: boolean; gamePointsDelta?: unknown; isSingleHand?: boolean } | null | undefined;

function cssVars(vars: Record<string, string | number>): never { return vars as never; }
function isLegal(c: Ctl, id: string): boolean {
  const set = c.legalPlayableIds as unknown as { has?: (x: string) => boolean; includes?: (x: string) => boolean } | null | undefined;
  if (!set) return false;
  if (typeof set.has === 'function') return set.has(id);
  if (typeof set.includes === 'function') return set.includes(id);
  return false;
}
function sendRaw(c: Ctl, type: string) {
  try { (c.dispatch as unknown as (action: { type: string; seat: SeatId }) => void)({ type, seat: c.mySeat }); }
  catch (err) { console.warn(`[Kissaten 29] Table action ${type} was not accepted`, err); }
}
function formatDelta(v: unknown): string {
  if (typeof v === 'number') return v > 0 ? `+${v}` : String(v);
  if (Array.isArray(v)) return v.map((x) => (Number(x) > 0 ? `+${x}` : String(x))).join(' / ');
  if (v === null || v === undefined) return '—';
  return String(v);
}

function VuMeter({ seconds, total, active, turnKey, lang }: { seconds: number; total: number; active: boolean; turnKey: string | number; lang: Lang }) {
  const safeTotal = total > 0 ? total : 1;
  const ratio = total > 0 ? clamp(seconds / safeTotal, 0, 1) : 0;
  const angle = -48 + ratio * 96;
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const deg = -48 + i * 9.6;
    const r = (deg * Math.PI) / 180;
    const x1 = 62 + Math.sin(r) * 27; const y1 = 46 - Math.cos(r) * 27;
    const x2 = 62 + Math.sin(r) * 33; const y2 = 46 - Math.cos(r) * 33;
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i >= 8 ? '#a8351c' : '#3a2418'} strokeWidth={i === 8 || i === 10 ? 2.2 : 1.4} strokeLinecap="round" />;
  });
  const label = T(lang, `${seconds} seconds left${active ? ', your turn' : ''}`, `${seconds} সেকেন্ড বাকি${active ? ', আপনার পালা' : ''}`);
  return (
    <div class={`vu-meter ${active ? 'is-active' : ''}`} role="img" aria-label={label} title={label}>
      <svg viewBox="0 0 124 62" aria-hidden="true" focusable="false">
        <rect x="1" y="1" width="122" height="60" rx="12" fill="#f2e4c8" stroke="#3a2418" strokeWidth="2" />
        <rect x="5" y="5" width="114" height="52" rx="8.5" fill="none" stroke="#b23c1f" strokeOpacity="0.28" strokeWidth="1" />
        <path d="M 32.1 21.6 A 38 38 0 0 1 91.9 21.6" fill="none" stroke="#3a2418" strokeWidth="1.8" strokeLinecap="round" />
        {ticks}
        <text x="17" y="16" fill="#5a4131" fontSize="5.6" fontFamily="IBM Plex Mono, monospace" fontWeight="600">0</text>
        <text x="101" y="16" fill="#5a4131" fontSize="5.6" fontFamily="IBM Plex Mono, monospace" fontWeight="600">10</text>
        <g key={String(turnKey)} class="vu-needle" style={cssVars({ '--vu-angle': `${angle}deg` })}>
          <line x1="62" y1="47" x2="62" y2="17" stroke="#a8351c" strokeWidth="2" strokeLinecap="round" />
        </g>
        <circle cx="62" cy="47" r="4.2" fill="#3a2418" />
        <circle cx="62" cy="47" r="1.6" fill="#d99a4b" />
      </svg>
      <div class="vu-readout" aria-hidden="true"><strong>{seconds}</strong><span>{active ? T(lang, 'YOUR TURN', 'আপনার পালা') : T(lang, 'SEC', 'সেকেন্ড')}</span></div>
    </div>
  );
}

function TrumpBadge({ hand, lang }: { hand: HandView; lang: Lang }) {
  const raw = hand.visibleTrumpSuit as unknown;
  const suit = typeof raw === 'string' && (SUITS as string[]).includes(raw) ? (raw as Suit) : null;
  let label: string;
  if (suit) { label = hand.trumpRevealed ? T(lang, 'Trump revealed', 'ট্রাম্প উন্মোচিত') : T(lang, 'Trump', 'ট্রাম্প'); }
  else if (hand.isSeventhCardTrump) { label = T(lang, '7th-card trump', 'সপ্তম তাস ট্রাম্প'); }
  else { label = T(lang, 'No trump yet', 'ট্রাম্প এখনো নয়'); }
  return (
    <span class={`fact is-trump ${suit ? '' : 'is-hidden'}`} title={label}>
      {suit ? <SuitIcon suit={suit} /> : <Icon name="cards" />}<b>{label}</b>
    </span>
  );
}

function FeltSeat({ c, seat, pos, lang, hand }: { c: Ctl; seat: SeatId; pos: 'north' | 'south' | 'west' | 'east'; lang: Lang; hand: HandView }) {
  const p = seatEntry(c, seat);
  const isMe = seat === c.mySeat;
  const partner = seat === (c.partnerSeat as SeatId);
  const turn = hand.turnSeat === seat;
  const count = hand.cardCounts?.[Number(seat)] ?? 0;
  const highest = hand.highestBidder === seat && hand.highestBid != null;
  const speech = c.activeSpeech?.[seat];
  const role = isMe ? T(lang, 'You', 'আপনি') : partner ? T(lang, 'Partner', 'সঙ্গী') : T(lang, 'Rival', 'প্রতিপক্ষ');
  const name = p?.name || seatName(c, seat);
  const aria = `${name}, ${role}, ${count} ${T(lang, 'cards', 'তাস')}${turn ? `, ${T(lang, 'their turn', 'পালা এখন')}` : ''}`;
  return (
    <div class={`seat seat-${pos} ${turn ? 'is-turn' : ''} ${isMe ? 'is-me' : ''} ${partner ? 'is-partner' : ''}`} aria-label={aria}>
      <span class="seat-avatar"><Avatar k={p?.avatarKey} /></span>
      <span class="seat-info">
        <span class="seat-name">{name}</span>
        <span class="seat-meta" title={role}>
          {highest && <Icon name="crown" class="crown" />}
          {role} · {count} {T(lang, 'cards', 'তাস')}
        </span>
      </span>
      {speech && <span class="seat-speech">{speech}</span>}
    </div>
  );
}

function TrickArena({ c, hand, lang }: { c: Ctl; hand: HandView; lang: Lang }) {
  const cur = hand.currentTrick as unknown as TrickView | null | undefined;
  const plays = cur?.plays ?? [];
  const phase = hand.phase;
  const posOf = (seat: SeatId): 'north' | 'south' | 'west' | 'east' => seat === c.mySeat ? 'south' : seat === (c.partnerSeat as SeatId) ? 'north' : seat === (c.leftSeat as SeatId) ? 'west' : 'east';
  const turnName = who(c, hand.turnSeat, lang);
  let emptyText: string;
  if (phase === 'PLAYING') emptyText = c.isMyTurn ? T(lang, 'Your lead. The felt is open.', 'আপনার লিড। মাঠ ফাঁকা।') : `${turnName} ${T(lang, 'is choosing a lead.', 'লিড বাছছেন।')}`;
  else if (phase === 'BIDDING') emptyText = T(lang, 'The first trick waits for the bid.', 'প্রথম কৌশল বিডের অপেক্ষায়।');
  else if (phase === 'CHOOSE_TRUMP' || phase === 'DOUBLE_REDOUBLE') emptyText = T(lang, 'The first trick waits for the call.', 'প্রথম কৌশল ডাকের অপেক্ষায়।');
  else if (phase === 'HAND_OVER' || phase === 'MATCH_OVER') emptyText = T(lang, 'The cards are gathered.', 'তাস গোছানো হয়েছে।');
  else emptyText = T(lang, 'The table is being set.', 'টেবিল সাজানো হচ্ছে।');
  return (
    <div class="arena" aria-live="polite" aria-label={T(lang, 'Trick area', 'কৌশলের জায়গা')}>
      <div class={`arena-seal ${plays.length ? 'is-live' : ''}`} aria-hidden="true">
        <small>{T(lang, 'Trick', 'কৌশল')} {Number(hand.completedTricks ?? 0) + 1}</small>
        <strong>{plays.length ? (cur?.points ?? 0) : '·'}</strong>
      </div>
      {plays.length === 0 && <p class="trick-empty">{emptyText}</p>}
      {plays.map((play) => {
        const pts = Number(c.pointsOf(play.card)) || 0;
        const isWinner = cur?.winner != null && cur.winner === play.seat;
        return (
          <div key={Number(play.seat)} class={`trick-slot pos-${posOf(play.seat)}`}>
            <div class={`trick-card ${isWinner ? 'is-winner' : ''}`}>
              <CardFace card={play.card} />
              {pts > 0 && <span class="pts-badge" aria-label={`${pts} ${T(lang, 'points', 'পয়েন্ট')}`}>+{pts}</span>}
            </div>
            <span class="trick-name">{who(c, play.seat, lang)}</span>
          </div>
        );
      })}
    </div>
  );
}

function LastTrickPanel({ c, hand, lang }: { c: Ctl; hand: HandView; lang: Lang }) {
  const t = hand.lastCompletedTrick as unknown as TrickView | null | undefined;
  const plays = t?.plays ?? [];
  return (
    <section class="last-trick paper" aria-labelledby="last-trick-title">
      <div class="last-trick-head">
        <h2 id="last-trick-title" class="panel-title">{T(lang, 'Last trick', 'শেষ কৌশল')}</h2>
        {plays.length > 0 && <span class="last-meta">{T(lang, 'Won by', 'জিতেছেন')} <strong>{who(c, t?.winner, lang)}</strong> · {t?.points ?? 0} {T(lang, 'pts', 'পয়েন্ট')}</span>}
      </div>
      {plays.length === 0 ? (
        <p class="last-trick-empty">{T(lang, 'No trick has been gathered yet. The first one will rest here, card by card.', 'এখনো কোনো কৌশল জমা হয়নি। প্রথম কৌশলটি এখানে তাসে তাসে সাজানো থাকবে।')}</p>
      ) : (
        <div class="last-trick-cards">
          {plays.map((play, idx) => {
            const pts = Number(c.pointsOf(play.card)) || 0;
            return (
              <div class="mini-trick" key={`${Number(play.seat)}-${idx}`}>
                <div>
                  <CardFace card={play.card} mini />
                  {pts > 0 && <span class="mini-pts"><span class="pts-badge">+{pts}</span></span>}
                </div>
                <span class="mini-trick-name">{who(c, play.seat, lang)}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function TalkLogPanel({ c, lang }: { c: Ctl; lang: Lang }) {
  const logs: string[] = Array.isArray(c.eventLog) ? c.eventLog.slice(-10).reverse().map((x) => String(x)) : [];
  return (
    <section class="talk-log" aria-labelledby="talk-title">
      <h2 id="talk-title" class="panel-title">{T(lang, 'Table talk', 'টেবিল আলাপ')}</h2>
      <div class="emote-grid" role="group" aria-label={T(lang, 'Send a line across the table', 'টেবিলজুড়ে একটি কথা পাঠান')}>
        {EMOTES[lang].map((line) => <button key={line} type="button" class="emote-btn" onClick={() => c.sendEmote(line)}>{line}</button>)}
      </div>
      <h3 class="log-title">{T(lang, 'Table log', 'টেবিলের খাতা')}</h3>
      {logs.length === 0 ? (
        <p class="log-empty">{T(lang, 'The room is quiet so far. Bids and tricks will be noted here.', 'এখনো ঘর নীরব। বিড আর কৌশলগুলো এখানে লেখা থাকবে।')}</p>
      ) : (
        <ol class="log-list" aria-live="polite">
          {logs.map((line, i) => <li key={`${i}-${line.slice(0, 18)}`}>{line}</li>)}
        </ol>
      )}
    </section>
  );
}

function ActionDock({ c, hand, lang, myTeam, teamScores, winnerTeam }: { c: Ctl; hand: HandView; lang: Lang; myTeam: number; teamScores: [number, number]; winnerTeam: number | null }) {
  const phase = hand.phase;
  const myTurn = Boolean(c.isMyTurn);
  const turnName = who(c, hand.turnSeat, lang);
  const canReveal = Boolean(c.canRevealTrump);
  const canPair = Boolean(c.canDeclarePair);
  const canSingle = Boolean(c.canSingleHand);
  const isOver = phase === 'HAND_OVER' || phase === 'MATCH_OVER';
  const quick = !isOver && (canReveal || canPair || canSingle);
  const round = Math.max(0, Number(hand.doubleLevel) || 0);
  const multiplier = Math.pow(2, round);
  const pairCalled = hand.pairDeclaredBySeat != null || hand.pairDeclaredByTeam != null;
  let body: ComponentChildren = null;

  if (phase === 'WAITING_DEAL') {
    body = (
      <>
        <h2 class="dock-title">{T(lang, 'Setting the table', 'টেবিল সাজানো হচ্ছে')}</h2>
        <p class="dock-copy">{T(lang, 'The cards are being shuffled and poured out. Your hand will appear below in a moment.', 'তাসগুলো মিশিয়ে বিলি করা হচ্ছে। এক মুহূর্তেই আপনার হাত নিচে দেখা যাবে।')}</p>
        <div class="dock-wait" role="status"><span class="spinner" aria-hidden="true" /><span>{T(lang, 'Dealing the next hand…', 'পরের হাত বিলি হচ্ছে…')}</span></div>
      </>
    );
  } else if (phase === 'BIDDING') {
    const amounts = Array.isArray(c.canBidAmounts) ? c.canBidAmounts : [];
    const bidLine = hand.highestBid != null
      ? `${T(lang, 'Highest bid', 'সর্বোচ্চ বিড')}: ${hand.highestBid} (${who(c, hand.highestBidder, lang)}). ${T(lang, 'Bids go up to', 'বিড ওঠে সর্বোচ্চ')} ${c.maxBid}.`
      : `${T(lang, 'The opening bid starts at', 'প্রথম বিড শুরু')} ${c.rules.minBid}; ${T(lang, 'the ceiling is', 'সর্বোচ্চ')} ${c.maxBid}.`;
    body = (
      <>
        <h2 class="dock-title">{myTurn ? T(lang, 'Name your bid', 'আপনার বিড বলুন') : T(lang, 'The bidding is open', 'বিড চলছে')}</h2>
        <p class="dock-copy">{bidLine}</p>
        {myTurn ? (
          <>
            {amounts.length > 0 && (
              <div class="bid-grid" role="group" aria-label={T(lang, 'Choose a bid', 'একটি বিড বাছুন')}>
                {amounts.map((n) => <button key={n} type="button" class="bid-btn" onClick={() => c.placeBid(n)} aria-label={`${T(lang, 'Bid', 'বিড')} ${n}`}>{n}</button>)}
              </div>
            )}
            {c.canPassBid && <div class="dock-actions"><button type="button" class="btn btn-secondary btn-block" onClick={() => c.passBid()}>{T(lang, 'Pass', 'পাস')}</button></div>}
            {amounts.length === 0 && !c.canPassBid && <div class="dock-wait"><Icon name="clock" /><span>{T(lang, 'No bid is open just yet. Wait for the table.', 'এখনো কোনো বিড খোলা নেই। টেবিলের অপেক্ষা করুন।')}</span></div>}
          </>
        ) : (
          <div class="dock-wait" role="status"><span class="spinner" aria-hidden="true" /><span><strong>{turnName}</strong> {T(lang, 'is choosing a bid…', 'বিড বাছছেন…')}</span></div>
        )}
      </>
    );
  } else if (phase === 'CHOOSE_TRUMP') {
    const canPick = Boolean(c.canChooseTrump) && myTurn;
    const canSeventh = Boolean(c.canSeventhCard) && myTurn;
    body = (
      <>
        <h2 class="dock-title">{canPick ? T(lang, 'Call the trump', 'ট্রাম্প ডাকুন') : T(lang, 'The trump is being chosen', 'ট্রাম্প ঠিক হচ্ছে')}</h2>
        <p class="dock-copy">{canPick ? T(lang, 'Pick the suit that will cut through the led suits all hand long.', 'যে স্যুটটি সারা হাত ধরে লিড করা স্যুটগুলো কাটবে, সেটি বাছুন।') : T(lang, 'The bidder is deciding which suit — or which seventh card — will be trump.', 'বিডার ঠিক করছেন কোন স্যুট — বা সপ্তম তাস — ট্রাম্প হবে।')}</p>
        {hand.myHiddenSeventhCardId && (
          <div class="seventh-hint"><CardBack mini /><span>{T(lang, 'Your seventh card is held face down on the felt until the trump call.', 'ট্রাম্প ডাকা পর্যন্ত আপনার সপ্তম তাসটি মুখ নিচু করে মাঠে রাখা আছে।')}</span></div>
        )}
        {canPick && (
          <div class="suit-grid" role="group" aria-label={T(lang, 'Choose trump suit', 'ট্রাম্প স্যুট বাছুন')}>
            {SUITS.map((s) => (
              <button key={s} type="button" class="suit-btn" data-suit={s} onClick={() => c.chooseTrump(s)} aria-label={`${T(lang, 'Set', 'করুন')} ${SUIT_LABELS[s][lang === 'bn' ? 1 : 0]} ${T(lang, 'as trump', 'ট্রাম্প')}`}>
                <SuitIcon suit={s} /><span>{SUIT_LABELS[s][lang === 'bn' ? 1 : 0]}</span>
              </button>
            ))}
          </div>
        )}
        {canSeventh && (
          <div class="dock-actions">
            <button type="button" class="btn btn-primary btn-block" onClick={() => c.chooseSeventhCardTrump()}><Icon name="cards" />{T(lang, 'Turn the seventh card for trump', 'সপ্তম তাস উল্টে ট্রাম্প ঠিক করুন')}</button>
          </div>
        )}
        {!canPick && !canSeventh && (
          <div class="dock-wait" role="status">
            {myTurn ? <><Icon name="cards" /><span>{T(lang, 'No trump choice is open just yet.', 'এখনো ট্রাম্প বাছাই খোলা হয়নি।')}</span></> : <><span class="spinner" aria-hidden="true" /><span><strong>{turnName}</strong> {T(lang, 'is setting the trump…', 'ট্রাম্প ঠিক করছেন…')}</span></>}
          </div>
        )}
      </>
    );
  } else if (phase === 'DOUBLE_REDOUBLE') {
    const redoubling = Boolean(c.canRedouble) || Boolean(c.canPassRedouble);
    const doubling = Boolean(c.canDouble) || Boolean(c.canPassDouble);
    const any = redoubling || doubling;
    body = (
      <>
        <h2 class="dock-title">{redoubling ? T(lang, 'Redouble?', 'রিডাবল?') : doubling ? T(lang, 'Double?', 'ডাবল?') : T(lang, 'The stakes are set', 'বাজি ঠিক হয়েছে')}</h2>
        <p class="dock-copy">{`${T(lang, 'Current stakes', 'বর্তমান বাজি')}: ×${multiplier}. ${T(lang, 'A made contract now banks', 'পূর্ণ কন্ট্রাক্টে এখন মিলবে')} ${hand.effectiveTarget ?? '—'} ${T(lang, 'points', 'পয়েন্ট')}.`}</p>
        {any ? (
          <div class="dock-actions">
            {c.canDouble && <button type="button" class="btn btn-primary btn-block" onClick={() => sendRaw(c, 'DOUBLE')}>{T(lang, 'Double the stakes', 'বাজি দ্বিগুণ করুন')}</button>}
            {c.canRedouble && <button type="button" class="btn btn-primary btn-block" onClick={() => sendRaw(c, 'REDOUBLE')}>{T(lang, 'Redouble', 'রিডাবল করুন')}</button>}
            {c.canPassDouble && <button type="button" class="btn btn-secondary btn-block" onClick={() => sendRaw(c, 'PASS_DOUBLE')}>{T(lang, 'No double — play on', 'ডাবল নয় — খেলা চলুক')}</button>}
            {c.canPassRedouble && <button type="button" class="btn btn-secondary btn-block" onClick={() => sendRaw(c, 'PASS_REDOUBLE')}>{T(lang, 'Decline the redouble', 'রিডাবল নেব না')}</button>}
          </div>
        ) : (
          <div class="dock-wait" role="status">{myTurn ? <><Icon name="clock" /><span>{T(lang, 'No double is open just now.', 'এখন কোনো ডাবল খোলা নেই।')}</span></> : <><span class="spinner" aria-hidden="true" /><span><strong>{turnName}</strong> {T(lang, 'is answering the stakes…', 'বাজির জবাব দিচ্ছেন…')}</span></>}</div>
        )}
      </>
    );
  } else if (phase === 'PLAYING') {
    const legalCount = (c.sortedHand as unknown as Array<{ id: string }>).filter((card) => isLegal(c, card.id)).length;
    const hasLead = (hand.currentTrick?.plays?.length ?? 0) > 0;
    body = (
      <>
        <h2 class="dock-title">{myTurn ? (hasLead ? T(lang, 'Follow the lead', 'লিড অনুসরণ করুন') : T(lang, 'Lead the trick', 'কৌশল শুরু করুন')) : T(lang, 'The cards are in play', 'তাস খেলায় নামল')}</h2>
        {myTurn ? (
          <p class="dock-copy">{legalCount > 0 ? T(lang, 'Pick a card from your hand. Legal cards are picked out in brass.', 'হাত থেকে একটি তাস বাছুন। বৈধ তাসগুলো ব্রাস রঙে চিহ্নিত।') : T(lang, 'No card is legal just now. The table will resolve the trick.', 'এখন কোনো তাস বৈধ নয়। টেবিল কৌশলটি মিটিয়ে দেবে।')}</p>
        ) : (
          <div class="dock-wait" role="status"><span class="spinner" aria-hidden="true" /><span><strong>{turnName}</strong> {T(lang, 'is choosing a card at the felt…', 'মাঠে একটি তাস বাছছেন…')}</span></div>
        )}
      </>
    );
  } else if (phase === 'HAND_OVER') {
    const out = hand.outcome as unknown as OutcomeLite;
    if (out?.type === 'REDEAL') {
      body = (
        <>
          <h2 class="dock-title">{T(lang, 'A fresh deal', 'নতুন বিলি')}</h2>
          <p class="dock-copy">{T(lang, 'Nobody settled a contract. The cards go back in the deck and the next hand is poured fresh.', 'কেউ কন্ট্রাক্ট পাকাপাকি করেনি। তাস ডেকে ফিরে যাবে, পরের হাত নতুন করে বিলি হবে।')}</p>
          <div class="dock-actions"><button type="button" class="btn btn-primary btn-block" onClick={() => c.nextHand()}><Icon name="arrow" />{T(lang, 'Next hand', 'পরের হাত')}</button></div>
        </>
      );
    } else {
      const scored = out?.type === 'SCORED';
      const made = Boolean(out?.madeContract);
      const target = out?.effectiveTarget ?? hand.effectiveTarget ?? '—';
      body = (
        <>
          <h2 class="dock-title">{scored ? (made ? T(lang, 'Contract made', 'কন্ট্রাক্ট পূর্ণ') : T(lang, 'Contract set', 'কন্ট্রাক্ট ফেল')) : T(lang, 'The hand is over', 'হাত শেষ')}</h2>
          <p class="dock-copy">{scored
            ? (made
              ? T(lang, `The bidding side reached ${target} and banks the hand.`, `বিডিং দল ${target} ছুঁয়ে হাতটি জিতে নিল।`)
              : T(lang, `The bidding side fell short of ${target}. The defenders collect the hand.`, `বিডিং দল ${target} ছুঁতে পারল না। প্রতিপক্ষ হাতটি নিল।`))
            : T(lang, 'The score for this hand is ready. Move on when you are set.', 'এই হাতের স্কোর তৈরি। তৈরি হলে এগিয়ে যান।')}</p>
          {scored && (
            <div class="dock-rows">
              <div class="score-row"><span>{T(lang, 'Contract target', 'কন্ট্রাক্টের লক্ষ্য')}</span><strong>{String(target)}</strong></div>
              <div class="score-row"><span>{T(lang, 'Bidding side points', 'বিডিং দলের পয়েন্ট')}</span><strong>{String(out?.bidderPoints ?? '—')}</strong></div>
              <div class="score-row"><span>{T(lang, 'Defenders’ points', 'প্রতিপক্ষের পয়েন্ট')}</span><strong>{String(out?.defenderPoints ?? '—')}</strong></div>
              <div class="score-row"><span>{T(lang, 'Score swing', 'স্কোরের পরিবর্তন')}</span><strong>{formatDelta(out?.gamePointsDelta)}</strong></div>
              {out?.isSingleHand && <div class="score-row"><span>{T(lang, 'Single hand', 'সিঙ্গেল হ্যান্ড')}</span><strong>{T(lang, 'Called', 'ডাকা হয়েছে')}</strong></div>}
            </div>
          )}
          <div class="dock-actions"><button type="button" class="btn btn-primary btn-block" onClick={() => c.nextHand()}><Icon name="arrow" />{T(lang, 'Next hand', 'পরের হাত')}</button></div>
        </>
      );
    }
  } else if (phase === 'MATCH_OVER') {
    const other = myTeam === 0 ? 1 : 0;
    const hasWinner = winnerTeam != null;
    const won = hasWinner && winnerTeam === myTeam;
    body = (
      <>
        <h2 class="dock-title">{!hasWinner ? T(lang, 'Match complete', 'ম্যাচ শেষ') : won ? T(lang, 'Your side takes the room', 'আপনার দল ঘর জিতেছে') : T(lang, 'The other side takes the room', 'অপর দল ঘর জিতেছে')}</h2>
        <p class="dock-copy">{T(lang, 'Final scores', 'শেষ স্কোর')}: {teamScores[myTeam] ?? 0} – {teamScores[other] ?? 0}. {won ? T(lang, 'The cups are on the house.', 'কাপগুলো ঘরের পক্ষ থেকে।') : T(lang, 'There is always another hand.', 'আরেকটি হাত তো আছেই।')}</p>
        <div class="dock-actions">
          <button type="button" class="btn btn-primary btn-block" onClick={() => c.rematch()}><Icon name="refresh" />{T(lang, 'Rematch', 'আবার খেলুন')}</button>
          <button type="button" class="btn btn-secondary btn-block" onClick={() => c.leaveToHome()}><Icon name="leave" />{T(lang, 'Leave the table', 'টেবিল ছাড়ুন')}</button>
        </div>
      </>
    );
  }

  return (
    <section class="dock paper" aria-label={T(lang, 'Table actions', 'টেবিলের কাজ')}>
      {body}
      {quick && (
        <div class="quick-line" role="group" aria-label={T(lang, 'Table calls', 'টেবিলের ডাক')}>
          {canReveal && <button type="button" class="btn btn-secondary btn-sm" onClick={() => c.revealTrump()}><Icon name="cards" />{T(lang, 'Reveal trump', 'ট্রাম্প দেখান')}</button>}
          {canPair && <button type="button" class="btn btn-secondary btn-sm" onClick={() => c.declarePair()}><Icon name="spark" />{T(lang, 'Declare pair', 'পেয়ার ঘোষণা')}</button>}
          {canSingle && <button type="button" class="btn btn-secondary btn-sm" onClick={() => sendRaw(c, 'DECLARE_SINGLE_HAND')}><Icon name="cards" />{T(lang, 'Single hand', 'সিঙ্গেল হ্যান্ড')}</button>}
        </div>
      )}
      {pairCalled && <p class="dock-pairline">{T(lang, 'A pair has been called at this table.', 'এই টেবিলে একটি পেয়ার ডাকা হয়েছে।')}</p>}
    </section>
  );
}

function TableScreen({ c }: { c: Ctl }) {
  const lang = c.lang as Lang;
  const view = c.view;

  if (!view) {
    return (
      <div class={`table-screen ${lang === 'bn' ? 'lang-bn' : ''} ${c.fourColor ? 'is-four-color' : ''}`}>
        <div class="table-room">
          <section class="paper dock" style={{ maxWidth: '460px', margin: '14vh auto' }}>
            <h2 class="dock-title">{T(lang, 'The table is coming into view', 'টেবিল দেখা যাচ্ছে')}</h2>
            <p class="dock-copy">{T(lang, 'Setting out the cups and counting the cards. If nothing appears, leave and take a seat again.', 'কাপ সাজানো আর তাস গোনা হচ্ছে। কিছু না দেখালে বেরিয়ে গিয়ে আবার আসন নিন।')}</p>
            <button type="button" class="btn btn-secondary btn-block" onClick={() => c.leaveToHome()}><Icon name="leave" />{T(lang, 'Leave', 'বেরিয়ে যান')}</button>
          </section>
        </div>
      </div>
    );
  }

  const hand = view.hand;
  const rules = view.rules ?? c.rules;
  const myTeam = Number(view.team);
  const otherTeam = myTeam === 0 ? 1 : 0;
  const teamScores = (view.teamScores ?? [0, 0]) as unknown as [number, number];
  const phase = hand.phase;
  const myTurn = Boolean(c.isMyTurn);
  const isOver = phase === 'HAND_OVER' || phase === 'MATCH_OVER' || phase === 'WAITING_DEAL';
  const playingTurn = phase === 'PLAYING' && myTurn;
  const turnSeconds = Math.max(0, Math.round(Number(c.turnSecondsLeft) || 0));
  const turnTotal = Math.max(0, Number(rules.turnTimerSeconds) || 0);
  const timerActive = myTurn && !isOver;
  const target = hand.effectiveTarget ?? rules.matchTargetScore ?? '—';
  const bidText = hand.highestBid != null ? String(hand.highestBid) : '—';
  const round = Math.max(0, Number(hand.doubleLevel) || 0);
  const multiplier = Math.pow(2, round);
  const myCardPoints = Number(hand.teamCardPoints?.[myTeam as 0 | 1] ?? 0) || 0;
  const theirCardPoints = Number(hand.teamCardPoints?.[otherTeam as 0 | 1] ?? 0) || 0;
  const cards = c.sortedHand as unknown as Array<{ id: string; suit: Suit; rank: string }>;
  const legalCount = cards.filter((card) => isLegal(c, card.id)).length;
  const mySeat = c.mySeat;
  const myName = c.nickname || seatEntry(c, mySeat)?.name || seatName(c, mySeat);
  const turnName = who(c, hand.turnSeat, lang);
  const hiddenSeventh = hand.myHiddenSeventhCardId != null;
  const singleSeat = hand.singleHandSeat as unknown as SeatId | null | undefined;
  const pairCalled = hand.pairDeclaredBySeat != null || hand.pairDeclaredByTeam != null;
  const mobileOrder = phase === 'PLAYING' || phase === 'WAITING_DEAL' ? 'play-first' : 'action-first';

  let hint: ComponentChildren;
  if (phase === 'PLAYING') {
    if (playingTurn) hint = legalCount > 0
      ? <><strong>{T(lang, 'Your move.', 'আপনার পালা।')}</strong> {T(lang, 'Brass-outlined cards are legal to play.', 'ব্রাস রঙে ঘেরা তাসগুলো খেলার যোগ্য।')}</>
      : T(lang, 'No legal card is open just now. The trick will resolve at the table.', 'এখন খেলার মতো বৈধ তাস নেই। টেবিল কৌশলটি মিটিয়ে দেবে।');
    else hint = <><strong>{turnName}</strong> {T(lang, 'is choosing a card at the felt.', 'মাঠে একটি তাস বাছছেন।')}</>;
  } else if (phase === 'BIDDING') {
    hint = myTurn ? T(lang, 'Place your bid in the panel beside the table.', 'পাশের প্যানেলে আপনার বিড দিন।') : <><strong>{turnName}</strong> {T(lang, 'is bidding.', 'বিড দিচ্ছেন।')}</>;
  } else if (phase === 'CHOOSE_TRUMP') {
    hint = myTurn ? T(lang, 'Choose the trump suit in the panel beside the table.', 'পাশের প্যানেলে ট্রাম্প স্যুট বাছুন।') : <><strong>{turnName}</strong> {T(lang, 'is naming the trump.', 'ট্রাম্প ঠিক করছেন।')}</>;
  } else if (phase === 'DOUBLE_REDOUBLE') {
    hint = myTurn ? T(lang, 'Answer the double or redouble in the panel.', 'প্যানেলে ডাবল বা রিডাবলের জবাব দিন।') : <><strong>{turnName}</strong> {T(lang, 'is answering the stakes.', 'বাজির জবাব দিচ্ছেন।')}</>;
  } else if (phase === 'HAND_OVER') {
    hint = T(lang, 'Hand complete. The next hand is waiting in the panel.', 'হাত শেষ। পরের হাত প্যানেলে অপেক্ষা করছে।');
  } else if (phase === 'MATCH_OVER') {
    hint = T(lang, 'Match complete. Rematch or leave from the panel.', 'ম্যাচ শেষ। প্যানেল থেকে আবার খেলুন বা বেরিয়ে যান।');
  } else {
    hint = T(lang, 'The cards are on their way.', 'তাসগুলো আসছে।');
  }

  return (
    <div class={`table-screen ${lang === 'bn' ? 'lang-bn' : ''} ${c.fourColor ? 'is-four-color' : ''}`}>
      <header class="scorebar">
        <div class="scorebar-inner">
          <div class="bar-brand">
            <div class="brand" aria-label="Kissaten 29">
              <SunSeal size={32} />
              <span><span class="brand-word">Kissaten <b>29</b></span></span>
            </div>
          </div>
          <div class="score-pair" role="group" aria-label={T(lang, 'Team scores', 'দলের স্কোর')}>
            <div class="score-chip is-mine"><span>{T(lang, 'Us', 'আমরা')}</span><strong>{teamScores[myTeam] ?? 0}</strong></div>
            <span class="score-vs" aria-hidden="true">–</span>
            <div class="score-chip"><span>{T(lang, 'Them', 'ওরা')}</span><strong>{teamScores[otherTeam] ?? 0}</strong></div>
          </div>
          <div class="bar-facts">
            <span class="fact">{T(lang, 'Hand', 'হাত')} <b>{hand.handNumber ?? '—'}</b></span>
            <span class="fact">{T(lang, 'Target', 'লক্ষ্য')} <b>{String(target)}</b></span>
            <span class="fact">{T(lang, 'Bid', 'বিড')} <b>{bidText}</b></span>
            {multiplier > 1 && <span class="fact is-hot" title={T(lang, 'Double multiplier', 'ডাবলের গুণক')}>×{multiplier}</span>}
            <span class="fact">{T(lang, 'Cards', 'কার্ড')} <b>{myCardPoints}–{theirCardPoints}</b></span>
            <TrumpBadge hand={hand} lang={lang} />
            <button type="button" class="btn btn-secondary btn-sm bar-leave" onClick={() => c.leaveToHome()}><Icon name="leave" />{T(lang, 'Leave', 'বেরিয়ে যান')}</button>
          </div>
          <VuMeter seconds={turnSeconds} total={turnTotal} active={timerActive} turnKey={`${hand.turnSeat ?? 'none'}-${hand.handNumber ?? 0}-${round}`} lang={lang} />
        </div>
      </header>

      <div class="table-room">
        <div class="table-grid" data-phase={phase} data-mobile-order={mobileOrder}>
          <div class="felt-frame">
            <div class="felt-inner">
              <FeltSeat c={c} hand={hand} lang={lang} seat={c.partnerSeat as SeatId} pos="north" />
              <FeltSeat c={c} hand={hand} lang={lang} seat={c.leftSeat as SeatId} pos="west" />
              <FeltSeat c={c} hand={hand} lang={lang} seat={c.rightSeat as SeatId} pos="east" />
              <FeltSeat c={c} hand={hand} lang={lang} seat={mySeat} pos="south" />
              <TrickArena c={c} hand={hand} lang={lang} />
            </div>
          </div>

          <ActionDock c={c} hand={hand} lang={lang} myTeam={myTeam} teamScores={teamScores} winnerTeam={(view.winnerTeam as number | null | undefined) ?? null} />

          <section class={`hand-console ${playingTurn ? 'is-my-turn' : ''}`} aria-label={T(lang, 'Your hand', 'আপনার হাত')}>
            <div class="hand-head">
              <div class="hand-id">
                <span class="hand-id-avatar"><Avatar k={seatEntry(c, mySeat)?.avatarKey ?? c.avatarKey} /></span>
                <span><strong>{myName}</strong> · {T(lang, 'your hand', 'আপনার হাত')}</span>
              </div>
              <div class="hand-chips">
                {hiddenSeventh && <span class="hand-chip"><CardBack mini />{T(lang, '7th card tucked away', 'সপ্তম তাস আলাদা')}</span>}
                {singleSeat != null && <span class="hand-chip is-warm">{T(lang, 'Single hand', 'সিঙ্গেল হ্যান্ড')} · {who(c, singleSeat, lang)}</span>}
                {pairCalled && <span class="hand-chip is-warm">{T(lang, 'Pair called', 'পেয়ার ডাকা')}</span>}
              </div>
            </div>
            {cards.length === 0 ? (
              <p class="hand-empty">{T(lang, 'No cards in hand just yet.', 'এখনো হাতে কোনো তাস নেই।')}</p>
            ) : (
              <div class="hand-cards" role="group" aria-label={T(lang, 'Cards in your hand', 'আপনার হাতের তাস')}>
                {cards.map((card, i) => {
                  const legal = playingTurn && isLegal(c, card.id);
                  const dimmed = playingTurn && !legal;
                  const mid = (cards.length - 1) / 2;
                  const tilt = clamp((i - mid) * 0.8, -4, 4);
                  const suitName = SUIT_LABELS[card.suit]?.[lang === 'bn' ? 1 : 0] ?? card.suit;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      class={`hand-card ${legal ? 'is-playable' : ''} ${dimmed ? 'is-dimmed' : ''}`}
                      style={cssVars({ '--tilt': `${tilt}deg` })}
                      disabled={!legal}
                      onClick={() => c.playCard(card.id)}
                      aria-label={`${lang === 'bn' ? `${suitName} ${card.rank}` : `${card.rank} of ${suitName}`}${legal ? `, ${T(lang, 'legal to play', 'খেলার যোগ্য')}` : ''}`}
                    >
                      <CardFace card={card} />
                    </button>
                  );
                })}
              </div>
            )}
            <p class="hand-hint" aria-live="polite">{hint}</p>
          </section>

          <aside class="extra-rail" aria-label={T(lang, 'Trick history and table notes', 'কৌশলের ইতিহাস ও টেবিলের নোট')}>
            <LastTrickPanel c={c} hand={hand} lang={lang} />
            <TalkLogPanel c={c} lang={lang} />
          </aside>
        </div>
      </div>
    </div>
  );
}

function VariantApp() {
  const c = useGameController();
  const [helpOpen, setHelpOpen] = useState(false);
  const lang = c.lang as Lang;

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  let screen: ComponentChildren;
  if (c.screen === 'lobby') screen = <LobbyScreen c={c} onHelp={() => setHelpOpen(true)} />;
  else if (c.screen === 'table') screen = <TableScreen c={c} />;
  else screen = <HomeScreen c={c} onHelp={() => setHelpOpen(true)} />;

  return (
    <div class={c.fourColor ? 'is-four-color' : ''}>
      {screen}
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} lang={lang} />
    </div>
  );
}

render(<VariantApp />, document.getElementById('app')!);
