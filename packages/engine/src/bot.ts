import {
  RANKS,
  RANK_POINTS,
  RANK_STRENGTH,
  SUITS,
  compareCardsInTrick,
  partnerOf,
  teamOf
} from './cards.js';
import type { Card, GameAction, PlayerView, Rank, Seat, Suit } from './types.js';

interface KnownTableInfo {
  playedCardIds: Set<string>;
  voidSuitsBySeat: Record<Seat, Set<Suit>>;
  remainingInSuit: Record<Suit, Rank[]>;
}

/**
 * Builds public card-counting state strictly from PlayerView (no hidden info).
 */
function analyzePublicInfo(view: PlayerView): KnownTableInfo {
  const hand = view.hand!;
  const playedCardIds = new Set<string>();
  const voidSuitsBySeat: Record<Seat, Set<Suit>> = {
    0: new Set(),
    1: new Set(),
    2: new Set(),
    3: new Set()
  };

  const allTricks = [...hand.completedTricks, hand.currentTrick];
  for (const trick of allTricks) {
    for (const p of trick.plays) {
      playedCardIds.add(p.card.id);
      if (trick.ledSuit && p.card.suit !== trick.ledSuit) {
        voidSuitsBySeat[p.seat].add(trick.ledSuit);
      }
    }
  }

  const myCardIds = new Set(hand.myCards.map((c) => c.id));
  const remainingInSuit: Record<Suit, Rank[]> = { S: [], H: [], D: [], C: [] };
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      const id = `${rank}${suit}`;
      if (!playedCardIds.has(id) && !myCardIds.has(id)) {
        remainingInSuit[suit].push(rank);
      }
    }
  }

  return { playedCardIds, voidSuitsBySeat, remainingInSuit };
}

function isMasterInSuit(card: Card, info: KnownTableInfo): boolean {
  const higherRemaining = info.remainingInSuit[card.suit].some(
    (r) => RANK_STRENGTH[r] > RANK_STRENGTH[card.rank]
  );
  return !higherRemaining;
}

/**
 * Strong, card-counting, non-cheating bot that ONLY receives the redacted PlayerView.
 * Never sees other players' cards or unrevealed trump (unless it is the bidder).
 */
export function chooseBotAction(view: PlayerView): GameAction {
  const hand = view.hand;
  if (hand === null || hand.phase === 'HAND_OVER' || hand.phase === 'WAITING_DEAL') {
    return { type: 'START_HAND' };
  }

  const legal = hand.legalActions;
  if (legal.length === 0) {
    throw new Error(`No legal actions available for bot at seat ${view.seat}`);
  }
  if (legal.length === 1) {
    return legal[0]!;
  }

  // Always declare Pair (K+Q of trump) as soon as legal
  const pairAction = legal.find((a) => a.type === 'DECLARE_PAIR');
  if (pairAction) return pairAction;

  switch (hand.phase) {
    case 'BIDDING':
      return chooseBid(view, legal);
    case 'CHOOSE_TRUMP':
      return chooseTrump(view, legal);
    case 'DOUBLE_REDOUBLE':
      return chooseDoubleRedouble(view, legal);
    case 'PLAYING':
      return choosePlay(view, legal);
    default:
      return legal[0]!;
  }
}

function scoreSuitForTrump(cards: readonly Card[], suit: Suit): number {
  const inSuit = cards.filter((c) => c.suit === suit);
  let score = inSuit.length * 1.9;
  const hasJ = inSuit.some((c) => c.rank === 'J');
  const has9 = inSuit.some((c) => c.rank === '9');
  const hasK = inSuit.some((c) => c.rank === 'K');
  const hasQ = inSuit.some((c) => c.rank === 'Q');

  for (const c of inSuit) {
    if (c.rank === 'J') score += 4.5;
    else if (c.rank === '9') score += 3.0;
    else if (c.rank === 'A') score += 1.5;
    else if (c.rank === '10') score += 1.1;
    else if (c.rank === 'K' || c.rank === 'Q') score += 0.6;
  }
  if (hasJ && has9) score += 2.2; // dominant trump control
  if (hasK && hasQ) score += 2.5; // Pair (-4 target) potential
  return score;
}

function chooseBid(view: PlayerView, legal: readonly GameAction[]): GameAction {
  const hand = view.hand!;
  const cards = hand.myCards;
  const partner = partnerOf(view.seat);

  let bestSuitScore = 0;
  let bestSuit: Suit = 'S';
  for (const s of SUITS) {
    const sc = scoreSuitForTrump(cards, s);
    if (sc > bestSuitScore) {
      bestSuitScore = sc;
      bestSuit = s;
    }
  }

  // Side-suit Jacks and Nines add trick-winning value
  const sideControl = cards
    .filter((c) => c.suit !== bestSuit)
    .reduce((acc, c) => acc + (c.rank === 'J' ? 2.2 : c.rank === '9' ? 1.1 : c.rank === 'A' ? 0.5 : 0), 0);

  const totalPoints = cards.reduce((acc, c) => acc + RANK_POINTS[c.rank], 0);
  const handPower = bestSuitScore + sideControl + totalPoints * 0.35;

  let maxComfortBid = 0;
  if (handPower >= 15.5) maxComfortBid = 22;
  else if (handPower >= 13.5) maxComfortBid = 20;
  else if (handPower >= 11.8) maxComfortBid = 19;
  else if (handPower >= 10.2) maxComfortBid = 18;
  else if (handPower >= 8.6) maxComfortBid = 17;
  else if (handPower >= 7.0) maxComfortBid = 16;
  else if (handPower >= 5.8) maxComfortBid = 15;

  // Don't overbid partner unless our hand is clearly much stronger
  if (hand.highestBidder === partner && maxComfortBid < (hand.highestBid ?? 0) + 2) {
    const pass = legal.find((a) => a.type === 'PASS_BID');
    if (pass) return pass;
  }

  const currentHighest = hand.highestBid ?? view.rules.minBid - 1;
  const desired = currentHighest + 1;

  if (desired <= maxComfortBid) {
    const bidAction = legal.find((a) => a.type === 'PLACE_BID' && a.amount === desired);
    if (bidAction) return bidAction;
  }

  const passAction = legal.find((a) => a.type === 'PASS_BID');
  if (passAction) return passAction;

  return legal.find((a) => a.type === 'PLACE_BID') ?? legal[0]!;
}

function chooseTrump(view: PlayerView, legal: readonly GameAction[]): GameAction {
  const cards = view.hand!.myCards;
  let bestSuit: Suit = 'S';
  let bestScore = -1;
  for (const s of SUITS) {
    const sc = scoreSuitForTrump(cards, s);
    if (sc > bestScore) {
      bestScore = sc;
      bestSuit = s;
    }
  }
  return legal.find((a) => a.type === 'CHOOSE_TRUMP' && a.suit === bestSuit) ?? legal[0]!;
}

function chooseDoubleRedouble(view: PlayerView, legal: readonly GameAction[]): GameAction {
  const hand = view.hand!;
  const cards = hand.myCards;
  const points = cards.reduce((acc, c) => acc + RANK_POINTS[c.rank], 0);
  const jacks = cards.filter((c) => c.rank === 'J').length;
  const nines = cards.filter((c) => c.rank === '9').length;

  if (hand.doubleStage === 'DEFENDER_DOUBLE') {
    const bid = hand.highestBid ?? 16;
    if ((jacks >= 2 && nines >= 1 && bid >= 18) || (jacks >= 3 && points >= 11)) {
      const dbl = legal.find((a) => a.type === 'DOUBLE');
      if (dbl) return dbl;
    }
    return legal.find((a) => a.type === 'PASS_DOUBLE') ?? legal[0]!;
  }

  // Bidder redouble only with overwhelming trump + point control
  const trumpSuit = hand.visibleTrumpSuit;
  const trumpCount = trumpSuit ? cards.filter((c) => c.suit === trumpSuit).length : 0;
  const hasTrumpJ = trumpSuit ? cards.some((c) => c.suit === trumpSuit && c.rank === 'J') : false;
  if (hasTrumpJ && trumpCount >= 4 && jacks >= 2 && points >= 11) {
    const rdbl = legal.find((a) => a.type === 'REDOUBLE');
    if (rdbl) return rdbl;
  }
  return legal.find((a) => a.type === 'PASS_REDOUBLE') ?? legal[0]!;
}

function holdsUnclaimedPair(cards: readonly Card[], trumpSuit: Suit | null, pairAlreadyDeclared: boolean): boolean {
  if (!trumpSuit || pairAlreadyDeclared) return false;
  return (
    cards.some((c) => c.suit === trumpSuit && c.rank === 'K') &&
    cards.some((c) => c.suit === trumpSuit && c.rank === 'Q')
  );
}

function choosePlay(view: PlayerView, legal: readonly GameAction[]): GameAction {
  const hand = view.hand!;
  const trick = hand.currentTrick;
  const info = analyzePublicInfo(view);
  const partner = partnerOf(view.seat);
  const expectedPlays = hand.singleHandSeat !== null ? 3 : 4;
  const isLastToPlay = trick.plays.length === expectedPlays - 1;

  const activeTrump =
    hand.singleHandSeat !== null
      ? null
      : hand.trumpRevealed
        ? hand.visibleTrumpSuit
        : null;

  const cardActions = legal.filter(
    (a): a is { readonly type: 'PLAY_CARD'; readonly cardId: string } => a.type === 'PLAY_CARD'
  );
  const playableCards = cardActions
    .map((a) => hand.myCards.find((c) => c.id === a.cardId)!)
    .filter(Boolean);

  // Protect K+Q of trump until Pair is declared
  const protectPair = holdsUnclaimedPair(
    hand.myCards,
    hand.visibleTrumpSuit,
    hand.pairDeclaredByTeam !== null
  );
  const isPairCard = (c: Card) =>
    protectPair && c.suit === hand.visibleTrumpSuit && (c.rank === 'K' || c.rank === 'Q');

  // Decide whether to reveal hidden trump when void in led suit
  const revealAction = legal.find((a) => a.type === 'ASK_REVEAL_TRUMP');
  if (revealAction && trick.plays.length > 0 && trick.ledSuit !== null) {
    if (cardActions.length === 0) return revealAction; // forced by house rule

    const trickPts = trick.plays.reduce((acc, p) => acc + RANK_POINTS[p.card.rank], 0);
    let winning = trick.plays[0]!;
    for (let i = 1; i < trick.plays.length; i++) {
      if (compareCardsInTrick(trick.plays[i]!.card, winning.card, trick.ledSuit, null) > 0) {
        winning = trick.plays[i]!;
      }
    }
    const partnerWinning = winning.seat === partner;
    const partnerWinningSafely = partnerWinning && (isLastToPlay || isMasterInSuit(winning.card, info));

    // If we are the bidder, we know our trump suit: only reveal if we actually have a trump and need the trick
    if (hand.visibleTrumpSuit) {
      const hasTrump = hand.myCards.some((c) => c.suit === hand.visibleTrumpSuit);
      if (hasTrump && !partnerWinningSafely && (trickPts >= 2 || isLastToPlay)) {
        return revealAction;
      }
    } else {
      // Non-bidder: reveal if opponent is winning points
      if (!partnerWinningSafely && trickPts >= 2) {
        return revealAction;
      }
    }
  }

  if (playableCards.length === 0) {
    return legal[0]!;
  }

  // LEADING A TRICK
  if (trick.plays.length === 0 || trick.ledSuit === null) {
    const iAmBiddingTeam = hand.highestBidder !== null && teamOf(hand.highestBidder) === view.team;

    // 1. If we hold a master trump and we're on the bidding team with >=2 trumps, draw opponents' trumps
    if (activeTrump && iAmBiddingTeam) {
      const myTrumps = playableCards.filter((c) => c.suit === activeTrump && !isPairCard(c));
      const oppHasTrumps = info.remainingInSuit[activeTrump].length > 0;
      if (myTrumps.length >= 2 && oppHasTrumps) {
        const masterTrump = myTrumps.find((c) => isMasterInSuit(c, info));
        if (masterTrump) return { type: 'PLAY_CARD', cardId: masterTrump.id };
      }
    }

    // 2. Lead a non-trump master card (J or promoted 9/A) that opponents aren't known to be void in
    const nonTrumpMasters = playableCards.filter(
      (c) => c.suit !== activeTrump && isMasterInSuit(c, info)
    );
    if (nonTrumpMasters.length > 0) {
      // Prefer suit where opponents aren't void
      const safeMaster = nonTrumpMasters.find((c) => {
        const opp1 = ((view.seat + 1) % 4) as Seat;
        const opp2 = ((view.seat + 3) % 4) as Seat;
        return !info.voidSuitsBySeat[opp1].has(c.suit) && !info.voidSuitsBySeat[opp2].has(c.suit);
      });
      const pick = safeMaster ?? nonTrumpMasters[0]!;
      return { type: 'PLAY_CARD', cardId: pick.id };
    }

    // 3. Otherwise lead a low-point card (0 pts preferred, avoiding Pair cards and avoiding trumps)
    const leadOrder = [...playableCards].sort((a, b) => {
      const aPair = isPairCard(a) ? 1 : 0;
      const bPair = isPairCard(b) ? 1 : 0;
      if (aPair !== bPair) return aPair - bPair;
      const aTrump = activeTrump && a.suit === activeTrump ? 1 : 0;
      const bTrump = activeTrump && b.suit === activeTrump ? 1 : 0;
      if (aTrump !== bTrump) return aTrump - bTrump;
      if (RANK_POINTS[a.rank] !== RANK_POINTS[b.rank]) {
        return RANK_POINTS[a.rank] - RANK_POINTS[b.rank];
      }
      return RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank];
    });
    return { type: 'PLAY_CARD', cardId: leadOrder[0]!.id };
  }

  // FOLLOWING OR TRUMPING
  const ledSuit = trick.ledSuit;
  let bestPlay = trick.plays[0]!;
  for (let i = 1; i < trick.plays.length; i++) {
    const p = trick.plays[i]!;
    if (compareCardsInTrick(p.card, bestPlay.card, ledSuit, activeTrump) > 0) {
      bestPlay = p;
    }
  }

  const partnerIsWinning = teamOf(bestPlay.seat) === view.team;
  const trickPoints = trick.plays.reduce((acc, p) => acc + RANK_POINTS[p.card.rank], 0);
  const partnerWinningSafely =
    partnerIsWinning &&
    (isLastToPlay ||
      (bestPlay.card.suit === activeTrump && isMasterInSuit(bestPlay.card, info)) ||
      (bestPlay.card.suit === ledSuit && isMasterInSuit(bestPlay.card, info)));

  const winningCards = playableCards.filter(
    (c) => compareCardsInTrick(c, bestPlay.card, ledSuit, activeTrump) > 0
  );

  // If partner is winning safely -> feed maximum non-trump points!
  if (partnerWinningSafely) {
    const feedOrder = [...playableCards].sort((a, b) => {
      const aPair = isPairCard(a) ? 1 : 0;
      const bPair = isPairCard(b) ? 1 : 0;
      if (aPair !== bPair) return aPair - bPair;
      const aTrump = activeTrump && a.suit === activeTrump ? 1 : 0;
      const bTrump = activeTrump && b.suit === activeTrump ? 1 : 0;
      if (aTrump !== bTrump) return aTrump - bTrump;
      if (RANK_POINTS[b.rank] !== RANK_POINTS[a.rank]) {
        return RANK_POINTS[b.rank] - RANK_POINTS[a.rank];
      }
      return RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank];
    });
    return { type: 'PLAY_CARD', cardId: feedOrder[0]!.id };
  }

  // Opponent is winning (or partner's lead is vulnerable)
  if (winningCards.length > 0) {
    const nonTrumpWins = winningCards.filter((c) => !activeTrump || c.suit !== activeTrump);
    if (nonTrumpWins.length > 0) {
      // Win with highest-point winning card if last to play (capture own points!), else cheapest winning card
      const sorted = [...nonTrumpWins].sort((a, b) =>
        isLastToPlay
          ? RANK_POINTS[b.rank] - RANK_POINTS[a.rank] || RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank]
          : RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank]
      );
      return { type: 'PLAY_CARD', cardId: sorted[0]!.id };
    }

    // Only trump wins available: trump if there are points at stake or it's last to play or forced
    const nonTrumps = playableCards.filter((c) => !activeTrump || c.suit !== activeTrump);
    if (nonTrumps.length === 0 || (!partnerIsWinning && (trickPoints >= 1 || isLastToPlay))) {
      const sortedTrumps = [...winningCards].sort((a, b) => {
        const aPair = isPairCard(a) ? 1 : 0;
        const bPair = isPairCard(b) ? 1 : 0;
        if (aPair !== bPair) return aPair - bPair;
        return RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank];
      });
      return { type: 'PLAY_CARD', cardId: sortedTrumps[0]!.id };
    }
  }

  // Cannot win (or choosing not to waste a trump on 0-point trick): dump lowest-point, lowest-strength non-trump
  const dumpOrder = [...playableCards].sort((a, b) => {
    const aPair = isPairCard(a) ? 1 : 0;
    const bPair = isPairCard(b) ? 1 : 0;
    if (aPair !== bPair) return aPair - bPair;
    const aTrump = activeTrump && a.suit === activeTrump ? 1 : 0;
    const bTrump = activeTrump && b.suit === activeTrump ? 1 : 0;
    if (aTrump !== bTrump) return aTrump - bTrump;
    if (RANK_POINTS[a.rank] !== RANK_POINTS[b.rank]) {
      return RANK_POINTS[a.rank] - RANK_POINTS[b.rank];
    }
    return RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank];
  });
  return { type: 'PLAY_CARD', cardId: dumpOrder[0]!.id };
}
