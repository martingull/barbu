import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";
import { whistHandResultFor, whistSessionComplete, whistSessionSettlement, type WhistSession } from "./whistSession";

export function whistHandPerformance(session: WhistSession) {
  if (session.fullHand.status !== "complete" || session.fullHand.completedTricks.length !== 13) return null;
  const tricks = session.fullHand.completedTricks.filter(trick => trick.winnerIndex % 2 === 0).length;
  return { tricks, won: tricks >= 7, strong: tricks >= 9, sweep: tricks === 13,
    stars: tricks >= 9 ? 3 : tricks >= 7 ? 2 : 1 };
}

export function whistMatchPerformance(session: WhistSession) {
  if (!whistSessionComplete(session) || !whistHandPerformance(session)) return null;
  const settlement = whistSessionSettlement(session);
  const rubber = session.mode === "rubber";
  const scores = rubber ? settlement.games : settlement.points;
  const won = scores.playerSide > scores.opponentSide;
  const shutout = won && scores.opponentSide === 0;
  const results = [...session.results, whistHandResultFor(session.fullHand, session.results.length + 1)];
  const valid = results.filter(result => result.playerSideOddTricks > 0 && result.playerSideOddTricks <= 7 && result.opponentSideOddTricks === 0);
  return { scores, rubber, won, shutout, margin: scores.playerSide - scores.opponentSide,
    stars: shutout ? 3 : won ? 2 : 1, strongHands: valid.filter(result => result.playerSideOddTricks >= 3).length,
    sweeps: valid.filter(result => result.playerSideOddTricks === 7).length, handCount: results.length };
}

export function whistCompletedMatchRecord(session: WhistSession): CompletedMatchRecord | null {
  const result = whistMatchPerformance(session);
  if (!session.matchId || !result) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.fullHand.opponentProfile),
    score: result.margin, won: result.won, stars: result.stars,
    highlights: { strongHands: result.strongHands, sweeps: result.sweeps, shutouts: Number(result.shutout) } };
}
