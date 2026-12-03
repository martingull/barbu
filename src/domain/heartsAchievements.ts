import { heartsHandPenaltyTotal, heartsSessionSettlement, type HeartsHandResult, type HeartsSession } from "./heartsSession";
import { trickTakingSeats } from "./trickTakingScore";
import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";

export const heartsGoodHandLimit = 5;

export function heartsHandStars(score: number) {
  return score === 0 ? 3 : score <= heartsGoodHandLimit ? 2 : 1;
}

export function heartsMatchStars(place: number) {
  return place === 1 ? 3 : place === 2 ? 2 : 1;
}

export function hasHeartsHandScore(result: HeartsHandResult) {
  const points = result.seatPenalties;
  if (!trickTakingSeats.every(seat => Number.isInteger(points[seat]) && points[seat] >= 0 && points[seat] <= heartsHandPenaltyTotal)) return false;
  return result.moonShooter
    ? trickTakingSeats.every(seat => points[seat] === (seat === result.moonShooter ? 0 : heartsHandPenaltyTotal))
    : trickTakingSeats.reduce((total, seat) => total + points[seat], 0) === heartsHandPenaltyTotal
      && trickTakingSeats.every(seat => points[seat] < heartsHandPenaltyTotal);
}

function isTricklessSuccess(hand: HeartsHandResult) {
  return hand.playerTricks === 0 && hand.seatPenalties.You === 0 && !hand.moonShooter;
}

function isCleanHand(hand: HeartsHandResult) {
  return hand.seatPenalties.You === 0 && !hand.moonShooter;
}

function isMoonDefense(hand: HeartsHandResult) {
  return hand.moonDefended === true && hand.seatPenalties.You > 0 && !hand.moonShooter;
}

export function heartsHandPerformance(session: HeartsSession) {
  const { result } = heartsSessionSettlement(session);
  if (!result) return null;
  const score = result.seatPenalties.You;
  const trickless = isTricklessSuccess(result);
  const moon = result.moonShooter === "You";
  return { score, tricks: result.playerTricks, trickless, moon, clean: isCleanHand(result),
    moonDefended: isMoonDefense(result), stars: heartsHandStars(score) };
}

export function heartsMatchPerformance(session: HeartsSession) {
  const settlement = heartsSessionSettlement(session);
  if (!settlement.complete || !settlement.result) return null;
  const hands = [...session.results, settlement.result].filter(hasHeartsHandScore);
  const cleanHands = hands.filter(isCleanHand).length;
  // Taking no tricks is not a successful avoidance hand if an opponent shoots the moon.
  const tricklessHands = hands.filter(isTricklessSuccess).length;
  const moonShots = hands.filter(hand => hand.moonShooter === "You").length;
  const moonDefenses = hands.filter(isMoonDefense).length;
  const score = settlement.scores.You;
  const place = 1 + trickTakingSeats.filter(seat => settlement.scores[seat] < score).length;
  const firstPlace = place === 1;
  const sharedFirst = firstPlace && trickTakingSeats.some(seat => seat !== "You" && settlement.scores[seat] === score);
  return { score, place, firstPlace, sharedFirst, cleanHands, tricklessHands, moonShots, moonDefenses,
    handCount: session.results.length + 1, stars: heartsMatchStars(place) };
}

export function heartsCompletedMatchRecord(session: HeartsSession): CompletedMatchRecord | null {
  if (!session.matchId || session.fullHand.status !== "complete") return null;
  const performance = heartsMatchPerformance(session);
  if (!performance) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.fullHand.heartsOpponentProfile),
    stars: performance.stars, won: performance.firstPlace, score: performance.score,
    highlights: { cleanHands: performance.cleanHands, tricklessHands: performance.tricklessHands,
      moonShots: performance.moonShots, moonDefenses: performance.moonDefenses } };
}
