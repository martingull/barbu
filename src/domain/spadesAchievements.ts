import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";
import { spadesOpponentSideSeats, spadesPlayerSideSeats, type SpadesHandResult } from "./spadesScoring";
import { spadesSessionComplete, spadesSessionSettlement, type SpadesSession } from "./spadesSession";

export const spadesStrongWinningMargin = 100;

function handPerformance(result: SpadesHandResult) {
  if (result.playerSideTricks + result.opponentSideTricks !== 13) return null;
  const ownNil = result.nilResults.filter(nil => spadesPlayerSideSeats.includes(nil.seat));
  const theirNil = result.nilResults.filter(nil => spadesOpponentSideSeats.includes(nil.seat));
  const books = result.playerSideTricks - ownNil.reduce((sum, nil) => sum + nil.tricks, 0);
  const theirBooks = result.opponentSideTricks - theirNil.reduce((sum, nil) => sum + nil.tricks, 0);
  // Bag deltas are net of penalties; recover the actual overtricks for the hand.
  const bags = result.playerSideBags + result.playerSideBagPenalty / 10;
  if (books < 0 || theirBooks < 0 || !Number.isInteger(bags) || bags < 0 || bags > 13) return null;
  const contractMade = books >= result.playerSideBid && ownNil.every(nil => nil.tricks === 0);
  const exact = contractMade && books === result.playerSideBid && bags === 0;
  return { books, bid: result.playerSideBid, bags, contractMade, exact,
    nil: ownNil.some(nil => nil.seat === "You" && nil.tricks === 0),
    setOpponents: result.opponentSideBid > 0 && theirBooks < result.opponentSideBid,
    points: result.playerSideScore, stars: exact ? 3 : contractMade ? 2 : 1 };
}

export function spadesHandPerformance(session: SpadesSession) {
  const { result } = spadesSessionSettlement(session);
  return result ? handPerformance(result) : null;
}

export function spadesMatchPerformance(session: SpadesSession) {
  if (!spadesSessionComplete(session)) return null;
  const { scores, result } = spadesSessionSettlement(session);
  if (!result) return null;
  const hands = [...session.results, result].map(handPerformance).filter(hand => hand !== null);
  const margin = scores.playerSide - scores.opponentSide, won = margin > 0;
  const strongWin = margin >= spadesStrongWinningMargin;
  return { scores, margin, won, strongWin, stars: strongWin ? 3 : won ? 2 : 1,
    handCount: session.results.length + 1, contractHands: hands.filter(hand => hand.contractMade).length,
    exactHands: hands.filter(hand => hand.exact).length, nils: hands.filter(hand => hand.nil).length,
    sets: hands.filter(hand => hand.setOpponents).length };
}

export function spadesCompletedMatchRecord(session: SpadesSession): CompletedMatchRecord | null {
  const result = spadesMatchPerformance(session);
  if (!session.matchId || !result) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.fullHand.opponentProfile),
    score: result.margin, stars: result.stars, won: result.won,
    highlights: { contractHands: result.contractHands, exactHands: result.exactHands, nils: result.nils, sets: result.sets } };
}
