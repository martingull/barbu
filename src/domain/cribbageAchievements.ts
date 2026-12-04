import { cribbageComplete, cribbageScores, type CribbageSession } from "./cribbage";
import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";

export function cribbageDealPerformance(session: CribbageSession) {
  if (!session.review || session.review.index !== session.review.rows.length - 1 || !session.lastDeal) return null;
  const { points, highlights } = session.lastDeal;
  const margin = points[0] - points[1], won = margin > 0, strong = margin >= 10;
  return { points, highlights, margin, won, strong, stars: strong ? 3 : won ? 2 : 1 };
}

export function cribbageMatchPerformance(session: CribbageSession) {
  if (!cribbageComplete(session)) return null;
  const scores = cribbageScores(session), margin = scores[0] - scores[1];
  const won = scores[0] >= 121, strong = won && scores[1] <= 90;
  return { scores, margin, won, strong, highlights: session.highlights, stars: strong ? 3 : won ? 2 : 1 };
}

export function cribbageCompletedMatchRecord(session: CribbageSession): CompletedMatchRecord | null {
  const result = cribbageMatchPerformance(session);
  if (!result || !session.matchId) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.opponentProfile), score: result.margin,
    won: result.won, stars: result.stars, highlights: { ...result.highlights } };
}
