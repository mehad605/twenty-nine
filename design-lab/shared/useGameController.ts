import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  DEFAULT_RULES,
  applyAction,
  cardPoints,
  chooseBotAction,
  createMatch,
  getMaxBid,
  redactStateForSeat,
  nextSeat,
  partnerOf,
  sortHand,
  teamOf,
  type Card,
  type GameAction,
  type GameEvent,
  type GameRules,
  type MatchState,
  type PlayerView,
  type Seat,
  type Suit,
  type Team
} from '@twenty9/engine';

export type LabScreen = 'home' | 'lobby' | 'table';
export type LabLang = 'en' | 'bn';
export type LabDemoScene = 'home' | 'lobby' | 'bidding' | 'playing' | 'handover';

export interface SeatProfile {
  seat: Seat;
  name: string;
  handle: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  avatarKey: string;
}

export interface FriendEntry {
  id: string;
  name: string;
  status: 'online' | 'in_game' | 'offline';
  rating: string;
}

export interface GameController {
  // Navigation
  screen: LabScreen;
  setScreen: (s: LabScreen) => void;
  roomCode: string;
  mode: 'bots' | 'online' | 'lan';
  locked: boolean;
  setLocked: (v: boolean) => void;

  // Player & Preferences
  nickname: string;
  setNickname: (v: string) => void;
  lang: LabLang;
  toggleLang: () => void;
  soundOn: boolean;
  toggleSound: () => void;
  vibrateOn: boolean;
  toggleVibrate: () => void;
  fourColor: boolean;
  toggleFourColor: () => void;
  avatarKey: string;
  setAvatarKey: (k: string) => void;
  friends: readonly FriendEntry[];

  // Rules & Lobby
  rules: GameRules;
  updateRules: (partial: Partial<GameRules>) => void;
  seats: readonly SeatProfile[];
  mySeat: Seat;
  moveToSeat: (seat: Seat) => void;
  startBotsMatch: () => void;
  createLobby: (mode?: 'online' | 'lan') => void;
  joinLobby: (code: string) => void;
  startMatchFromLobby: () => void;
  leaveToHome: () => void;

  // Live Engine State
  view: PlayerView | null;
  sortedHand: readonly Card[];
  legalPlayableIds: ReadonlySet<string>;
  canBidAmounts: readonly number[];
  canPassBid: boolean;
  canChooseTrump: boolean;
  canSeventhCard: boolean;
  canDouble: boolean;
  canPassDouble: boolean;
  canRedouble: boolean;
  canPassRedouble: boolean;
  canSingleHand: boolean;
  canRevealTrump: boolean;
  canDeclarePair: boolean;
  isMyTurn: boolean;
  activeSpeech: Partial<Record<Seat, string>>;
  lastEvents: readonly GameEvent[];
  eventLog: readonly string[];
  turnSecondsLeft: number;
  maxBid: number;

  // Actions
  dispatch: (action: GameAction) => void;
  placeBid: (amount: number) => void;
  passBid: () => void;
  chooseTrump: (suit: Suit) => void;
  chooseSeventhCardTrump: () => void;
  playCard: (cardId: string) => void;
  revealTrump: () => void;
  declarePair: () => void;
  nextHand: () => void;
  rematch: () => void;
  sendEmote: (text: string) => void;

  // Helpers
  seatLabel: (seat: Seat) => string;
  teamOfSeat: (seat: Seat) => Team;
  partnerSeat: Seat;
  leftSeat: Seat;
  rightSeat: Seat;
  pointsOf: (card: Card) => number;
  jumpToScene: (scene: LabDemoScene) => void;
}

const DEFAULT_FRIENDS: readonly FriendEntry[] = [
  { id: 'f1', name: 'Nadia Islam', status: 'online', rating: '1420' },
  { id: 'f2', name: 'Tanvir Ahmed', status: 'in_game', rating: '1385' },
  { id: 'f3', name: 'Farhan Kabir', status: 'online', rating: '1510' },
  { id: 'f4', name: 'Samira Rahman', status: 'offline', rating: '1290' }
];

const SUIT_CHAR: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

function makeSeats(mySeat: Seat, nickname: string, avatarKey: string): SeatProfile[] {
  const names = ['Arif (Bot)', 'Rina (Bot)', 'Kamal (Bot)', 'Maya (Bot)'];
  const avatars = ['p2', 'p3', 'p4', 'p5'];
  return ([0, 1, 2, 3] as Seat[]).map((seat) => {
    const isMe = seat === mySeat;
    return {
      seat,
      name: isMe ? nickname.trim() || 'You' : names[seat]!,
      handle: isMe ? '@you' : `@bot${seat + 1}`,
      isBot: !isMe,
      isHost: isMe,
      connected: true,
      avatarKey: isMe ? avatarKey : avatars[seat]!
    };
  });
}

function advanceMatchUntilHuman(
  match: MatchState,
  mySeat: Seat,
  targetPhase: 'BIDDING' | 'PLAYING' | 'HAND_OVER'
): MatchState {
  let state = match;
  let guard = 0;
  while (guard++ < 120) {
    const hand = state.hand;
    if (!hand) break;
    if (hand.phase === 'WAITING_DEAL') {
      const res = applyAction(state, hand.turnSeat, { type: 'START_HAND' });
      if (!res.ok) break;
      state = res.state;
      continue;
    }
    if (targetPhase === 'BIDDING' && hand.phase === 'BIDDING' && hand.turnSeat === mySeat) break;
    if (targetPhase === 'PLAYING' && hand.phase === 'PLAYING' && hand.completedTricks.length >= 1 && hand.currentTrick.plays.length >= 1 && hand.turnSeat === mySeat) break;
    if (targetPhase === 'PLAYING' && hand.phase === 'PLAYING' && hand.completedTricks.length >= 2) break;
    if (targetPhase === 'HAND_OVER' && (hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER')) break;
    if (hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') break;
    const action = chooseBotAction(redactStateForSeat(state, hand.turnSeat));
    const res = applyAction(state, hand.turnSeat, action);
    if (!res.ok) break;
    state = res.state;
  }
  return state;
}

function makeRoomCode(seed: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  let n = Math.abs(seed * 9301 + 49297);
  for (let i = 0; i < 9; i++) {
    if (i === 3 || i === 6) out += '-';
    n = (n * 1103515245 + 12345) >>> 0;
    out += chars[n % chars.length];
  }
  return out;
}

function describeEvent(ev: GameEvent, seatName: (s: Seat) => string): string {
  switch (ev.type) {
    case 'HAND_STARTED':
      return `Hand #${ev.handNumber} dealt by ${seatName(ev.dealer)}`;
    case 'BID_PLACED':
      return `${seatName(ev.seat)} bid ${ev.amount}`;
    case 'BID_PASSED':
      return `${seatName(ev.seat)} passed`;
    case 'TRUMP_CHOSEN':
      return ev.isSeventhCard
        ? `${seatName(ev.seat)} locked 7th-card trump`
        : `${seatName(ev.seat)} set hidden trump`;
    case 'ROUND_2_DEALT':
      return 'Second 4 cards dealt';
    case 'SINGLE_HAND_DECLARED':
      return `${seatName(ev.seat)} called Single Hand`;
    case 'DOUBLED':
      return `${seatName(ev.seat)} doubled (×2)`;
    case 'REDOUBLED':
      return `${seatName(ev.seat)} redoubled (×4)`;
    case 'TRUMP_REVEALED':
      return `${seatName(ev.bySeat)} revealed ${SUIT_CHAR[ev.suit]} trump`;
    case 'PAIR_DECLARED':
      return `${seatName(ev.seat)} declared K+Q pair (target ${ev.newTarget})`;
    case 'CARD_PLAYED':
      return `${seatName(ev.seat)} played ${ev.card.rank}${SUIT_CHAR[ev.card.suit]}`;
    case 'TRICK_WON':
      return `${seatName(ev.winner)} won trick #${ev.trickIndex + 1} (+${ev.points})`;
    case 'HAND_ENDED':
      return ev.outcome.type === 'REDEAL'
        ? `Redeal: ${ev.outcome.reason}`
        : ev.outcome.madeContract
          ? `Contract made (${ev.outcome.bidderPoints}/${ev.outcome.effectiveTarget})`
          : `Contract failed (${ev.outcome.bidderPoints}/${ev.outcome.effectiveTarget})`;
    case 'MATCH_ENDED':
      return `Team ${ev.winnerTeam === 0 ? 'A' : 'B'} wins match`;
  }
}

export function useGameController(defaultNickname = 'Player'): GameController {
  const [screen, setScreen] = useState<LabScreen>('home');
  const [mode, setMode] = useState<'bots' | 'online' | 'lan'>('bots');
  const [roomCode, setRoomCode] = useState<string>('DHK-29A-74K');
  const [locked, setLocked] = useState(false);
  const [nickname, setNickname] = useState(defaultNickname);
  const [avatarKey, setAvatarKey] = useState('p1');
  const [lang, setLang] = useState<LabLang>('en');
  const [soundOn, setSoundOn] = useState(true);
  const [vibrateOn, setVibrateOn] = useState(true);
  const [fourColor, setFourColor] = useState(false);
  const [rules, setRules] = useState<GameRules>({ ...DEFAULT_RULES, allowSeventhCardTrump: true, allowSingleHand: true });
  const [mySeat, setMySeat] = useState<Seat>(0);
  const [match, setMatch] = useState<MatchState | null>(null);
  const [lastEvents, setLastEvents] = useState<readonly GameEvent[]>([]);
  const [eventLog, setEventLog] = useState<readonly string[]>([]);
  const [activeSpeech, setActiveSpeech] = useState<Partial<Record<Seat, string>>>({});
  const [turnSecondsLeft, setTurnSecondsLeft] = useState<number>(30);
  const botTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechTimersRef = useRef<Partial<Record<Seat, ReturnType<typeof setTimeout>>>>({});
  const demoLockedRef = useRef<boolean>(false);

  const seats = useMemo(() => makeSeats(mySeat, nickname, avatarKey), [mySeat, nickname, avatarKey]);
  const seatLabel = useCallback(
    (seat: Seat) => seats.find((s) => s.seat === seat)?.name ?? `Seat ${seat + 1}`,
    [seats]
  );

  const flashSpeech = useCallback((seat: Seat, text: string) => {
    setActiveSpeech((prev) => ({ ...prev, [seat]: text }));
    const old = speechTimersRef.current[seat];
    if (old) clearTimeout(old);
    speechTimersRef.current[seat] = setTimeout(() => {
      setActiveSpeech((prev) => {
        const next = { ...prev };
        delete next[seat];
        return next;
      });
    }, 2200);
  }, []);

  const clearBotTimer = () => {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  };

  const pushEvents = useCallback(
    (evs: readonly GameEvent[]) => {
      setLastEvents(evs);
      const lines = evs.map((e) => describeEvent(e, seatLabel));
      setEventLog((prev) => [...lines, ...prev].slice(0, 24));
      for (const e of evs) {
        if (e.type === 'BID_PLACED') flashSpeech(e.seat, `Bid ${e.amount}`);
        if (e.type === 'BID_PASSED') flashSpeech(e.seat, 'Pass');
        if (e.type === 'DOUBLED') flashSpeech(e.seat, 'Double ×2!');
        if (e.type === 'REDOUBLED') flashSpeech(e.seat, 'Redouble ×4!');
        if (e.type === 'TRUMP_REVEALED') flashSpeech(e.bySeat, `Trump ${SUIT_CHAR[e.suit]}!`);
        if (e.type === 'PAIR_DECLARED') flashSpeech(e.seat, 'Pair K+Q!');
        if (e.type === 'TRICK_WON') flashSpeech(e.winner, `+${e.points} pts`);
      }
    },
    [flashSpeech, seatLabel]
  );

  const startBotsMatch = useCallback(() => {
    demoLockedRef.current = false;
    clearBotTimer();
    const seed = Math.floor(Date.now() % 999999);
    let next = createMatch(rules, seed);
    const res = applyAction(next, next.hand?.turnSeat ?? 0, { type: 'START_HAND' });
    if (res.ok) {
      next = res.state;
      pushEvents(res.events);
    }
    setMode('bots');
    setRoomCode('BOT-TABLE');
    setMatch(next);
    setScreen('table');
    setTurnSecondsLeft(rules.turnTimerSeconds || 30);
  }, [rules, pushEvents]);

  const createLobby = useCallback(
    (m: 'online' | 'lan' = 'online') => {
      demoLockedRef.current = false;
      clearBotTimer();
      setMode(m);
      setRoomCode(m === 'lan' ? 'WIFI-29A-LOCAL' : makeRoomCode(Date.now()));
      setMatch(null);
      setScreen('lobby');
    },
    []
  );

  const joinLobby = useCallback((code: string) => {
    demoLockedRef.current = false;
    clearBotTimer();
    setMode('online');
    setRoomCode(code.trim().toUpperCase() || makeRoomCode(Date.now() + 7));
    setMatch(null);
    setScreen('lobby');
  }, []);

  const startMatchFromLobby = useCallback(() => {
    startBotsMatch();
  }, [startBotsMatch]);

  const leaveToHome = useCallback(() => {
    demoLockedRef.current = false;
    clearBotTimer();
    setMatch(null);
    setEventLog([]);
    setActiveSpeech({});
    setScreen('home');
  }, []);

  const updateRules = useCallback((partial: Partial<GameRules>) => {
    setRules((prev) => ({ ...prev, ...partial }));
  }, []);

  const moveToSeat = useCallback((seat: Seat) => {
    setMySeat(seat);
  }, []);

  const dispatch = useCallback(
    (action: GameAction) => {
      demoLockedRef.current = false;
      setMatch((prev) => {
        if (!prev || !prev.hand) return prev;
        const res = applyAction(prev, mySeat, action);
        if (!res.ok) return prev;
        pushEvents(res.events);
        setTurnSecondsLeft(prev.rules.turnTimerSeconds || 30);
        return res.state;
      });
    },
    [mySeat, pushEvents]
  );

  const nextHand = useCallback(() => {
    demoLockedRef.current = false;
    setMatch((prev) => {
      if (!prev) return prev;
      const res = applyAction(prev, prev.hand?.turnSeat ?? mySeat, { type: 'START_HAND' });
      if (!res.ok) return prev;
      pushEvents(res.events);
      setTurnSecondsLeft(prev.rules.turnTimerSeconds || 30);
      return res.state;
    });
  }, [mySeat, pushEvents]);

  const rematch = useCallback(() => {
    startBotsMatch();
  }, [startBotsMatch]);

  const sendEmote = useCallback(
    (text: string) => {
      flashSpeech(mySeat, text);
    },
    [flashSpeech, mySeat]
  );

  // Automatic bot turns when playing
  useEffect(() => {
    clearBotTimer();
    if (screen !== 'table' || !match || !match.hand || demoLockedRef.current) return;
    const hand = match.hand;
    if (hand.phase === 'WAITING_DEAL' || hand.phase === 'HAND_OVER' || hand.phase === 'MATCH_OVER') return;
    if (hand.turnSeat === mySeat) return;

    const delay = hand.phase === 'PLAYING' && hand.currentTrick.plays.length === 0 && hand.completedTricks.length > 0 ? 750 : 520;
    botTimerRef.current = setTimeout(() => {
      setMatch((prev) => {
        if (!prev || !prev.hand || prev.hand.turnSeat === mySeat || demoLockedRef.current) return prev;
        if (prev.hand.phase === 'WAITING_DEAL' || prev.hand.phase === 'HAND_OVER' || prev.hand.phase === 'MATCH_OVER') return prev;
        const action = chooseBotAction(redactStateForSeat(prev, prev.hand.turnSeat));
        const res = applyAction(prev, prev.hand.turnSeat, action);
        if (!res.ok) return prev;
        pushEvents(res.events);
        setTurnSecondsLeft(prev.rules.turnTimerSeconds || 30);
        return res.state;
      });
    }, delay);

    return clearBotTimer;
  }, [match, mySeat, screen, pushEvents]);

  // Countdown tick for turn timer display
  useEffect(() => {
    if (screen !== 'table' || !match?.hand) return;
    if (match.hand.phase === 'HAND_OVER' || match.hand.phase === 'MATCH_OVER') return;
    const id = setInterval(() => {
      setTurnSecondsLeft((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [screen, match?.hand?.phase, match?.hand?.turnSeat]);

  // Demo scene jump (for gallery preview buttons & side-by-side inspection)
  const jumpToScene = useCallback(
    (scene: LabDemoScene) => {
      clearBotTimer();
      if (scene === 'home') {
        demoLockedRef.current = false;
        setMatch(null);
        setScreen('home');
        return;
      }
      if (scene === 'lobby') {
        demoLockedRef.current = false;
        setMode('online');
        setRoomCode('DHK-29A-74K');
        setMatch(null);
        setScreen('lobby');
        return;
      }
      demoLockedRef.current = scene === 'handover';
      const base = createMatch(rules, 202629);
      const targetPhase =
        scene === 'bidding' ? 'BIDDING' : scene === 'playing' ? 'PLAYING' : 'HAND_OVER';
      const advanced = advanceMatchUntilHuman(base, mySeat, targetPhase);
      setMode('bots');
      setRoomCode('BOT-TABLE');
      setMatch(advanced);
      setScreen('table');
      setTurnSecondsLeft(24);
      if (scene === 'bidding') {
        setActiveSpeech({ 1: 'Bid 16', 2: 'Pass' });
      } else if (scene === 'playing') {
        setActiveSpeech({ 1: 'Your lead!' });
      } else {
        setActiveSpeech({});
      }
      setEventLog([
        'Demo scene loaded — click any action to play live',
        ...(advanced.hand?.completedTricks.slice(-2).map((tr) => `Trick #${tr.index + 1} won by ${seatLabel(tr.winner ?? 0)} (+${tr.points})`) ?? [])
      ]);
    },
    [mySeat, rules, seatLabel]
  );

  // Listen for gallery postMessage commands
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      const data = ev.data as { type?: string; scene?: LabDemoScene } | null;
      if (data?.type === 'twenty9-demo-scene' && data.scene) {
        jumpToScene(data.scene);
      }
    };
    window.addEventListener('message', onMsg);
    // Support initial ?scene=bidding|playing|lobby|handover query param
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('scene') as LabDemoScene | null;
    if (initial && ['home', 'lobby', 'bidding', 'playing', 'handover'].includes(initial)) {
      jumpToScene(initial);
    }
    return () => window.removeEventListener('message', onMsg);
  }, [jumpToScene]);

  const view = useMemo(() => (match ? redactStateForSeat(match, mySeat) : null), [match, mySeat]);
  const hand = view?.hand ?? null;

  const sortedHand = useMemo(() => (hand ? sortHand(hand.myCards) : []), [hand]);
  const legalActions = hand?.legalActions ?? [];

  const legalPlayableIds = useMemo(() => {
    const s = new Set<string>();
    for (const a of legalActions) {
      if (a.type === 'PLAY_CARD') s.add(a.cardId);
    }
    return s;
  }, [legalActions]);

  const canBidAmounts = useMemo(
    () => legalActions.filter((a): a is { type: 'PLACE_BID'; amount: number } => a.type === 'PLACE_BID').map((a) => a.amount),
    [legalActions]
  );

  const hasAction = (type: GameAction['type']) => legalActions.some((a) => a.type === type);

  return {
    screen,
    setScreen,
    roomCode,
    mode,
    locked,
    setLocked,
    nickname,
    setNickname,
    lang,
    toggleLang: () => setLang((l) => (l === 'en' ? 'bn' : 'en')),
    soundOn,
    toggleSound: () => setSoundOn((v) => !v),
    vibrateOn,
    toggleVibrate: () => setVibrateOn((v) => !v),
    fourColor,
    toggleFourColor: () => setFourColor((v) => !v),
    avatarKey,
    setAvatarKey,
    friends: DEFAULT_FRIENDS,
    rules,
    updateRules,
    seats,
    mySeat,
    moveToSeat,
    startBotsMatch,
    createLobby,
    joinLobby,
    startMatchFromLobby,
    leaveToHome,
    view,
    sortedHand,
    legalPlayableIds,
    canBidAmounts,
    canPassBid: hasAction('PASS_BID'),
    canChooseTrump: legalActions.some((a) => a.type === 'CHOOSE_TRUMP'),
    canSeventhCard: hasAction('CHOOSE_TRUMP_SEVENTH_CARD'),
    canDouble: hasAction('DOUBLE'),
    canPassDouble: hasAction('PASS_DOUBLE'),
    canRedouble: hasAction('REDOUBLE'),
    canPassRedouble: hasAction('PASS_REDOUBLE'),
    canSingleHand: hasAction('DECLARE_SINGLE_HAND'),
    canRevealTrump: hasAction('ASK_REVEAL_TRUMP'),
    canDeclarePair: hasAction('DECLARE_PAIR'),
    isMyTurn: Boolean(hand && hand.turnSeat === mySeat),
    activeSpeech,
    lastEvents,
    eventLog,
    turnSecondsLeft,
    maxBid: getMaxBid(rules),
    dispatch,
    placeBid: (amount: number) => dispatch({ type: 'PLACE_BID', amount }),
    passBid: () => dispatch({ type: 'PASS_BID' }),
    chooseTrump: (suit: Suit) => dispatch({ type: 'CHOOSE_TRUMP', suit }),
    chooseSeventhCardTrump: () => dispatch({ type: 'CHOOSE_TRUMP_SEVENTH_CARD' }),
    playCard: (cardId: string) => dispatch({ type: 'PLAY_CARD', cardId }),
    revealTrump: () => dispatch({ type: 'ASK_REVEAL_TRUMP' }),
    declarePair: () => dispatch({ type: 'DECLARE_PAIR' }),
    nextHand,
    rematch,
    sendEmote,
    seatLabel,
    teamOfSeat: teamOf,
    partnerSeat: partnerOf(mySeat),
    leftSeat: ((mySeat + 1) % 4) as Seat,
    rightSeat: ((mySeat + 3) % 4) as Seat,
    pointsOf: cardPoints,
    jumpToScene
  };
}

export { nextSeat };
