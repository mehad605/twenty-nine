import {
  SUITS,
  cardPoints,
  compareCardsInTrick,
  createDeck,
  nextSeat,
  partnerOf,
  seatOrderFrom,
  sortHand,
  sumCardPoints,
  teamOf
} from './cards.js';
import { shuffleDeterministic } from './rng.js';
import {
  DEFAULT_RULES,
  type ActionResult,
  type Card,
  type GameAction,
  type GameEvent,
  type GameRules,
  type HandOutcome,
  type HandState,
  type MatchState,
  type PlayerView,
  type Seat,
  type Suit,
  type Team,
  type Trick
} from './types.js';

export function createMatch(
  rules: Partial<GameRules> = {},
  seed: number = 1
): MatchState {
  const mergedRules: GameRules = { ...DEFAULT_RULES, ...rules };
  return {
    rules: mergedRules,
    seed,
    rngState: seed | 0,
    teamScores: [0, 0],
    hand: null,
    winnerTeam: null,
    completedHandsCount: 0
  };
}

export function getMaxBid(rules: GameRules): number {
  return rules.lastTrickBonus ? 29 : 28;
}

export function computeEffectiveTarget(hand: HandState, rules: GameRules): number | null {
  if (hand.singleHandSeat !== null) return null;
  if (hand.highestBid === null || hand.highestBidder === null) return null;
  let target = hand.highestBid;
  if (hand.pairDeclaredByTeam !== null) {
    const biddingTeam = teamOf(hand.highestBidder);
    if (hand.pairDeclaredByTeam === biddingTeam) {
      target = Math.max(rules.minBid, target - 4);
    } else {
      target = Math.min(getMaxBid(rules), target + 4);
    }
  }
  return target;
}

function createEmptyTrick(index: number, leader: Seat): Trick {
  return {
    index,
    leader,
    ledSuit: null,
    plays: [],
    winner: null,
    points: 0,
    trumpRevealedDuringTrick: false
  };
}

function getPlayableCardsInHand(hand: HandState, seat: Seat): readonly Card[] {
  const cards = hand.hands[seat];
  // If 7th-card trump is still hidden, bidder cannot play the 7th card unless it is their last card.
  if (
    hand.seventhCardId !== null &&
    !hand.trumpRevealed &&
    seat === hand.highestBidder &&
    cards.length > 1
  ) {
    return cards.filter((c) => c.id !== hand.seventhCardId);
  }
  return cards;
}

function canSeatDeclarePair(hand: HandState, seat: Seat, rules: GameRules): boolean {
  if (hand.phase !== 'PLAYING') return false;
  if (hand.singleHandSeat !== null) return false;
  if (!hand.trumpRevealed || hand.trumpSuit === null) return false;
  if (hand.pairDeclaredByTeam !== null) return false;
  if (hand.turnSeat !== seat) return false;

  const myCards = hand.hands[seat];
  const hasK = myCards.some((c) => c.suit === hand.trumpSuit && c.rank === 'K');
  const hasQ = myCards.some((c) => c.suit === hand.trumpSuit && c.rank === 'Q');
  if (!hasK || !hasQ) return false;

  if (rules.pairTiming === 'AFTER_TEAM_TRICK_WIN') {
    const myTeam = teamOf(seat);
    const teamWonATrick = hand.completedTricks.some(
      (t) => t.winner !== null && teamOf(t.winner) === myTeam
    );
    if (!teamWonATrick) return false;
  }
  return true;
}

function getCurrentWinningPlay(trick: Trick, activeTrump: Suit | null) {
  if (trick.plays.length === 0 || trick.ledSuit === null) return null;
  let best = trick.plays[0]!;
  for (let i = 1; i < trick.plays.length; i++) {
    const candidate = trick.plays[i]!;
    if (compareCardsInTrick(candidate.card, best.card, trick.ledSuit, activeTrump) > 0) {
      best = candidate;
    }
  }
  return best;
}

export function getLegalActions(state: MatchState, seat: Seat): GameAction[] {
  if (state.winnerTeam !== null) return [];

  if (state.hand === null || state.hand.phase === 'HAND_OVER' || state.hand.phase === 'WAITING_DEAL') {
    return [{ type: 'START_HAND' }];
  }

  const hand = state.hand;
  const rules = state.rules;
  if (hand.turnSeat !== seat) return [];

  switch (hand.phase) {
    case 'BIDDING': {
      const actions: GameAction[] = [];
      const minNext = hand.highestBid === null ? rules.minBid : hand.highestBid + 1;
      const maxBid = getMaxBid(rules);
      for (let b = minNext; b <= maxBid; b++) {
        actions.push({ type: 'PLACE_BID', amount: b });
      }
      // Check if dealer is forced to bid when everyone else passed
      const isForcedDealer =
        rules.allPassAction === 'FORCED_DEALER_MIN_BID' &&
        hand.highestBid === null &&
        seat === hand.dealer &&
        hand.passedBidders.length === 3;
      if (!isForcedDealer) {
        actions.push({ type: 'PASS_BID' });
      }
      return actions;
    }

    case 'CHOOSE_TRUMP': {
      const actions: GameAction[] = SUITS.map((suit) => ({
        type: 'CHOOSE_TRUMP',
        suit
      }));
      if (rules.allowSeventhCardTrump) {
        actions.push({ type: 'CHOOSE_TRUMP_SEVENTH_CARD' });
      }
      return actions;
    }

    case 'DOUBLE_REDOUBLE': {
      const actions: GameAction[] = [];
      if (hand.doubleStage === 'DEFENDER_DOUBLE') {
        actions.push({ type: 'DOUBLE' }, { type: 'PASS_DOUBLE' });
        if (rules.allowSingleHand && hand.doubleLevel === 1) {
          actions.push({ type: 'DECLARE_SINGLE_HAND' });
        }
      } else if (hand.doubleStage === 'BIDDER_REDOUBLE') {
        actions.push({ type: 'REDOUBLE' }, { type: 'PASS_REDOUBLE' });
      }
      return actions;
    }

    case 'PLAYING': {
      const actions: GameAction[] = [];

      if (canSeatDeclarePair(hand, seat, rules)) {
        actions.push({ type: 'DECLARE_PAIR' });
      }

      const playable = getPlayableCardsInHand(hand, seat);
      const trick = hand.currentTrick;

      // Leading a trick
      if (trick.plays.length === 0 || trick.ledSuit === null) {
        for (const c of playable) {
          actions.push({ type: 'PLAY_CARD', cardId: c.id });
        }
        return actions;
      }

      // Following a trick: must follow led suit if able
      const matchingSuit = playable.filter((c) => c.suit === trick.ledSuit);
      if (matchingSuit.length > 0) {
        for (const c of matchingSuit) {
          actions.push({ type: 'PLAY_CARD', cardId: c.id });
        }
        return actions;
      }

      // Void in led suit
      if (hand.singleHandSeat !== null) {
        // No trump in single hand
        for (const c of playable) {
          actions.push({ type: 'PLAY_CARD', cardId: c.id });
        }
        return actions;
      }

      if (!hand.trumpRevealed) {
        actions.push({ type: 'ASK_REVEAL_TRUMP' });
        if (!rules.mustRevealWhenVoid) {
          for (const c of playable) {
            actions.push({ type: 'PLAY_CARD', cardId: c.id });
          }
        }
        return actions;
      }

      // Trump is already revealed and player is void in led suit
      const trumpSuit = hand.trumpSuit!;
      const trumpsInHand = playable.filter((c) => c.suit === trumpSuit);
      const justRevealedByMe =
        hand.trumpRevealedBySeat === seat &&
        hand.trumpRevealedOnTrickIndex === hand.completedTricks.length;

      const currentBest = getCurrentWinningPlay(trick, trumpSuit);
      const trumpAlreadyWinning =
        currentBest !== null && currentBest.card.suit === trumpSuit;

      if (justRevealedByMe) {
        // Pagat rule: player who asked for trump to be revealed MUST play a trump if they hold one
        if (trumpsInHand.length > 0) {
          if (rules.mustOvertrump && trumpAlreadyWinning) {
            const overtrumps = trumpsInHand.filter(
              (c) => compareCardsInTrick(c, currentBest.card, trick.ledSuit!, trumpSuit) > 0
            );
            const allowed = overtrumps.length > 0 ? overtrumps : trumpsInHand;
            for (const c of allowed) actions.push({ type: 'PLAY_CARD', cardId: c.id });
            return actions;
          }
          for (const c of trumpsInHand) actions.push({ type: 'PLAY_CARD', cardId: c.id });
          return actions;
        }
        // Has no trump: may play any card
        for (const c of playable) actions.push({ type: 'PLAY_CARD', cardId: c.id });
        return actions;
      }

      // Normal play when trump is already revealed and void in led suit
      if (rules.mustOvertrump && trumpAlreadyWinning && trumpsInHand.length > 0) {
        const overtrumps = trumpsInHand.filter(
          (c) => compareCardsInTrick(c, currentBest.card, trick.ledSuit!, trumpSuit) > 0
        );
        if (overtrumps.length > 0) {
          // Player may overtrump OR discard non-trump; cannot undertrump when able to overtrump
          const nonTrumps = playable.filter((c) => c.suit !== trumpSuit);
          for (const c of [...overtrumps, ...nonTrumps]) {
            actions.push({ type: 'PLAY_CARD', cardId: c.id });
          }
          return actions;
        }
      }

      for (const c of playable) {
        actions.push({ type: 'PLAY_CARD', cardId: c.id });
      }
      return actions;
    }

    default:
      return [];
  }
}

function actionsEqual(a: GameAction, b: GameAction): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'PLACE_BID' && b.type === 'PLACE_BID') return a.amount === b.amount;
  if (a.type === 'CHOOSE_TRUMP' && b.type === 'CHOOSE_TRUMP') return a.suit === b.suit;
  if (a.type === 'PLAY_CARD' && b.type === 'PLAY_CARD') return a.cardId === b.cardId;
  return true;
}

function startNewHand(state: MatchState): ActionResult {
  const rules = state.rules;
  const handNumber = state.hand === null ? 1 : state.hand.handNumber + 1;
  const dealer: Seat =
    state.hand === null ? 0 : nextSeat(state.hand.dealer, rules.direction);
  const firstTurn = nextSeat(dealer, rules.direction);

  const { shuffled, nextState: nextRng } = shuffleDeterministic(createDeck(), state.rngState);

  const dealOrder = seatOrderFrom(firstTurn, rules.direction);
  const handsArr: [Card[], Card[], Card[], Card[]] = [[], [], [], []];
  let idx = 0;
  for (const s of dealOrder) {
    handsArr[s] = sortHand(shuffled.slice(idx, idx + 4));
    idx += 4;
  }
  const deckRemaining = shuffled.slice(16);

  const events: GameEvent[] = [{ type: 'HAND_STARTED', handNumber, dealer }];

  // Check zero-point initial 4-card hand redeal
  if (rules.redealZeroPointInitialHand) {
    for (const s of dealOrder) {
      if (sumCardPoints(handsArr[s]) === 0) {
        const outcome: HandOutcome = {
          type: 'REDEAL',
          reason: 'ZERO_POINT_INITIAL_HAND',
          triggeredBySeat: s
        };
        const hand: HandState = {
          handNumber,
          dealer,
          phase: 'HAND_OVER',
          turnSeat: firstTurn,
          deckRemaining,
          hands: [handsArr[0], handsArr[1], handsArr[2], handsArr[3]],
          highestBid: null,
          highestBidder: null,
          passedBidders: [],
          bidHistory: [],
          trumpSuit: null,
          trumpRevealed: false,
          trumpRevealedBySeat: null,
          trumpRevealedOnTrickIndex: null,
          seventhCardId: null,
          singleHandSeat: null,
          doubleLevel: 1,
          doubleStage: 'DONE',
          doubleRespondedSeats: [],
          pairDeclaredBySeat: null,
          pairDeclaredByTeam: null,
          completedTricks: [],
          currentTrick: createEmptyTrick(0, firstTurn),
          teamCardPoints: [0, 0],
          outcome
        };
        events.push({ type: 'HAND_ENDED', outcome });
        return {
          ok: true,
          state: { ...state, rngState: nextRng, hand },
          events
        };
      }
    }
  }

  const hand: HandState = {
    handNumber,
    dealer,
    phase: 'BIDDING',
    turnSeat: firstTurn,
    deckRemaining,
    hands: [handsArr[0], handsArr[1], handsArr[2], handsArr[3]],
    highestBid: null,
    highestBidder: null,
    passedBidders: [],
    bidHistory: [],
    trumpSuit: null,
    trumpRevealed: false,
    trumpRevealedBySeat: null,
    trumpRevealedOnTrickIndex: null,
    seventhCardId: null,
    singleHandSeat: null,
    doubleLevel: 1,
    doubleStage: 'DEFENDER_DOUBLE',
    doubleRespondedSeats: [],
    pairDeclaredBySeat: null,
    pairDeclaredByTeam: null,
    completedTricks: [],
    currentTrick: createEmptyTrick(0, firstTurn),
    teamCardPoints: [0, 0],
    outcome: null
  };

  return {
    ok: true,
    state: { ...state, rngState: nextRng, hand },
    events
  };
}

function dealRoundTwoAndAdvance(
  state: MatchState,
  hand: HandState,
  events: GameEvent[]
): ActionResult {
  const rules = state.rules;
  const firstTurn = nextSeat(hand.dealer, rules.direction);
  const dealOrder = seatOrderFrom(firstTurn, rules.direction);

  const newHands: [Card[], Card[], Card[], Card[]] = [
    [...hand.hands[0]],
    [...hand.hands[1]],
    [...hand.hands[2]],
    [...hand.hands[3]]
  ];

  let idx = 0;
  let seventhCard: Card | null = null;
  for (const s of dealOrder) {
    const batch = hand.deckRemaining.slice(idx, idx + 4);
    idx += 4;
    if (hand.seventhCardId === '__PENDING__' && s === hand.highestBidder) {
      // 7th card dealt to bidder is the 3rd card of round 2 (index 2)
      seventhCard = batch[2]!;
    }
    newHands[s] = sortHand([...newHands[s], ...batch]);
  }

  const resolvedTrumpSuit: Suit =
    seventhCard !== null ? seventhCard.suit : hand.trumpSuit!;
  const resolvedSeventhCardId: string | null =
    seventhCard !== null ? seventhCard.id : null;

  events.push({ type: 'ROUND_2_DEALT' });

  const baseHand: HandState = {
    ...hand,
    deckRemaining: [],
    hands: [newHands[0], newHands[1], newHands[2], newHands[3]],
    trumpSuit: resolvedTrumpSuit,
    seventhCardId: resolvedSeventhCardId
  };

  // Check post-deal redeal conditions
  // 1. All 4 Jacks in one hand
  if (rules.redealFourJacks) {
    for (const s of dealOrder) {
      const jacks = newHands[s].filter((c) => c.rank === 'J').length;
      if (jacks === 4) {
        const outcome: HandOutcome = {
          type: 'REDEAL',
          reason: 'FOUR_JACKS',
          triggeredBySeat: s
        };
        events.push({ type: 'HAND_ENDED', outcome });
        return {
          ok: true,
          state: { ...state, hand: { ...baseHand, phase: 'HAND_OVER', outcome } },
          events
        };
      }
    }
  }

  // 2. Bidder has 0 trumps
  const bidder = hand.highestBidder!;
  if (rules.redealBidderNoTrump && resolvedSeventhCardId === null) {
    const bidderTrumps = newHands[bidder].filter((c) => c.suit === resolvedTrumpSuit);
    if (bidderTrumps.length === 0) {
      const outcome: HandOutcome = {
        type: 'REDEAL',
        reason: 'BIDDER_NO_TRUMP',
        triggeredBySeat: bidder
      };
      events.push({ type: 'HAND_ENDED', outcome });
      return {
        ok: true,
        state: { ...state, hand: { ...baseHand, phase: 'HAND_OVER', outcome } },
        events
      };
    }
  }

  // 3. 7th-card trump: Pagat rule — annul if bidder has no other point-scoring trump card besides 7th card
  if (resolvedSeventhCardId !== null) {
    const otherPointTrumps = newHands[bidder].filter(
      (c) =>
        c.id !== resolvedSeventhCardId &&
        c.suit === resolvedTrumpSuit &&
        cardPoints(c) > 0
    );
    if (otherPointTrumps.length === 0) {
      const outcome: HandOutcome = {
        type: 'REDEAL',
        reason: 'SEVENTH_CARD_NO_OTHER_TRUMP_POINT',
        triggeredBySeat: bidder
      };
      events.push({ type: 'HAND_ENDED', outcome });
      return {
        ok: true,
        state: { ...state, hand: { ...baseHand, phase: 'HAND_OVER', outcome } },
        events
      };
    }
  }

  // Advance to DOUBLE_REDOUBLE or PLAYING
  if (rules.allowDoubleRedouble) {
    const firstDefender = nextSeat(bidder, rules.direction);
    return {
      ok: true,
      state: {
        ...state,
        hand: {
          ...baseHand,
          phase: 'DOUBLE_REDOUBLE',
          turnSeat: firstDefender,
          doubleStage: 'DEFENDER_DOUBLE',
          doubleRespondedSeats: []
        }
      },
      events
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      hand: {
        ...baseHand,
        phase: 'PLAYING',
        turnSeat: firstTurn,
        doubleStage: 'DONE',
        currentTrick: createEmptyTrick(0, firstTurn)
      }
    },
    events
  };
}

function nextActiveSeatInTrick(hand: HandState, seat: Seat, rules: GameRules): Seat {
  let candidate = nextSeat(seat, rules.direction);
  if (hand.singleHandSeat !== null) {
    const skippedPartner = partnerOf(hand.singleHandSeat);
    if (candidate === skippedPartner) {
      candidate = nextSeat(candidate, rules.direction);
    }
  }
  return candidate;
}

function finalizeScoredHand(
  state: MatchState,
  hand: HandState,
  events: GameEvent[]
): ActionResult {
  const rules = state.rules;
  const isSingleHand = hand.singleHandSeat !== null;

  let outcome: HandOutcome;
  let newScores: [number, number] = [state.teamScores[0], state.teamScores[1]];

  if (isSingleHand) {
    const soloTeam = teamOf(hand.singleHandSeat!);
    const wonAll = hand.completedTricks.every(
      (t) => t.winner === hand.singleHandSeat
    );
    const delta = wonAll ? 3 : -3;
    newScores[soloTeam] += delta;
    outcome = {
      type: 'SCORED',
      biddingTeam: soloTeam,
      effectiveTarget: 28,
      bidderPoints: hand.teamCardPoints[soloTeam],
      defenderPoints: hand.teamCardPoints[(1 - soloTeam) as Team],
      madeContract: wonAll,
      gamePointsDelta: delta,
      isSingleHand: true
    };
  } else {
    const biddingTeam = teamOf(hand.highestBidder!);
    const defendingTeam = (1 - biddingTeam) as Team;
    const effectiveTarget = computeEffectiveTarget(hand, rules)!;
    const bidderPoints = hand.teamCardPoints[biddingTeam];
    const defenderPoints = hand.teamCardPoints[defendingTeam];
    const madeContract = bidderPoints >= effectiveTarget;

    const autoDoubleMult =
      rules.autoDoubleHighBid && (hand.highestBid ?? 0) >= 21 ? 2 : 1;
    const stake = hand.doubleLevel * autoDoubleMult;
    const delta = madeContract ? stake : -stake;

    newScores[biddingTeam] += delta;
    outcome = {
      type: 'SCORED',
      biddingTeam,
      effectiveTarget,
      bidderPoints,
      defenderPoints,
      madeContract,
      gamePointsDelta: delta,
      isSingleHand: false
    };
  }

  events.push({ type: 'HAND_ENDED', outcome });

  const target = rules.matchTargetScore;
  let winnerTeam: Team | null = null;
  if (newScores[0] >= target || newScores[1] <= -target) {
    winnerTeam = 0;
  } else if (newScores[1] >= target || newScores[0] <= -target) {
    winnerTeam = 1;
  }

  const nextPhase = winnerTeam !== null ? 'MATCH_OVER' : 'HAND_OVER';
  if (winnerTeam !== null) {
    events.push({ type: 'MATCH_ENDED', winnerTeam });
  }

  return {
    ok: true,
    state: {
      ...state,
      teamScores: newScores,
      winnerTeam,
      completedHandsCount: state.completedHandsCount + 1,
      hand: {
        ...hand,
        phase: nextPhase,
        outcome
      }
    },
    events
  };
}

export function applyAction(
  state: MatchState,
  seat: Seat,
  action: GameAction
): ActionResult {
  if (state.winnerTeam !== null) {
    return { ok: false, error: 'Match is already over' };
  }

  if (action.type === 'START_HAND') {
    if (
      state.hand !== null &&
      state.hand.phase !== 'HAND_OVER' &&
      state.hand.phase !== 'WAITING_DEAL'
    ) {
      return { ok: false, error: 'Cannot start a new hand while a hand is in progress' };
    }
    return startNewHand(state);
  }

  const legal = getLegalActions(state, seat);
  if (!legal.some((a) => actionsEqual(a, action))) {
    return { ok: false, error: `Illegal action ${action.type} for seat ${seat}` };
  }

  const hand = state.hand!;
  const rules = state.rules;
  const events: GameEvent[] = [];

  switch (action.type) {
    case 'PLACE_BID': {
      const bidHistory = [...hand.bidHistory, { seat, bid: action.amount as number }];
      events.push({ type: 'BID_PLACED', seat, amount: action.amount });

      // Find next active bidder (skipping passed bidders)
      const activeBidders = ([0, 1, 2, 3] as Seat[]).filter(
        (s) => !hand.passedBidders.includes(s)
      );

      // If only 1 active bidder remains (this bidder), or max bid reached -> bidding ends
      if (activeBidders.length === 1 || action.amount >= getMaxBid(rules)) {
        return {
          ok: true,
          state: {
            ...state,
            hand: {
              ...hand,
              highestBid: action.amount,
              highestBidder: seat,
              bidHistory,
              phase: 'CHOOSE_TRUMP',
              turnSeat: seat
            }
          },
          events
        };
      }

      // Advance to next non-passed seat
      let next = nextSeat(seat, rules.direction);
      while (hand.passedBidders.includes(next)) {
        next = nextSeat(next, rules.direction);
      }

      return {
        ok: true,
        state: {
          ...state,
          hand: {
            ...hand,
            highestBid: action.amount,
            highestBidder: seat,
            bidHistory,
            turnSeat: next
          }
        },
        events
      };
    }

    case 'PASS_BID': {
      const passedBidders = [...hand.passedBidders, seat];
      const bidHistory = [...hand.bidHistory, { seat, bid: 'PASS' as const }];
      events.push({ type: 'BID_PASSED', seat });

      const remaining = ([0, 1, 2, 3] as Seat[]).filter(
        (s) => !passedBidders.includes(s)
      );

      // All 4 passed -> redeal
      if (remaining.length === 0) {
        const outcome: HandOutcome = {
          type: 'REDEAL',
          reason: 'ALL_PASS',
          triggeredBySeat: null
        };
        events.push({ type: 'HAND_ENDED', outcome });
        return {
          ok: true,
          state: {
            ...state,
            hand: {
              ...hand,
              passedBidders,
              bidHistory,
              phase: 'HAND_OVER',
              outcome
            }
          },
          events
        };
      }

      // Only 1 remaining and they already hold the highest bid -> they win the auction
      if (remaining.length === 1 && hand.highestBidder === remaining[0]) {
        return {
          ok: true,
          state: {
            ...state,
            hand: {
              ...hand,
              passedBidders,
              bidHistory,
              phase: 'CHOOSE_TRUMP',
              turnSeat: hand.highestBidder
            }
          },
          events
        };
      }

      // Advance to next non-passed seat
      let next = nextSeat(seat, rules.direction);
      while (passedBidders.includes(next)) {
        next = nextSeat(next, rules.direction);
      }

      return {
        ok: true,
        state: {
          ...state,
          hand: {
            ...hand,
            passedBidders,
            bidHistory,
            turnSeat: next
          }
        },
        events
      };
    }

    case 'CHOOSE_TRUMP': {
      events.push({ type: 'TRUMP_CHOSEN', seat, isSeventhCard: false });
      const updatedHand: HandState = {
        ...hand,
        trumpSuit: action.suit,
        seventhCardId: null
      };
      return dealRoundTwoAndAdvance(state, updatedHand, events);
    }

    case 'CHOOSE_TRUMP_SEVENTH_CARD': {
      events.push({ type: 'TRUMP_CHOSEN', seat, isSeventhCard: true });
      const updatedHand: HandState = {
        ...hand,
        trumpSuit: null,
        seventhCardId: '__PENDING__'
      };
      return dealRoundTwoAndAdvance(state, updatedHand, events);
    }

    case 'DECLARE_SINGLE_HAND': {
      events.push({ type: 'SINGLE_HAND_DECLARED', seat });
      return {
        ok: true,
        state: {
          ...state,
          hand: {
            ...hand,
            singleHandSeat: seat,
            trumpSuit: null,
            trumpRevealed: true,
            doubleStage: 'DONE',
            phase: 'PLAYING',
            turnSeat: seat,
            currentTrick: createEmptyTrick(0, seat)
          }
        },
        events
      };
    }

    case 'DOUBLE': {
      events.push({ type: 'DOUBLED', seat });
      return {
        ok: true,
        state: {
          ...state,
          hand: {
            ...hand,
            doubleLevel: 2,
            doubleStage: 'BIDDER_REDOUBLE',
            doubleRespondedSeats: [],
            turnSeat: hand.highestBidder!
          }
        },
        events
      };
    }

    case 'PASS_DOUBLE': {
      const responded = [...hand.doubleRespondedSeats, seat];
      if (responded.length >= 2) {
        const firstLead = nextSeat(hand.dealer, rules.direction);
        return {
          ok: true,
          state: {
            ...state,
            hand: {
              ...hand,
              doubleStage: 'DONE',
              doubleRespondedSeats: responded,
              phase: 'PLAYING',
              turnSeat: firstLead,
              currentTrick: createEmptyTrick(0, firstLead)
            }
          },
          events
        };
      }
      return {
        ok: true,
        state: {
          ...state,
          hand: {
            ...hand,
            doubleRespondedSeats: responded,
            turnSeat: partnerOf(seat)
          }
        },
        events
      };
    }

    case 'REDOUBLE': {
      events.push({ type: 'REDOUBLED', seat });
      const firstLead = nextSeat(hand.dealer, rules.direction);
      return {
        ok: true,
        state: {
          ...state,
          hand: {
            ...hand,
            doubleLevel: 4,
            doubleStage: 'DONE',
            phase: 'PLAYING',
            turnSeat: firstLead,
            currentTrick: createEmptyTrick(0, firstLead)
          }
        },
        events
      };
    }

    case 'PASS_REDOUBLE': {
      const responded = [...hand.doubleRespondedSeats, seat];
      if (responded.length >= 2) {
        const firstLead = nextSeat(hand.dealer, rules.direction);
        return {
          ok: true,
          state: {
            ...state,
            hand: {
              ...hand,
              doubleStage: 'DONE',
              doubleRespondedSeats: responded,
              phase: 'PLAYING',
              turnSeat: firstLead,
              currentTrick: createEmptyTrick(0, firstLead)
            }
          },
          events
        };
      }
      return {
        ok: true,
        state: {
          ...state,
          hand: {
            ...hand,
            doubleRespondedSeats: responded,
            turnSeat: partnerOf(seat)
          }
        },
        events
      };
    }

    case 'ASK_REVEAL_TRUMP': {
      const suit = hand.trumpSuit!;
      events.push({ type: 'TRUMP_REVEALED', bySeat: seat, suit });
      return {
        ok: true,
        state: {
          ...state,
          hand: {
            ...hand,
            trumpRevealed: true,
            trumpRevealedBySeat: seat,
            trumpRevealedOnTrickIndex: hand.completedTricks.length,
            currentTrick: {
              ...hand.currentTrick,
              trumpRevealedDuringTrick: true
            }
          }
        },
        events
      };
    }

    case 'DECLARE_PAIR': {
      const team = teamOf(seat);
      const updatedHand: HandState = {
        ...hand,
        pairDeclaredBySeat: seat,
        pairDeclaredByTeam: team
      };
      const newTarget = computeEffectiveTarget(updatedHand, rules)!;
      events.push({ type: 'PAIR_DECLARED', seat, team, newTarget });
      return {
        ok: true,
        state: {
          ...state,
          hand: updatedHand
        },
        events
      };
    }

    case 'PLAY_CARD': {
      const seatCards = hand.hands[seat];
      const card = seatCards.find((c) => c.id === action.cardId)!;
      const newSeatCards = seatCards.filter((c) => c.id !== action.cardId);
      const newHands: [readonly Card[], readonly Card[], readonly Card[], readonly Card[]] = [
        seat === 0 ? newSeatCards : hand.hands[0],
        seat === 1 ? newSeatCards : hand.hands[1],
        seat === 2 ? newSeatCards : hand.hands[2],
        seat === 3 ? newSeatCards : hand.hands[3]
      ];

      events.push({ type: 'CARD_PLAYED', seat, card });

      const trick = hand.currentTrick;
      const ledSuit = trick.ledSuit ?? card.suit;
      const plays = [...trick.plays, { seat, card }];
      const expectedPlays = hand.singleHandSeat !== null ? 3 : 4;

      if (plays.length < expectedPlays) {
        const nextTurn = nextActiveSeatInTrick(hand, seat, rules);
        return {
          ok: true,
          state: {
            ...state,
            hand: {
              ...hand,
              hands: newHands,
              turnSeat: nextTurn,
              currentTrick: {
                ...trick,
                ledSuit,
                plays
              }
            }
          },
          events
        };
      }

      // Trick complete!
      const activeTrump =
        hand.singleHandSeat !== null
          ? null
          : hand.trumpRevealed
            ? hand.trumpSuit
            : null;

      let winningPlay = plays[0]!;
      for (let i = 1; i < plays.length; i++) {
        const p = plays[i]!;
        if (compareCardsInTrick(p.card, winningPlay.card, ledSuit, activeTrump) > 0) {
          winningPlay = p;
        }
      }

      const trickIndex = hand.completedTricks.length;
      const isLastTrick = trickIndex === 7;
      const rawPoints = plays.reduce((acc, p) => acc + cardPoints(p.card), 0);
      const bonus = isLastTrick && rules.lastTrickBonus && hand.singleHandSeat === null ? 1 : 0;
      const totalTrickPoints = rawPoints + bonus;

      const finishedTrick: Trick = {
        ...trick,
        ledSuit,
        plays,
        winner: winningPlay.seat,
        points: totalTrickPoints
      };

      const winnerTeam = teamOf(winningPlay.seat);
      const teamCardPoints: [number, number] = [
        hand.teamCardPoints[0] + (winnerTeam === 0 ? totalTrickPoints : 0),
        hand.teamCardPoints[1] + (winnerTeam === 1 ? totalTrickPoints : 0)
      ];

      const completedTricks = [...hand.completedTricks, finishedTrick];
      events.push({
        type: 'TRICK_WON',
        trickIndex,
        winner: winningPlay.seat,
        points: totalTrickPoints
      });

      const updatedHand: HandState = {
        ...hand,
        hands: newHands,
        completedTricks,
        teamCardPoints,
        currentTrick: createEmptyTrick(trickIndex + 1, winningPlay.seat),
        turnSeat: winningPlay.seat
      };

      // Early end if Single Hand lost a trick
      if (
        hand.singleHandSeat !== null &&
        winningPlay.seat !== hand.singleHandSeat
      ) {
        return finalizeScoredHand(state, updatedHand, events);
      }

      if (completedTricks.length === 8) {
        return finalizeScoredHand(state, updatedHand, events);
      }

      return {
        ok: true,
        state: {
          ...state,
          hand: updatedHand
        },
        events
      };
    }
  }
}

/**
 * Produces a strictly redacted view for a single seat.
 * Guarantees no other player's cards and no unrevealed trump leak in the returned object.
 */
export function redactStateForSeat(state: MatchState, seat: Seat): PlayerView {
  const hand = state.hand;
  if (hand === null) {
    return {
      seat,
      team: teamOf(seat),
      rules: state.rules,
      teamScores: state.teamScores,
      winnerTeam: state.winnerTeam,
      completedHandsCount: state.completedHandsCount,
      hand: null
    };
  }

  const canSeeTrump =
    hand.trumpRevealed ||
    seat === hand.highestBidder ||
    hand.phase === 'HAND_OVER' ||
    hand.phase === 'MATCH_OVER';

  return {
    seat,
    team: teamOf(seat),
    rules: state.rules,
    teamScores: state.teamScores,
    winnerTeam: state.winnerTeam,
    completedHandsCount: state.completedHandsCount,
    hand: {
      handNumber: hand.handNumber,
      dealer: hand.dealer,
      phase: hand.phase,
      turnSeat: hand.turnSeat,
      myCards: hand.hands[seat],
      cardCounts: [
        hand.hands[0].length,
        hand.hands[1].length,
        hand.hands[2].length,
        hand.hands[3].length
      ],
      highestBid: hand.highestBid,
      highestBidder: hand.highestBidder,
      passedBidders: hand.passedBidders,
      bidHistory: hand.bidHistory,
      trumpRevealed: hand.trumpRevealed,
      visibleTrumpSuit: canSeeTrump ? hand.trumpSuit : null,
      trumpRevealedBySeat: hand.trumpRevealedBySeat,
      trumpRevealedOnTrickIndex: hand.trumpRevealedOnTrickIndex,
      isSeventhCardTrump: hand.seventhCardId !== null,
      myHiddenSeventhCardId:
        !hand.trumpRevealed && seat === hand.highestBidder ? hand.seventhCardId : null,
      singleHandSeat: hand.singleHandSeat,
      doubleLevel: hand.doubleLevel,
      doubleStage: hand.doubleStage,
      pairDeclaredBySeat: hand.pairDeclaredBySeat,
      pairDeclaredByTeam: hand.pairDeclaredByTeam,
      effectiveTarget: computeEffectiveTarget(hand, state.rules),
      completedTricks: hand.completedTricks,
      lastCompletedTrick:
        hand.completedTricks.length > 0
          ? hand.completedTricks[hand.completedTricks.length - 1]!
          : null,
      currentTrick: hand.currentTrick,
      teamCardPoints: hand.teamCardPoints,
      outcome: hand.outcome,
      legalActions: getLegalActions(state, seat)
    }
  };
}
