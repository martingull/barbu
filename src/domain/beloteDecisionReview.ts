import { beloteCardPoints, beloteCardRank, beloteSide, beloteTrickWinner, legalBeloteCards, type BelotePlay, type BeloteSeat } from "./beloteRules";
import { completedOwnTrickPositions } from "./trickTakingLearning";
import type { BeloteSession } from "./beloteSession";
import type { Card, Suit } from "./types";

type Choice = { card: Card; winner: BeloteSeat; points: number };
export type BeloteDecisionMoment = { number: number; kind: "win-enough" | "protect-points" | "partner";
  actual: Choice; alternative: Choice; cards: BelotePlay[] };

export function beloteDecisionMoment(hand: Card[], prefix: BelotePlay[], trump: Suit, cardId: string, number: number): BeloteDecisionMoment | undefined {
  if (prefix.length !== 3 || prefix.some(play => play.seat === 2)) return;
  const choices = legalBeloteCards(hand, prefix, trump, 2).map(card => ({
    card, winner: beloteTrickWinner([...prefix, { seat: 2, card }], trump)!,
    points: [...prefix.map(play => play.card), card].reduce((sum, item) => sum + beloteCardPoints(item, trump), 0)
  })).sort((a, b) => beloteCardRank(a.card, trump) - beloteCardRank(b.card, trump) || a.card.id.localeCompare(b.card.id));
  const actual = choices.find(choice => choice.card.id === cardId);
  if (!actual) return;
  const alternatives = choices.filter(choice => choice.card.id !== cardId);
  const own = (choice: Choice) => beloteSide(choice.winner) === 0;
  const result = (kind: BeloteDecisionMoment["kind"], alternative: Choice): BeloteDecisionMoment =>
    ({ number, kind, actual, alternative, cards: [...prefix, { seat: 2, card: actual.card }] });
  if (!own(actual)) {
    const win = alternatives.find(own);
    if (win) return result("win-enough", win);
    const cheaper = [...alternatives].sort((a,b) => a.points - b.points).find(choice => choice.points < actual.points);
    if (cheaper) return result("protect-points", cheaper);
  }
  if (actual.winner === 2) {
    const partner = alternatives.find(choice => choice.winner === 0 && actual.card.suit === trump && choice.card.suit !== trump);
    if (partner) return result("partner", partner);
    const cheaper = alternatives.find(choice => choice.winner === 2 && choice.card.suit === actual.card.suit && beloteCardRank(choice.card, trump) < beloteCardRank(actual.card, trump));
    if (cheaper) return result("win-enough", cheaper);
  }
  if (actual.winner === 0) {
    const feed = [...alternatives].sort((a,b) => b.points - a.points).find(choice => choice.winner === 0 && choice.card.suit !== trump && choice.points > actual.points);
    if (feed) return result("partner", feed);
  }
}

export function beloteCompletedDecisions(session: BeloteSession) {
  const hand = session.hand;
  if (hand.phase !== "complete" || !hand.contract) return [];
  return completedOwnTrickPositions(hand.completedTricks, 2 as BeloteSeat, 8, 4).flatMap(position => {
    const moment = beloteDecisionMoment(position.hand, position.prefix, hand.contract!.trump, position.played.id, position.number);
    return moment ? [moment] : [];
  });
}

export function belotePreferredDecision(moments: BeloteDecisionMoment[]) {
  const priority = (moment: BeloteDecisionMoment) => beloteSide(moment.actual.winner) !== beloteSide(moment.alternative.winner) ? 0
    : moment.kind === "protect-points" ? 1 : 2;
  return [...moments].sort((a,b) => priority(a) - priority(b) || a.number - b.number)[0];
}
