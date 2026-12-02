import type { Card, CompletedHandTrick, FullHandState, Suit, TableCard } from "./types";
import { heartsPoints, legalHeartsCards } from "./heartsRules";
import { cardRank, trickWinner } from "./trickTakingRules";
import { trickLearningSelection } from "./trickTakingLearning";
import { standardDeck } from "./deck";

export type HeartsLearningPosition = Pick<FullHandState,
  "playerHand" | "legalCardIds" | "currentTrick" | "completedTricks" | "trickNumber">;

export function heartsMasterCard(card: Card, playedCards: readonly Card[]) {
  const played = new Set(playedCards.map(item => item.id));
  return !standardDeck().some(other => other.suit === card.suit && cardRank(other) > cardRank(card) && !played.has(other.id));
}

export function heartsLearningPass(hand: readonly Card[], selectedIds: readonly string[]) {
  const selected = hand.filter(card => selectedIds.includes(card.id));
  const kept = hand.filter(card => !selectedIds.includes(card.id));
  return {
    selected,
    emptiedSuits: (["C", "D", "S"] as Suit[]).filter(suit =>
      hand.some(card => card.suit === suit) && !kept.some(card => card.suit === suit)),
    highSpades: kept.filter(card => card.suit === "S" && cardRank(card) >= 12),
    lowerSpades: kept.filter(card => card.suit === "S" && cardRank(card) < 12),
    lowExits: kept.filter(card => card.suit !== "H" && cardRank(card) <= 7)
  };
}

export function heartsLearningSelection(position: HeartsLearningPosition, selectedId: string) {
  const selection = trickLearningSelection(position, selectedId);
  if (!selection) return null;
  const cards = [...position.currentTrick, { seat: "You" as const, card: selection.card }];
  return {
    ...selection,
    points: cards.reduce((sum, play) => sum + heartsPoints(play.card), 0),
    contributedPoints: heartsPoints(selection.card)
  };
}

// Compare only this trick, when the last card decides it and no moon is possible.
export function heartsAvoidanceExample(position: HeartsLearningPosition, selectedId: string) {
  if (position.currentTrick.length !== 3 || position.currentTrick.some(play => play.seat === "You")) return null;
  const selected = heartsLearningSelection(position, selectedId);
  if (!selected || selected.winner.seat !== "You" || !selected.points) return null;
  const scorers = new Set(position.completedTricks.filter(trick => trick.penalty > 0).map(trick => trick.winner));
  if (scorers.size < 2) return null;
  const alternative = position.playerHand.find(card => {
    const play = heartsLearningSelection(position, card.id);
    return play && play.winner.seat !== "You";
  });
  if (!alternative) return null;
  const queen = selected.card.id === "QS" || position.currentTrick.some(play => play.card.id === "QS");
  return { action: queen ? "queen" as const : "avoid" as const, trickNumber: position.trickNumber,
    played: selected.card, alternative, points: selected.points };
}

// Short teaching positions use the same legality and scoring as a full hand.
export function heartsLearningDecision(table: TableCard[], hand: Card[], card: Card, identify = false) {
  const legal = identify || legalHeartsCards(hand, table[0]?.card.suit, false, true).some(item => item.id === card.id);
  const cards = identify ? table : [...table, { seat: "You" as const, card }];
  const winner = trickWinner(cards)!;
  const points = cards.reduce((sum, play) => sum + heartsPoints(play.card), 0);
  const correct = legal && (identify ? winner.card.id === card.id : winner.seat !== "You" || points === 0);
  return { legal, correct, winner, points };
}

// Review only the exposed trick, never concealed hands or speculative alternatives.
export function heartsLearningTrick(trick: CompletedHandTrick) {
  const winner = trickWinner(trick.cards);
  const player = trick.cards.find(play => play.seat === "You");
  const lead = trick.cards[0];
  if (!winner || !player || !lead) return null;
  return {
    winner, player, lead,
    hearts: trick.cards.filter(play => play.card.suit === "H").length,
    queen: trick.cards.some(play => play.card.suit === "S" && play.card.rank === "Q"),
    points: trick.cards.reduce((sum, play) => sum + heartsPoints(play.card), 0),
    playerLed: lead.seat === "You",
    followedSuit: player.card.suit === lead.card.suit
  };
}

// Select distinct, observable moments, not an assessment of the player's tactics.
export function heartsLearningRecap(tricks: readonly CompletedHandTrick[]) {
  const moments = tricks.flatMap((trick, index) => {
    const facts = heartsLearningTrick(trick);
    return facts ? [{ trick, number: index + 1, facts }] : [];
  });
  const queen = moments.find(moment => moment.facts.queen);
  const hearts = moments.filter(moment => moment.facts.hearts > 0)
    .sort((a, b) => b.facts.hearts - a.facts.hearts)[0];
  const discard = moments.find(moment => !moment.facts.playerLed && !moment.facts.followedSuit);
  return [...new Set([queen, hearts, discard])]
    .filter((moment): moment is typeof moments[number] => moment !== undefined)
    .sort((a, b) => a.number - b.number);
}

// Recommend a relevant lesson from public events, not a verdict on tactical skill.
export function heartsLearningRecommendation(tricks: readonly CompletedHandTrick[]) {
  const facts = tricks.map(heartsLearningTrick).filter(fact => fact !== null);
  const scoring = facts.filter(fact => fact.points > 0);
  if (scoring.reduce((sum, fact) => sum + fact.points, 0) === 26 && new Set(scoring.map(fact => fact.winner.seat)).size === 1) return "moon";
  if (facts.some(fact => fact.queen && fact.winner.seat === "You")) return "queen";
  if (facts.some(fact => fact.hearts > 0 && fact.winner.seat === "You")) return "avoid";
  return null;
}
