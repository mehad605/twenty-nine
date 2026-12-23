import type { Card, PlayDirection, Rank, Seat, Suit, Team } from './types.js';

export const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];

/** Ordered strongest to weakest in Twenty-Nine */
export const RANKS: readonly Rank[] = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'];

export const RANK_POINTS: Readonly<Record<Rank, number>> = {
  J: 3,
  '9': 2,
  A: 1,
  '10': 1,
  K: 0,
  Q: 0,
  '8': 0,
  '7': 0
};

/** Higher number = stronger card within a suit */
export const RANK_STRENGTH: Readonly<Record<Rank, number>> = {
  J: 8,
  '9': 7,
  A: 6,
  '10': 5,
  K: 4,
  Q: 3,
  '8': 2,
  '7': 1
};

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}${suit}`, suit, rank });
    }
  }
  return deck;
}

export function cardPoints(card: Card): number {
  return RANK_POINTS[card.rank];
}

export function sumCardPoints(cards: readonly Card[]): number {
  let total = 0;
  for (const c of cards) {
    total += RANK_POINTS[c.rank];
  }
  return total;
}

export function teamOf(seat: Seat): Team {
  return (seat % 2) as Team;
}

export function partnerOf(seat: Seat): Seat {
  return ((seat + 2) % 4) as Seat;
}

export function nextSeat(seat: Seat, direction: PlayDirection): Seat {
  // Seat layout around table clockwise: 0 (South), 1 (West), 2 (North), 3 (East)
  // Counter-clockwise (CCW): 0 -> 3 -> 2 -> 1 -> 0
  // Clockwise (CW):          0 -> 1 -> 2 -> 3 -> 0
  if (direction === 'CCW') {
    return ((seat + 3) % 4) as Seat;
  }
  return ((seat + 1) % 4) as Seat;
}

export function seatOrderFrom(start: Seat, direction: PlayDirection): [Seat, Seat, Seat, Seat] {
  const s0 = start;
  const s1 = nextSeat(s0, direction);
  const s2 = nextSeat(s1, direction);
  const s3 = nextSeat(s2, direction);
  return [s0, s1, s2, s3];
}

export function compareCardsInTrick(
  a: Card,
  b: Card,
  ledSuit: Suit,
  activeTrump: Suit | null
): number {
  const aIsTrump = activeTrump !== null && a.suit === activeTrump;
  const bIsTrump = activeTrump !== null && b.suit === activeTrump;
  if (aIsTrump && !bIsTrump) return 1;
  if (!aIsTrump && bIsTrump) return -1;
  if (aIsTrump && bIsTrump) return RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank];

  const aIsLed = a.suit === ledSuit;
  const bIsLed = b.suit === ledSuit;
  if (aIsLed && !bIsLed) return 1;
  if (!aIsLed && bIsLed) return -1;
  if (aIsLed && bIsLed) return RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank];

  return 0;
}

export function sortHand(cards: readonly Card[]): Card[] {
  // Right-to-left suits: Hearts, Spades, Diamonds, Clubs (so left-to-right: C, D, S, H)
  // Right-to-left ranks within suit: J, 9, A, 10, K, Q, 8, 7 (so left-to-right: 7 -> J)
  const suitOrder: Record<Suit, number> = { C: 0, D: 1, S: 2, H: 3 };
  return [...cards].sort((a, b) => {
    if (a.suit !== b.suit) return suitOrder[a.suit] - suitOrder[b.suit];
    return RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank];
  });
}
