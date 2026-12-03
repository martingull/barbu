import { expect, test } from "@playwright/test";
import { heartsHandPerformance, heartsHandStars, heartsMatchPerformance, heartsMatchStars } from "../../src/domain/heartsAchievements";
import { createHeartsSession, heartsDefendedMoon, heartsSessionSettlement, transitionHeartsSession, type HeartsHandResult, type HeartsSession } from "../../src/domain/heartsSession";
import type { CompletedHandTrick, Seat } from "../../src/domain/types";
import { startBrowserHeartsHand, playBrowserHeartsCard } from "../../src/domain/trickTakingHand";
import { addSeatPenalties, emptySeatPenalties, trickTakingSeats } from "../../src/domain/trickTakingScore";
import { normalizeHeartsSave, restoreHeartsSession, saveHeartsSession } from "../../src/persistence/heartsSave";

function finished(seed = 8): HeartsSession {
  let fullHand = startBrowserHeartsHand(seed);
  while (fullHand.status !== "complete") fullHand = playBrowserHeartsCard(fullHand, fullHand.legalCardIds[0]);
  return { ...createHeartsSession(seed), phase: "playing", passDirection: "hold", fullHand };
}

const clean: HeartsHandResult = { handNumber: 1, seatPenalties: { You: 0, Tutor: 13, Left: 8, Right: 5 }, playerTricks: 0 };
const cleanWithTricks: HeartsHandResult = { ...clean, handNumber: 2, playerTricks: 4 };
const moon: HeartsHandResult = { handNumber: 3, seatPenalties: { You: 0, Tutor: 26, Left: 26, Right: 26 }, moonShooter: "You", playerTricks: 8 };
const opponentMoon: HeartsHandResult = { handNumber: 4, seatPenalties: { You: 26, Tutor: 0, Left: 26, Right: 26 }, moonShooter: "Tutor", playerTricks: 0 };

test("a completed hand has its own rating before the match finishes", () => {
  expect(heartsHandPerformance(createHeartsSession(8))).toBeNull();
  const session = finished();
  const result = heartsSessionSettlement(session).result!;
  expect(heartsHandPerformance(session)).toMatchObject({ score: result.seatPenalties.You, tricks: result.playerTricks,
    stars: heartsHandStars(result.seatPenalties.You) });
  expect(heartsMatchPerformance(session)).toBeNull();
});

test("hand stars depend on points, and match stars depend only on placement", () => {
  expect(Array.from({ length: 27 }, (_, score) => heartsHandStars(score))).toEqual([3, ...Array(5).fill(2), ...Array(21).fill(1)]);
  expect([1, 2, 3, 4].map(heartsMatchStars)).toEqual([3, 2, 1, 1]);
});

test("actual completed deals can achieve three stars with clean tricks and two stars with low penalties", () => {
  let cleanWithWins = false, lowScore = false, moonDefense = false;
  for (let seed = 0; seed < 128 && !(cleanWithWins && lowScore && moonDefense); seed++) {
    const session = finished(seed);
    const rating = heartsHandPerformance(session)!;
    if (rating.clean && rating.tricks > 0) {
      expect(rating.stars).toBe(3);
      expect(rating.trickless).toBe(false);
      cleanWithWins = true;
    }
    if (rating.score > 0 && rating.score <= 5) {
      expect(rating.stars).toBe(2);
      lowScore = true;
    }
    if (rating.moonDefended) {
      const next = transitionHeartsSession(session, { type: "next-hand", seed: 9 });
      const restored = normalizeHeartsSave(JSON.parse(JSON.stringify(saveHeartsSession(next, "now"))))!;
      expect(restored.results[0].moonDefended).toBe(true);
      moonDefense = true;
    }
  }
  expect({ cleanWithWins, lowScore, moonDefense }).toEqual({ cleanWithWins: true, lowScore: true, moonDefense: true });
});

test("moon defense requires the player to break an opposing monopoly of at least 13 penalties", () => {
  const trick = (winner: Seat, penalty: number): CompletedHandTrick => ({ winner, winnerIndex: trickTakingSeats.indexOf(winner), cards: [], penalty, outcome: "stayed_clear" });
  expect(heartsDefendedMoon([trick("Tutor", 13), trick("You", 1)])).toBe(true);
  expect(heartsDefendedMoon([trick("Tutor", 13), trick("Tutor", 4), trick("Tutor", 4), trick("Tutor", 4), trick("You", 1)])).toBe(true);
  expect(heartsDefendedMoon([trick("Tutor", 12), trick("You", 1)])).toBe(false);
  expect(heartsDefendedMoon([trick("Tutor", 13), trick("Right", 1), trick("You", 1)])).toBe(false);
  expect(heartsDefendedMoon([trick("Tutor", 13), trick("You", 0)])).toBe(false);
  expect(heartsDefendedMoon([trick("You", 13), trick("Tutor", 1)])).toBe(false);
});

test("Hearts match stars reward placement; separate highlights count the whole match", () => {
  const session = finished();
  const current = heartsSessionSettlement(session).result!;
  const results: HeartsHandResult[] = [clean, cleanWithTricks, moon, opponentMoon,
    { handNumber: 5, seatPenalties: { You: 1, Tutor: 7, Left: 0, Right: 18 }, playerTricks: 2, moonDefended: true },
    { handNumber: 6, seatPenalties: { You: 2, Tutor: 7, Left: 0, Right: 17 }, playerTricks: 3 }];
  const scores = results.reduce((total, hand) => addSeatPenalties(total, hand.seatPenalties), emptySeatPenalties());
  const match = { ...session, scores, results };
  const performance = heartsMatchPerformance(match)!;
  expect(performance).toMatchObject({ stars: 3, place: 1, firstPlace: true, sharedFirst: false,
    cleanHands: 2 + Number(current.seatPenalties.You === 0 && !current.moonShooter), tricklessHands: 1 + Number(current.playerTricks === 0 && current.seatPenalties.You === 0 && !current.moonShooter),
    moonShots: 1 + Number(current.moonShooter === "You"), moonDefenses: 1 + Number(current.moonDefended), handCount: 7, score: scores.You + current.seatPenalties.You });
  expect(heartsMatchPerformance(createHeartsSession(8))).toBeNull();
  expect(heartsMatchPerformance(session)).toBeNull();
});

test("a tied first counts as first, while a completed losing match still gets one star", () => {
  const session = finished();
  const points = heartsSessionSettlement(session).result!.seatPenalties;
  const tie = heartsMatchPerformance({ ...session, scores: { You: 30 - points.You, Tutor: 30 - points.Tutor, Left: 100 - points.Left, Right: 50 } })!;
  expect(tie).toMatchObject({ firstPlace: true, sharedFirst: true, place: 1, stars: 3 });
  const second = heartsMatchPerformance({ ...session, scores: { You: 30 - points.You, Tutor: 20 - points.Tutor, Left: 100 - points.Left, Right: 50 } })!;
  expect(second).toMatchObject({ firstPlace: false, place: 2, stars: 2 });
  const lost = heartsMatchPerformance({ ...session, scores: { You: 100 - points.You, Tutor: 30, Left: 40, Right: 50 } })!;
  expect(lost).toMatchObject({ firstPlace: false, place: 4, stars: 1 });
});

test("old saves retain known score achievements but never invent missing trick counts", () => {
  const initial = createHeartsSession(3);
  const legacy = { handNumber: 1, seatPenalties: clean.seatPenalties };
  const saved = saveHeartsSession({ ...initial, results: [legacy, { ...clean, handNumber: 2, playerTricks: 14 }, { ...clean, handNumber: 3 }] }, "now")!;
  const restored = restoreHeartsSession(normalizeHeartsSave(JSON.parse(JSON.stringify(saved)))!);
  expect(restored.results.map(hand => hand.playerTricks)).toEqual([undefined, undefined, 0]);
  const end = finished();
  const result = heartsSessionSettlement(end).result!;
  const performance = heartsMatchPerformance({ ...end, results: restored.results, scores: { You: 0, Tutor: 100 - result.seatPenalties.Tutor, Left: 40, Right: 40 } })!;
  expect(performance.cleanHands).toBe(3 + Number(result.seatPenalties.You === 0 && !result.moonShooter));
  expect(performance.tricklessHands).toBe(1 + Number(result.playerTricks === 0 && result.seatPenalties.You === 0 && !result.moonShooter));
  expect(performance.moonDefenses).toBe(Number(result.moonDefended));
});

test("a replay does not record achievements until the hand actually settles", () => {
  const session = finished();
  const first = heartsSessionSettlement(session).result!;
  const replay = transitionHeartsSession(session, { type: "replay" });
  expect(replay.results).toEqual([]);
  expect(heartsMatchPerformance(replay)).toBeNull();
  const advanced = transitionHeartsSession(session, { type: "next-hand", seed: 9 });
  expect(advanced.results).toEqual([first]);
  expect(transitionHeartsSession(advanced, { type: "next-hand", seed: 10 })).toBe(advanced);
});
