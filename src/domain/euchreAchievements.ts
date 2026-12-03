import { euchreComplete, type EuchreSession } from "./euchreSession";
import { euchreOutcomeHighlights } from "./euchreRules";
import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";

export const euchreStrongWinningMargin = 5;
export function euchreHandPerformance(session: EuchreSession) {
  const { hand } = session;
  if (hand.phase !== "complete" || !hand.result || !hand.contract || hand.completedTricks.length !== 5) return null;
  const won = hand.result.winner === 0;
  const earned = euchreOutcomeHighlights(hand.contract, hand.result);
  return { won, points: won ? hand.result.points : 0, tricks: hand.completedTricks.filter(trick => trick.winner % 2 === 0).length,
    earned, stars: won ? hand.result.points >= 2 ? 3 : 2 : 1 };
}

export function euchreMatchPerformance(session: EuchreSession) {
  if (!euchreComplete(session) || !euchreHandPerformance(session)) return null;
  const margin = session.scores[0] - session.scores[1], won = margin > 0;
  const strong = margin >= euchreStrongWinningMargin;
  return { won, strong, margin, scores: session.scores, stars: strong ? 3 : won ? 2 : 1,
    handCount: session.handNumber, highlights: session.highlights };
}

export function euchreCompletedMatchRecord(session: EuchreSession): CompletedMatchRecord | null {
  const result = euchreMatchPerformance(session);
  if (!result || !session.matchId) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.opponentProfile), score: result.margin,
    stars: result.stars, won: result.won, highlights: { ...result.highlights } };
}
