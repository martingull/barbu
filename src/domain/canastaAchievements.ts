import { canastaComplete, canastaHandHighlights, type CanastaSession } from "./canastaSession";
import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";

export const canastaStrongWinningMargin = 2000;

export function canastaHandPerformance(session: CanastaSession) {
  const result = session.hand.result;
  if (session.hand.phase !== "complete" || !result) return null;
  const [ours, theirs] = result.scores, earned = canastaHandHighlights(result);
  const won = ours.total > theirs.total;
  const strong = won && earned.cleanHands > 0 && (earned.canastas >= 2 || earned.specialHands > 0);
  return { won, strong, points: ours.total, margin: ours.total - theirs.total, earned, stars: strong ? 3 : won ? 2 : 1 };
}

export function canastaMatchPerformance(session: CanastaSession) {
  if (!canastaComplete(session) || !canastaHandPerformance(session)) return null;
  const margin = session.scores[0] - session.scores[1], won = margin > 0, strong = margin >= canastaStrongWinningMargin;
  return { won, strong, margin, scores: session.scores, stars: strong ? 3 : won ? 2 : 1,
    handCount: session.handNumber, highlights: session.highlights ?? canastaHandHighlights(session.hand.result!) };
}

export function canastaCompletedMatchRecord(session: CanastaSession): CompletedMatchRecord | null {
  const result = canastaMatchPerformance(session);
  if (!result || !session.matchId) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.opponentProfile), score: result.margin,
    stars: result.stars, won: result.won, highlights: { ...result.highlights } };
}
