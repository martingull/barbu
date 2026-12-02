import { beloteCardPoints, beloteCardRank, beloteSide, beloteTrickWinner, legalBeloteCards,
  scoreBeloteHand, type BelotePlay, type BeloteSide } from "./beloteRules";
import { advanceBeloteOpponents, beloteTakeChoices } from "./belotePolicy";
import { createBeloteSession, transitionBeloteSession, type BeloteSession, type BeloteAction, type BelotePosition } from "./beloteSession";
import type { Card, Suit } from "./types";

export type BeloteQuestion =
  | { kind: "trick"; hand: Card[]; trump: Suit; trick: BelotePlay[]; goal: "winner" | "points" }
  | { kind: "value"; hand: Card[]; trump: Suit }
  | { kind: "rank"; hand: Card[]; trump: Suit }
  | { kind: "belote"; hand: Card[]; trump: Suit }
  | { kind: "take"; hand: Card[]; trump: Suit; upcard: Card; round: 1 | 2 }
  | { kind: "play"; hand: Card[]; trump: Suit; trick: BelotePlay[]; goal: "legal" | "support" | "win-enough" | "protect-points" }
  | { kind: "score"; hand: Card[]; trump: Suit; points: [number, number]; tricks: [number, number]; last: BeloteSide; taker: BeloteSide; bonus: BeloteSide | null };
export function beloteRecommendedAnswer(q: BeloteQuestion): string {
  if (q.kind === "trick") return String(q.goal === "winner" ? beloteTrickWinner(q.trick, q.trump) : q.trick.reduce((sum, play) => sum + beloteCardPoints(play.card, q.trump), 0));
  if (q.kind === "value") return String(beloteCardPoints(q.hand[0], q.trump));
  if (q.kind === "rank") return [...q.hand].sort((a, b) => beloteCardRank(b, q.trump) - beloteCardRank(a, q.trump))[0].id;
  if (q.kind === "belote") return q.hand.some(card => card.suit === q.trump && card.rank === "K") && q.hand.some(card => card.suit === q.trump && card.rank === "Q") ? "20" : "0";
  if (q.kind === "score") return String(scoreBeloteHand(q.taker, q.points, q.tricks, q.last, q.bonus).awarded[0]);
  if (q.kind === "take") {
    const best = beloteTakeChoices(q)[0]; return best.strength >= 5 ? best.trump : "pass";
  }
  const legal = legalBeloteCards(q.hand, q.trick, q.trump, 2);
  if (q.goal === "win-enough") return [...legal].filter(card => beloteTrickWinner([...q.trick, { seat: 2, card }], q.trump) === 2)
    .sort((a,b) => beloteCardRank(a, q.trump) - beloteCardRank(b, q.trump))[0].id;
  if (q.goal === "protect-points") return [...legal].sort((a,b) => beloteCardPoints(a, q.trump) - beloteCardPoints(b, q.trump))[0].id;
  return q.goal === "support" ? [...legal].sort((a, b) => beloteCardPoints(b, q.trump) - beloteCardPoints(a, q.trump))[0].id : legal[0].id;
}
export function evaluateBeloteAnswer(q: BeloteQuestion, answer: string) {
  let illegal = false;
  if (q.kind === "take") illegal = answer !== "pass" && !beloteTakeChoices(q).some(choice => choice.trump === answer);
  if (q.kind === "play") illegal = !legalBeloteCards(q.hand, q.trick, q.trump, 2).some(card => card.id === answer);
  const good = !illegal && (q.kind === "play" && q.goal === "legal" ? true
    : q.kind === "play" && q.goal === "protect-points" ? beloteCardPoints(q.hand.find(card => card.id === answer)!, q.trump) === beloteCardPoints(q.hand.find(card => card.id === beloteRecommendedAnswer(q))!, q.trump)
    : answer === beloteRecommendedAnswer(q));
  const card = q.hand.find(card => card.id === answer);
  const reason = illegal ? "illegal_play" : q.kind === "play"
    ? card?.suit === q.trick[0]?.card.suit ? "followed_suit" : card?.suit === q.trump ? "trumped" : "void_discard"
    : q.kind === "take" ? "taking_plan" : q.kind === "rank" || q.kind === "trick" && q.goal === "winner" ? "compared_ranks" : "counted_points";
  return { good, illegal, reason };
}
export function beloteLearningSelection(position: BelotePosition, selectedId: string) {
  if (position.phase !== "playing" || position.turn !== position.viewer || !position.contract) return null;
  const trump = position.contract.trump, trick = position.currentTrick;
  const card = legalBeloteCards(position.hand, trick, trump, position.viewer).find(card => card.id === selectedId);
  if (!card) return null;
  const previousWinner = beloteTrickWinner(trick, trump);
  const winner = beloteTrickWinner([...trick, { seat: position.viewer, card }], trump)!;
  return { card, previousWinner, winner, last: trick.length === 3, playerLed: !trick.length,
    followedSuit: Boolean(trick.length && card.suit === trick[0].card.suit),
    cardPoints: beloteCardPoints(card, trump),
    points: trick.reduce((sum, play) => sum + beloteCardPoints(play.card, trump), beloteCardPoints(card, trump)),
    partnerWinning: previousWinner !== undefined && previousWinner !== position.viewer && beloteSide(previousWinner) === beloteSide(position.viewer) };
}
export function createBeloteGuidedSession(seed: number): BeloteSession {
  return advanceBeloteOpponents(createBeloteSession(seed));
}
export function transitionBeloteGuidedSession(session: BeloteSession, action: BeloteAction): BeloteSession {
  if (action.type === "next-hand" || session.hand.phase === "complete" || session.hand.phase === "passed_out") throw Error("This guided deal is complete.");
  if (action.type !== "next-trick" && session.hand.turn !== 2) throw Error("Wait for your turn.");
  return advanceBeloteOpponents(transitionBeloteSession(session, action));
}
export const replayBeloteGuidedSession = (session: BeloteSession) => createBeloteGuidedSession(session.initialSeed);
