import { barbuTrickPoints, isBarbuTrickContract, type BarbuTrickContract } from "./barbuRules";
import { completedOwnTrickPositions } from "./trickTakingLearning";
import { cardRank, legalCards, trickWinner } from "./trickTakingRules";
import type { Card, FullHandState, Seat, TableCard } from "./types";

type Choice = { card: Card; winner: Seat; points: number; value: number };
export type BarbuDecisionMoment = {
  contract: BarbuTrickContract; number: number; kind: "score" | "discard" | "exit" | "economy";
  actual: Choice; alternative: Choice; cards: TableCard[];
};

// Last seat only: changing an earlier play could change an opponent's response.
export function barbuDecisionMoment(contract: BarbuTrickContract, hand: Card[], prefix: TableCard[],
  cardId: string, number: number): BarbuDecisionMoment | undefined {
  if (prefix.length !== 3 || new Set(prefix.map(play => play.seat)).size !== 3 || prefix.some(play => play.seat === "You")
    || !Number.isInteger(number) || number < 1 || number > 13) return;
  const reward = contract === "Hearts Trumps";
  const choices = legalCards(hand, prefix[0].card.suit).map(card => {
    const cards = [...prefix, { seat: "You" as const, card }];
    const winner = trickWinner(cards, reward ? "H" : null)!.seat;
    const points = barbuTrickPoints(contract, cards, number);
    return { card, winner, points, value: winner === "You" ? (reward ? points : -points) : 0 };
  });
  const actual = choices.find(choice => choice.card.id === cardId);
  if (!actual) return;
  const alternatives = choices.filter(choice => choice.card.id !== cardId);
  const make = (kind: BarbuDecisionMoment["kind"], alternative: Choice): BarbuDecisionMoment =>
    ({ contract, number, kind, actual, alternative, cards: [...prefix, { seat: "You", card: actual.card }] });
  const score = alternatives.sort((a,b) => b.value - a.value || a.card.id.localeCompare(b.card.id)).find(choice => choice.value > actual.value);
  if (score) return make("score", score);
  if (reward && actual.winner === "You") {
    const cheap = alternatives.filter(choice => choice.winner === "You" && choice.card.suit === actual.card.suit
      && cardRank(choice.card) < cardRank(actual.card)).sort((a,b) => cardRank(a.card) - cardRank(b.card))[0];
    if (cheap) return make("economy", cheap);
  }
  if (!reward && actual.winner !== "You") {
    if (contract !== "No Last Two" && contract !== "No Tricks") {
      const danger = alternatives.filter(choice => choice.winner === actual.winner && choice.points > actual.points)
        .sort((a,b) => b.points - a.points || a.card.id.localeCompare(b.card.id))[0];
      if (danger) return make("discard", danger);
    }
    if (contract === "No Tricks" || contract === "No Last Two" && number < 12) {
      const exit = alternatives.filter(choice => choice.winner === actual.winner && choice.card.suit === actual.card.suit
        && cardRank(choice.card) > cardRank(actual.card)).sort((a,b) => cardRank(b.card) - cardRank(a.card))[0];
      if (exit) return make("exit", exit);
    }
  }
  if (contract === "No Last Two" && number < 12 && actual.winner === "You") {
    const high = alternatives.filter(choice => choice.winner === "You" && choice.card.suit === actual.card.suit
      && cardRank(choice.card) > cardRank(actual.card)).sort((a,b) => cardRank(b.card) - cardRank(a.card))[0];
    if (high) return make("exit", high);
  }
}

export function barbuCompletedDecisions(hand: FullHandState) {
  if (hand.status !== "complete" || !isBarbuTrickContract(hand.contract)) return [];
  const contract = hand.contract;
  return completedOwnTrickPositions(hand.completedTricks, "You" as Seat, 13, 4).flatMap(position => {
    const moment = barbuDecisionMoment(contract, position.hand, position.prefix, position.played.id, position.number);
    return moment ? [moment] : [];
  });
}

export function barbuPreferredDecision(moments: BarbuDecisionMoment[]) {
  return [...moments].sort((a,b) => Number(b.kind === "score") - Number(a.kind === "score")
    || b.alternative.value - b.actual.value - (a.alternative.value - a.actual.value) || a.number - b.number)[0];
}
