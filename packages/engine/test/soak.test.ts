import { describe, expect, it } from 'vitest';
import {
  applyAction,
  chooseBotAction,
  createMatch,
  redactStateForSeat,
  type GameRules,
  type Seat
} from '../src/index.js';

function runFullMatch(rules: Partial<GameRules>, seed: number): { hands: number; winner: 0 | 1 } {
  let state = createMatch(rules, seed);
  let steps = 0;
  let hands = 0;

  while (state.winnerTeam === null) {
    const seat: Seat = state.hand ? state.hand.turnSeat : 0;
    const view = redactStateForSeat(state, seat);

    // Verify strict redaction invariant on every single turn
    if (view.hand && !view.hand.trumpRevealed && view.hand.phase === 'PLAYING') {
      if (seat !== view.hand.highestBidder) {
        expect(view.hand.visibleTrumpSuit).toBeNull();
      }
    }

    const action = chooseBotAction(view);
    const res = applyAction(state, seat, action);
    if (!res.ok) {
      throw new Error(`Seed ${seed} step ${steps}: ${res.error}`);
    }
    state = res.state;

    if (action.type === 'START_HAND') hands++;
    if (
      state.hand?.phase === 'HAND_OVER' &&
      state.hand.outcome?.type === 'SCORED' &&
      !state.hand.outcome.isSingleHand
    ) {
      const expectedTotal = state.rules.lastTrickBonus ? 29 : 28;
      expect(
        state.hand.outcome.bidderPoints + state.hand.outcome.defenderPoints
      ).toBe(expectedTotal);
    }

    steps++;
    if (steps > 15000) {
      throw new Error(`Seed ${seed} exceeded max steps (infinite loop?)`);
    }
  }

  return { hands, winner: state.winnerTeam };
}

describe('Bot Soak Tests (5,000+ complete matches)', () => {
  it('completes 4,000 default-rule matches with zero errors', () => {
    let team0Wins = 0;
    let team1Wins = 0;
    for (let seed = 1; seed <= 4000; seed++) {
      const { winner } = runFullMatch({}, seed);
      if (winner === 0) team0Wins++;
      else team1Wins++;
    }
    expect(team0Wins + team1Wins).toBe(4000);
    // Sanity check: both teams win a healthy share
    expect(team0Wins).toBeGreaterThan(1500);
    expect(team1Wins).toBeGreaterThan(1500);
  }, 90000);

  it('completes 1,200 matches across diverse house-rule variations with zero errors', () => {
    const variants: Partial<GameRules>[] = [
      { direction: 'CW', minBid: 15, lastTrickBonus: false },
      { allPassAction: 'FORCED_DEALER_MIN_BID', mustRevealWhenVoid: true },
      { mustOvertrump: true, autoDoubleHighBid: true },
      { allowDoubleRedouble: false, pairTiming: 'ANY_TIME_AFTER_REVEAL' },
      { allowSeventhCardTrump: true, allowSingleHand: true },
      { redealZeroPointInitialHand: false, redealFourJacks: false, redealBidderNoTrump: false }
    ];

    let total = 0;
    for (let v = 0; v < variants.length; v++) {
      for (let i = 1; i <= 200; i++) {
        runFullMatch(variants[v]!, 100000 + v * 1000 + i);
        total++;
      }
    }
    expect(total).toBe(1200);
  });
});
