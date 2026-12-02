import type { Card, CompletedHandTrick, FullHandState, Suit } from "./types";
import { standardDeck } from "./deck";
import { cardRank, trickWinner } from "./trickTakingRules";
import { trickLearningSelection } from "./trickTakingLearning";
import { partnershipTrickCounts } from "./trickTakingScore";
import { whistOddTricksForSide } from "./whistScoring";

export type WhistLearningPosition = Pick<FullHandState,
  "playerHand" | "legalCardIds" | "currentTrick" | "completedTricks" | "whistDealer" | "whistTurnedTrump"> & { trump: Suit };

export function whistLearningPosition(hand: FullHandState): WhistLearningPosition {
  const suffix = hand.id.split("-").at(-1);
  const trump = hand.trumpSuit ?? hand.whistTurnedTrump?.suit
    ?? (suffix === "C" || suffix === "D" || suffix === "H" ? suffix : "S");
  return { playerHand: hand.playerHand, legalCardIds: hand.legalCardIds, currentTrick: hand.currentTrick,
    completedTricks: hand.completedTricks, whistDealer: hand.whistDealer, whistTurnedTrump: hand.whistTurnedTrump, trump };
}

export function whistOutsideSuit(hand: Card[], played: Card[], suit: Suit) {
  const known = new Set([...hand, ...played].map(card => card.id));
  return standardDeck().filter(card => card.suit === suit && !known.has(card.id));
}

export function whistMissedLastSeatWin(position: WhistLearningPosition, selectedId: string) {
  if (position.currentTrick.length !== 3 || position.currentTrick.some(play => play.seat === "You")) return null;
  const selected = trickLearningSelection(position, selectedId, position.trump);
  if (!selected?.followedSuit || selected.winner.seat === "You" || selected.winner.seat === "Tutor") return null;
  const alternative = position.playerHand.filter(card => card.suit === selected.card.suit && position.legalCardIds.includes(card.id))
    .sort((a, b) => cardRank(a) - cardRank(b))
    .find(card => trickLearningSelection(position, card.id, position.trump)?.winner.seat === "You");
  if (!alternative) return null;
  return { trickNumber: position.completedTricks.length + 1, played: selected.card, winner: selected.winner, alternative };
}

export function whistLearningScore(tricks: CompletedHandTrick[]) {
  const counts = partnershipTrickCounts(tricks);
  return { tricks: counts, points: { playerSide: whistOddTricksForSide(counts.playerSide),
    opponentSide: whistOddTricksForSide(counts.opponentSide) } };
}

export function whistLearningTrick(trick: CompletedHandTrick, trump: Suit) {
  const winner = trickWinner(trick.cards, trump);
  if (!winner) return null;
  return { winner, lead: trick.cards[0], player: trick.cards.find(play => play.seat === "You"),
    trumped: winner.card.suit === trump };
}

export function whistLearningRecap(tricks: CompletedHandTrick[], trump: Suit) {
  const firstTrump = tricks.findIndex(trick => whistLearningTrick(trick, trump)?.trumped);
  const firstPoint = tricks.findIndex((_, index) => {
    const { points } = whistLearningScore(tricks.slice(0, index + 1));
    return points.playerSide > 0 || points.opponentSide > 0;
  });
  return [...new Set([firstTrump, firstPoint, tricks.length - 1].filter(index => index >= 0))]
    .sort((a, b) => a - b).map(index => ({ number: index + 1, trick: tricks[index],
      kind: index === firstPoint ? "first-point" : index === firstTrump ? "trump" : "last" }));
}

export function whistLearningRecommendation(tricks: CompletedHandTrick[], trump: Suit) {
  const overtookPartner = tricks.some(trick => {
    const index = trick.cards.findIndex(play => play.seat === "You");
    return index > 0 && trickWinner(trick.cards.slice(0, index), trump)?.seat === "Tutor"
      && trickWinner(trick.cards.slice(0, index + 1), trump)?.seat === "You";
  });
  if (overtookPartner) return "follow";
  if (tricks.some(trick => whistLearningTrick(trick, trump)?.trumped)) return "trump";
  return "odd";
}
