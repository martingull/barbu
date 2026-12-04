import { barbuSeatTotals, barbuSessionComplete, type BarbuHandResult, type BarbuSession } from "./barbuSession";
import { contractScoreMeta } from "./contractScoring";
import { trickTakingSeats } from "./trickTakingScore";
import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";

export function barbuContractPerformance(result: BarbuHandResult) {
  const { contract, playerPenalty: score } = result;
  const meta = contractScoreMeta(contract);
  const clean = meta.kind === "avoidance" && score === 0;
  const strong = clean || contract === "Hearts Trumps" && score >= 25 || contract === "Domino" && score === 45;
  const good = strong || (meta.kind === "avoidance" ? score <= meta.totalValue / 4
    : contract === "Hearts Trumps" ? score >= 20 : score === 20);
  return { contract, score, good, strong, stars: strong ? 3 : good ? 2 : 1,
    highlights: { cleanContracts: Number(clean), noTricks: Number(contract === "No Tricks" && clean),
      trumpFive: Number(contract === "Hearts Trumps" && strong), dominoFirst: Number(contract === "Domino" && strong) } };
}

export function barbuMatchPerformance(session: BarbuSession) {
  if (!barbuSessionComplete(session)) return null;
  const scores = barbuSeatTotals(session.results), score = scores.You;
  const place = 1 + trickTakingSeats.filter(seat => scores[seat] > score).length;
  const highlights = { cleanContracts: 0, noTricks: 0, trumpFive: 0, dominoFirst: 0 };
  for (const result of session.results) {
    const earned = barbuContractPerformance(result).highlights;
    for (const key of Object.keys(highlights) as (keyof typeof highlights)[]) highlights[key] += earned[key];
  }
  return { score, place, won: place === 1, sharedFirst: place === 1 && trickTakingSeats.some(seat => seat !== "You" && scores[seat] === score),
    stars: place === 1 ? 3 : place === 2 ? 2 : 1, highlights };
}

export function barbuCompletedMatchRecord(session: BarbuSession): CompletedMatchRecord | null {
  const result = barbuMatchPerformance(session);
  return result && session.matchId ? { id: session.matchId, profile: normalizeOpponentProfile(session.opponentProfile),
    score: result.score, won: result.won, stars: result.stars, highlights: result.highlights } : null;
}
