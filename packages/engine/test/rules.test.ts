import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES,
  applyAction,
  chooseBotAction,
  createDeck,
  createMatch,
  getLegalActions,
  redactStateForSeat,
  sortHand,
  sumCardPoints,
  type Card,
  type MatchState,
  type Seat
} from '../src/index.js';

function c(id: string): Card {
  const suit = id.slice(-1) as Card['suit'];
  const rank = id.slice(0, -1) as Card['rank'];
  return { id, suit, rank };
}

function advanceThroughBidding(state: MatchState, bid = 16, trump: Card['suit'] = 'S'): MatchState {
  let s = state;
  // First bidder bids
  const bidder = s.hand!.turnSeat;
  let r = applyAction(s, bidder, { type: 'PLACE_BID', amount: bid });
  expect(r.ok).toBe(true);
  if (!r.ok) throw new Error(r.error);
  s = r.state;

  // Remaining 3 pass
  for (let i = 0; i < 3; i++) {
    r = applyAction(s, s.hand!.turnSeat, { type: 'PASS_BID' });
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error(r.error);
    s = r.state;
  }

  expect(s.hand!.phase).toBe('CHOOSE_TRUMP');
  expect(s.hand!.turnSeat).toBe(bidder);
  r = applyAction(s, bidder, { type: 'CHOOSE_TRUMP', suit: trump });
  expect(r.ok).toBe(true);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe('Twenty-Nine Rules Engine', () => {
  it('has 32 cards totaling 28 card points', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(32);
    expect(sumCardPoints(deck)).toBe(28);
  });

  it('sorts hands right-to-left by H, S, D, C and within suit by J, 9, A, 10, K, Q, 8, 7', () => {
    const sorted = sortHand(createDeck());
    const rightToLeft = [...sorted].reverse();
    const expectedSuits = ['H', 'S', 'D', 'C'] as const;
    const expectedRanks = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'] as const;
    const expectedIds = expectedSuits.flatMap((s) => expectedRanks.map((r) => `${r}${s}`));
    expect(rightToLeft.map((card) => card.id)).toEqual(expectedIds);
  });

  it('is strictly deterministic for the same seed', () => {
    const m1 = applyAction(createMatch({}, 42), 0, { type: 'START_HAND' });
    const m2 = applyAction(createMatch({}, 42), 0, { type: 'START_HAND' });
    expect(m1).toEqual(m2);
  });

  it('handles counter-clockwise and clockwise turn order', () => {
    const ccw = applyAction(
      createMatch({ direction: 'CCW', redealZeroPointInitialHand: false }, 10),
      0,
      { type: 'START_HAND' }
    );
    expect(ccw.ok).toBe(true);
    if (ccw.ok) {
      // Dealer is 0 -> CCW next is 3
      expect(ccw.state.hand!.turnSeat).toBe(3);
    }

    const cw = applyAction(
      createMatch({ direction: 'CW', redealZeroPointInitialHand: false }, 10),
      0,
      { type: 'START_HAND' }
    );
    expect(cw.ok).toBe(true);
    if (cw.ok) {
      // Dealer is 0 -> CW next is 1
      expect(cw.state.hand!.turnSeat).toBe(1);
    }
  });

  it('redeals on all-pass when allPassAction is REDEAL and forces dealer when FORCED_DEALER_MIN_BID', () => {
    let r = applyAction(
      createMatch({ allPassAction: 'REDEAL', redealZeroPointInitialHand: false }, 7),
      0,
      { type: 'START_HAND' }
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    let s = r.state;
    for (let i = 0; i < 4; i++) {
      r = applyAction(s, s.hand!.turnSeat, { type: 'PASS_BID' });
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      s = r.state;
    }
    expect(s.hand!.phase).toBe('HAND_OVER');
    expect(s.hand!.outcome).toEqual({
      type: 'REDEAL',
      reason: 'ALL_PASS',
      triggeredBySeat: null
    });

    // Forced dealer min bid
    r = applyAction(
      createMatch({ allPassAction: 'FORCED_DEALER_MIN_BID', redealZeroPointInitialHand: false }, 7),
      0,
      { type: 'START_HAND' }
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    s = r.state;
    for (let i = 0; i < 3; i++) {
      r = applyAction(s, s.hand!.turnSeat, { type: 'PASS_BID' });
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      s = r.state;
    }
    const dealerLegal = getLegalActions(s, s.hand!.dealer);
    expect(dealerLegal.some((a) => a.type === 'PASS_BID')).toBe(false);
    expect(dealerLegal.some((a) => a.type === 'PLACE_BID' && a.amount === 16)).toBe(true);
  });

  it('strictly redacts other hands and hidden trump from non-bidders', () => {
    const start = applyAction(
      createMatch({ redealZeroPointInitialHand: false, redealBidderNoTrump: false, redealFourJacks: false }, 123),
      0,
      { type: 'START_HAND' }
    );
    expect(start.ok).toBe(true);
    if (!start.ok) return;
    const afterTrump = advanceThroughBidding(start.state, 16, 'H');
    const bidder = afterTrump.hand!.highestBidder!;

    for (const seat of [0, 1, 2, 3] as Seat[]) {
      const view = redactStateForSeat(afterTrump, seat);
      expect(view.hand!.myCards).toEqual(afterTrump.hand!.hands[seat]);
      // Must NOT contain raw `hands` array
      expect('hands' in view.hand!).toBe(false);
      expect('deckRemaining' in view.hand!).toBe(false);
      if (seat === bidder) {
        expect(view.hand!.visibleTrumpSuit).toBe('H');
      } else {
        expect(view.hand!.visibleTrumpSuit).toBeNull();
      }
    }
  });

  it('enforces must-play-trump right after asking to reveal trump', () => {
    // Construct a controlled playing state where seat 2 is void in led suit S and holds trump H
    const base = createMatch({ allowDoubleRedouble: false, redealZeroPointInitialHand: false }, 1);
    const started = applyAction(base, 0, { type: 'START_HAND' });
    expect(started.ok).toBe(true);
    if (!started.ok) return;

    const customState: MatchState = {
      ...started.state,
      hand: {
        ...started.state.hand!,
        phase: 'PLAYING',
        turnSeat: 2,
        highestBid: 17,
        highestBidder: 3,
        trumpSuit: 'H',
        trumpRevealed: false,
        hands: [
          [c('JS'), c('9S')],
          [c('AS'), c('10S')],
          [c('JH'), c('8D')], // void in Spades, has Heart trump + non-trump 8D
          [c('KS'), c('QS')]
        ],
        currentTrick: {
          index: 0,
          leader: 3,
          ledSuit: 'S',
          plays: [{ seat: 3, card: c('7S') }],
          winner: null,
          points: 0,
          trumpRevealedDuringTrick: false
        }
      }
    };

    // Seat 2 asks to reveal trump
    const revealed = applyAction(customState, 2, { type: 'ASK_REVEAL_TRUMP' });
    expect(revealed.ok).toBe(true);
    if (!revealed.ok) return;

    expect(revealed.state.hand!.trumpRevealed).toBe(true);
    // Now seat 2 MUST play JH (cannot discard 8D!)
    const legal = getLegalActions(revealed.state, 2);
    expect(legal).toEqual([{ type: 'PLAY_CARD', cardId: 'JH' }]);

    const illegalDiscard = applyAction(revealed.state, 2, { type: 'PLAY_CARD', cardId: '8D' });
    expect(illegalDiscard.ok).toBe(false);
  });

  it('adjusts effective target by -4 for bidder Pair and +4 for defender Pair', () => {
    const base = createMatch({ allowDoubleRedouble: false }, 1);
    const started = applyAction(base, 0, { type: 'START_HAND' });
    if (!started.ok) return;

    const stateBidderPair: MatchState = {
      ...started.state,
      hand: {
        ...started.state.hand!,
        phase: 'PLAYING',
        turnSeat: 0,
        highestBid: 20,
        highestBidder: 0, // Team 0
        trumpSuit: 'S',
        trumpRevealed: true,
        hands: [
          [c('KS'), c('QS'), c('7D')],
          [c('8H'), c('7H'), c('8C')],
          [c('9D'), c('AD'), c('7C')],
          [c('JH'), c('9H'), c('10C')]
        ],
        completedTricks: [
          {
            index: 0,
            leader: 0,
            ledSuit: 'S',
            plays: [],
            winner: 0, // Team 0 won a trick
            points: 4,
            trumpRevealedDuringTrick: false
          }
        ],
        currentTrick: {
          index: 1,
          leader: 0,
          ledSuit: null,
          plays: [],
          winner: null,
          points: 0,
          trumpRevealedDuringTrick: false
        }
      }
    };

    const res = applyAction(stateBidderPair, 0, { type: 'DECLARE_PAIR' });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const view = redactStateForSeat(res.state, 0);
    expect(view.hand!.effectiveTarget).toBe(16); // 20 - 4 = 16

    // Now defender (seat 1, Team 1) declares pair when highestBid = 20 -> target becomes 24
    const stateDefPair: MatchState = {
      ...stateBidderPair,
      hand: {
        ...stateBidderPair.hand!,
        turnSeat: 1,
        hands: [
          [c('7D'), c('8D'), c('9D')],
          [c('KS'), c('QS'), c('8C')],
          [c('AD'), c('10D'), c('7C')],
          [c('JH'), c('9H'), c('10C')]
        ],
        completedTricks: [
          {
            index: 0,
            leader: 1,
            ledSuit: 'H',
            plays: [],
            winner: 1, // Team 1 won a trick
            points: 4,
            trumpRevealedDuringTrick: false
          }
        ]
      }
    };

    const res2 = applyAction(stateDefPair, 1, { type: 'DECLARE_PAIR' });
    expect(res2.ok).toBe(true);
    if (!res2.ok) return;
    const view2 = redactStateForSeat(res2.state, 1);
    expect(view2.hand!.effectiveTarget).toBe(24); // 20 + 4 = 24
  });

  it('supports Double and Redouble stakes', () => {
    const start = applyAction(
      createMatch({ redealZeroPointInitialHand: false, redealBidderNoTrump: false, redealFourJacks: false }, 99),
      0,
      { type: 'START_HAND' }
    );
    if (!start.ok) return;
    let s = advanceThroughBidding(start.state, 17, 'S');
    expect(s.hand!.phase).toBe('DOUBLE_REDOUBLE');
    expect(s.hand!.doubleStage).toBe('DEFENDER_DOUBLE');

    // Defender doubles
    let r = applyAction(s, s.hand!.turnSeat, { type: 'DOUBLE' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    s = r.state;
    expect(s.hand!.doubleLevel).toBe(2);
    expect(s.hand!.doubleStage).toBe('BIDDER_REDOUBLE');

    // Bidder redoubles
    r = applyAction(s, s.hand!.turnSeat, { type: 'REDOUBLE' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    s = r.state;
    expect(s.hand!.doubleLevel).toBe(4);
    expect(s.hand!.phase).toBe('PLAYING');
  });

  it('plays a complete match to +6 or -6 with 4 bots', () => {
    let state = createMatch(DEFAULT_RULES, 2026);
    let steps = 0;
    while (state.winnerTeam === null) {
      const seat: Seat = state.hand ? state.hand.turnSeat : 0;
      const view = redactStateForSeat(state, seat);
      const action = chooseBotAction(view);
      const res = applyAction(state, seat, action);
      expect(res.ok).toBe(true);
      if (!res.ok) throw new Error(res.error);
      state = res.state;
      steps++;
      expect(steps).toBeLessThan(10000);
    }
    expect([0, 1]).toContain(state.winnerTeam);
    expect(
      Math.max(Math.abs(state.teamScores[0]), Math.abs(state.teamScores[1]))
    ).toBeGreaterThanOrEqual(6);
  });
});
