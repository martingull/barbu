import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";
import { ginComplete, ginFinalScores, type GinSession } from "./ginRummySession";

export const ginStrongWinningMargin = 50;

export function ginHandPerformance(session: GinSession) {
  const result = session.hand.result;
  if (session.hand.phase !== "complete" || !result) return null;
  const won = result.winner === 0;
  const gin = won && result.kind === "gin", undercut = won && result.kind === "undercut";
  return { won, gin, undercut, draw: result.kind === "draw", points: won ? result.points : 0,
    deadwood: result.layouts[0].points, stars: gin || undercut ? 3 : won ? 2 : 1 };
}

export function ginMatchPerformance(session: GinSession) {
  if (!ginComplete(session) || !ginHandPerformance(session)) return null;
  const won = session.scores[0] > session.scores[1];
  const margin = session.scores[0] - session.scores[1];
  const strongWin = won && margin >= ginStrongWinningMargin;
  const shutout = won && session.scores[1] === 0;
  return { won, margin, strongWin, shutout, scores: ginFinalScores(session), handPoints: session.scores,
    stars: strongWin ? 3 : won ? 2 : 1, highlights: session.highlights, handCount: session.handNumber };
}

export function ginCompletedMatchRecord(session: GinSession): CompletedMatchRecord | null {
  const result = ginMatchPerformance(session);
  if (!session.matchId || !result) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.opponentProfile), score: result.margin,
    won: result.won, stars: result.stars, highlights: { ...result.highlights, shutouts: Number(result.shutout) } };
}
