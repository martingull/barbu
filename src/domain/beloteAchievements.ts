import { beloteComplete, type BeloteSession } from "./beloteSession";
import { beloteOutcomeHighlights, beloteSide } from "./beloteRules";
import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";

export const beloteStrongCardPoints = 120;
export const beloteStrongWinningMargin = 250;
export function beloteHandPerformance(session: BeloteSession) {
  const { hand } = session;
  if (hand.phase !== "complete" || !hand.result || !hand.contract || hand.completedTricks.length !== 8) return null;
  const won = hand.result.winner === 0;
  const earned = beloteOutcomeHighlights(beloteSide(hand.contract.taker), hand.result, hand.beloteOwner === 2 && hand.announcements.length === 2);
  // A carried pot or the set bonus is not evidence of capturing more cards.
  const cardPoints = hand.completedTricks.filter(trick => beloteSide(trick.winner) === 0).reduce((sum, trick) => sum + trick.points, 0);
  const strong = won && (earned.capots > 0 || cardPoints >= beloteStrongCardPoints);
  return { won, strong, tied: hand.result.kind === "litige", points: hand.result.awarded[0], cardPoints,
    tricks: hand.completedTricks.filter(trick => beloteSide(trick.winner) === 0).length, earned, stars: strong ? 3 : won ? 2 : 1 };
}

export function beloteMatchPerformance(session: BeloteSession) {
  if (!beloteComplete(session) || !beloteHandPerformance(session)) return null;
  const margin = session.scores[0] - session.scores[1], won = margin > 0;
  const strong = margin >= beloteStrongWinningMargin;
  return { won, strong, margin, scores: session.scores, stars: strong ? 3 : won ? 2 : 1,
    handCount: session.handNumber, highlights: session.highlights };
}

export function beloteCompletedMatchRecord(session: BeloteSession): CompletedMatchRecord | null {
  const result = beloteMatchPerformance(session);
  if (!result || !session.matchId) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.opponentProfile), score: result.margin,
    stars: result.stars, won: result.won, highlights: { ...result.highlights } };
}
