export type Suit = 'S' | 'H' | 'D' | 'C';

export type Rank = 'J' | '9' | 'A' | '10' | 'K' | 'Q' | '8' | '7';

export interface Card {
  readonly id: string; // e.g. "JS", "9H"
  readonly suit: Suit;
  readonly rank: Rank;
}

export type Seat = 0 | 1 | 2 | 3;
export type Team = 0 | 1; // Team 0: Seats 0 & 2, Team 1: Seats 1 & 3

export type PlayDirection = 'CCW' | 'CW';
export type AllPassAction = 'REDEAL' | 'FORCED_DEALER_MIN_BID';
export type PairTiming = 'AFTER_TEAM_TRICK_WIN' | 'ANY_TIME_AFTER_REVEAL';

export interface GameRules {
  direction: PlayDirection;
  minBid: 15 | 16;
  lastTrickBonus: boolean;
  allPassAction: AllPassAction;
  redealZeroPointInitialHand: boolean;
  redealFourJacks: boolean;
  redealBidderNoTrump: boolean;
  mustRevealWhenVoid: boolean;
  mustOvertrump: boolean;
  allowSeventhCardTrump: boolean;
  allowSingleHand: boolean;
  pairTiming: PairTiming;
  autoDoubleHighBid: boolean; // auto-double for bids >= 21
  allowDoubleRedouble: boolean;
  turnTimerSeconds: 0 | 20 | 30 | 45;
  voiceAllowed: boolean;
  matchTargetScore: number; // default 6 (+6 wins, -6 loses)
}

export const DEFAULT_RULES: GameRules = {
  direction: 'CCW',
  minBid: 16,
  lastTrickBonus: true,
  allPassAction: 'REDEAL',
  redealZeroPointInitialHand: true,
  redealFourJacks: true,
  redealBidderNoTrump: true,
  mustRevealWhenVoid: false,
  mustOvertrump: false,
  allowSeventhCardTrump: false,
  allowSingleHand: false,
  pairTiming: 'AFTER_TEAM_TRICK_WIN',
  autoDoubleHighBid: false,
  allowDoubleRedouble: true,
  turnTimerSeconds: 30,
  voiceAllowed: true,
  matchTargetScore: 6
};

export type GamePhase =
  | 'WAITING_DEAL'
  | 'BIDDING'
  | 'CHOOSE_TRUMP'
  | 'DOUBLE_REDOUBLE'
  | 'PLAYING'
  | 'HAND_OVER'
  | 'MATCH_OVER';

export interface TrickPlay {
  readonly seat: Seat;
  readonly card: Card;
}

export interface Trick {
  readonly index: number; // 0..7
  readonly leader: Seat;
  readonly ledSuit: Suit | null;
  readonly plays: readonly TrickPlay[];
  readonly winner: Seat | null;
  readonly points: number;
  readonly trumpRevealedDuringTrick: boolean;
}

export type RedealReason =
  | 'ZERO_POINT_INITIAL_HAND'
  | 'ALL_PASS'
  | 'FOUR_JACKS'
  | 'BIDDER_NO_TRUMP'
  | 'SEVENTH_CARD_NO_OTHER_TRUMP_POINT';

export type HandOutcome =
  | {
      readonly type: 'REDEAL';
      readonly reason: RedealReason;
      readonly triggeredBySeat: Seat | null;
    }
  | {
      readonly type: 'SCORED';
      readonly biddingTeam: Team;
      readonly effectiveTarget: number;
      readonly bidderPoints: number;
      readonly defenderPoints: number;
      readonly madeContract: boolean;
      readonly gamePointsDelta: number; // applied to biddingTeam (+stake or -stake)
      readonly isSingleHand: boolean;
    };

export interface HandState {
  readonly handNumber: number;
  readonly dealer: Seat;
  readonly phase: GamePhase;
  readonly turnSeat: Seat;
  readonly deckRemaining: readonly Card[]; // 16 undealt cards during round 1
  readonly hands: readonly [readonly Card[], readonly Card[], readonly Card[], readonly Card[]];

  // Bidding
  readonly highestBid: number | null;
  readonly highestBidder: Seat | null;
  readonly passedBidders: readonly Seat[];
  readonly bidHistory: readonly { readonly seat: Seat; readonly bid: number | 'PASS' }[];

  // Trump
  readonly trumpSuit: Suit | null;
  readonly trumpRevealed: boolean;
  readonly trumpRevealedBySeat: Seat | null;
  readonly trumpRevealedOnTrickIndex: number | null;
  readonly seventhCardId: string | null; // if 7th-card trump was chosen

  // Single hand
  readonly singleHandSeat: Seat | null;

  // Double / Redouble
  readonly doubleLevel: 1 | 2 | 4; // 1 = normal, 2 = doubled, 4 = redoubled
  readonly doubleStage: 'DEFENDER_DOUBLE' | 'BIDDER_REDOUBLE' | 'DONE';
  readonly doubleRespondedSeats: readonly Seat[];

  // Pair
  readonly pairDeclaredBySeat: Seat | null;
  readonly pairDeclaredByTeam: Team | null;

  // Tricks
  readonly completedTricks: readonly Trick[];
  readonly currentTrick: Trick;
  readonly teamCardPoints: readonly [number, number];

  // Outcome
  readonly outcome: HandOutcome | null;
}

export interface MatchState {
  readonly rules: GameRules;
  readonly seed: number;
  readonly rngState: number;
  readonly teamScores: readonly [number, number]; // Team 0, Team 1 (-6..+6)
  readonly hand: HandState | null;
  readonly winnerTeam: Team | null;
  readonly completedHandsCount: number;
}

export type GameAction =
  | { readonly type: 'START_HAND' }
  | { readonly type: 'PLACE_BID'; readonly amount: number }
  | { readonly type: 'PASS_BID' }
  | { readonly type: 'CHOOSE_TRUMP'; readonly suit: Suit }
  | { readonly type: 'CHOOSE_TRUMP_SEVENTH_CARD' }
  | { readonly type: 'DECLARE_SINGLE_HAND' }
  | { readonly type: 'DOUBLE' }
  | { readonly type: 'PASS_DOUBLE' }
  | { readonly type: 'REDOUBLE' }
  | { readonly type: 'PASS_REDOUBLE' }
  | { readonly type: 'ASK_REVEAL_TRUMP' }
  | { readonly type: 'DECLARE_PAIR' }
  | { readonly type: 'PLAY_CARD'; readonly cardId: string };

export type GameEvent =
  | { readonly type: 'HAND_STARTED'; readonly handNumber: number; readonly dealer: Seat }
  | { readonly type: 'BID_PLACED'; readonly seat: Seat; readonly amount: number }
  | { readonly type: 'BID_PASSED'; readonly seat: Seat }
  | { readonly type: 'TRUMP_CHOSEN'; readonly seat: Seat; readonly isSeventhCard: boolean }
  | { readonly type: 'ROUND_2_DEALT' }
  | { readonly type: 'SINGLE_HAND_DECLARED'; readonly seat: Seat }
  | { readonly type: 'DOUBLED'; readonly seat: Seat }
  | { readonly type: 'REDOUBLED'; readonly seat: Seat }
  | { readonly type: 'TRUMP_REVEALED'; readonly bySeat: Seat; readonly suit: Suit }
  | { readonly type: 'PAIR_DECLARED'; readonly seat: Seat; readonly team: Team; readonly newTarget: number }
  | { readonly type: 'CARD_PLAYED'; readonly seat: Seat; readonly card: Card }
  | { readonly type: 'TRICK_WON'; readonly trickIndex: number; readonly winner: Seat; readonly points: number }
  | { readonly type: 'HAND_ENDED'; readonly outcome: HandOutcome }
  | { readonly type: 'MATCH_ENDED'; readonly winnerTeam: Team };

export interface ActionSuccess {
  readonly ok: true;
  readonly state: MatchState;
  readonly events: readonly GameEvent[];
}

export interface ActionFailure {
  readonly ok: false;
  readonly error: string;
}

export type ActionResult = ActionSuccess | ActionFailure;

/**
 * Strictly redacted per-seat view sent over the network (and given to bots).
 * NEVER includes other players' cards or unrevealed trump (except to the bidder).
 */
export interface PlayerView {
  readonly seat: Seat;
  readonly team: Team;
  readonly rules: GameRules;
  readonly teamScores: readonly [number, number];
  readonly winnerTeam: Team | null;
  readonly completedHandsCount: number;
  readonly hand: {
    readonly handNumber: number;
    readonly dealer: Seat;
    readonly phase: GamePhase;
    readonly turnSeat: Seat;
    readonly myCards: readonly Card[];
    readonly cardCounts: readonly [number, number, number, number];
    readonly highestBid: number | null;
    readonly highestBidder: Seat | null;
    readonly passedBidders: readonly Seat[];
    readonly bidHistory: readonly { readonly seat: Seat; readonly bid: number | 'PASS' }[];
    readonly trumpRevealed: boolean;
    readonly visibleTrumpSuit: Suit | null; // null unless revealed OR viewer is bidder
    readonly trumpRevealedBySeat: Seat | null;
    readonly trumpRevealedOnTrickIndex: number | null;
    readonly isSeventhCardTrump: boolean;
    readonly myHiddenSeventhCardId: string | null; // only visible to bidder while hidden
    readonly singleHandSeat: Seat | null;
    readonly doubleLevel: 1 | 2 | 4;
    readonly doubleStage: 'DEFENDER_DOUBLE' | 'BIDDER_REDOUBLE' | 'DONE';
    readonly pairDeclaredBySeat: Seat | null;
    readonly pairDeclaredByTeam: Team | null;
    readonly effectiveTarget: number | null;
    readonly completedTricks: readonly Trick[];
    readonly lastCompletedTrick: Trick | null;
    readonly currentTrick: Trick;
    readonly teamCardPoints: readonly [number, number];
    readonly outcome: HandOutcome | null;
    readonly legalActions: readonly GameAction[];
  } | null;
}
