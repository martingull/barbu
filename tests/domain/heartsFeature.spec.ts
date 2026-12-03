import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { createHeartsFeature } from "../../src/features/hearts/heartsFeature";
import { createWhistFeature } from "../../src/features/whist/whistFeature";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";
import { createHeartsSession, heartsSessionSettlement } from "../../src/domain/heartsSession";
import { startBrowserHeartsHand, playBrowserHeartsCard } from "../../src/domain/trickTakingHand";
import { heartsCompletedMatchRecord } from "../../src/domain/heartsAchievements";
import { generateHeartsPracticeSet } from "../../src/domain/heartsPractice";
import { drillStepFromGeneratedScenario } from "../../src/lessons/generatedDrill";
import { drillDecision } from "../../src/lessons/drillDecision";

function setup() {
  const data = new Map<string, string>();
  const storage = { getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); } };
  let seed = 8;
  const options = { storage: () => storage, nextSeed: () => seed++, now: () => 1000 };
  return { data, options, feature: createHeartsFeature(options) };
}

test("Hearts passing and Whist play remain isolated with shared storage", async () => {
  const { feature, options, data } = setup();
  const whist = createWhistFeature(options);
  await feature.start();
  const ids = get(feature).session!.fullHand.playerHand.slice(0, 4).map(card => card.id);
  feature.selectPass(ids[0]);
  feature.openTable("learn");
  const saved = data.get(heartsSaveKey);
  await whist.start();
  whist.play(get(whist).session!.fullHand.legalCardIds[0]);
  expect(data.get(heartsSaveKey)).toBe(saved);
  feature.resume();
  expect(get(feature).session!.selectedPassCardIds).toEqual([ids[0]]);
  feature.selectPass(ids[1]);
  feature.selectPass(ids[2]);
  feature.selectPass(ids[3]);
  expect(get(feature).error).toContain("Remove one card");
  feature.pass();
  expect(get(feature).session!.phase).toBe("playing");
  expect(get(feature).session!.selectedPassCardIds).toEqual([]);
  expect(get(whist).session!.fullHand.completedTricks).toHaveLength(1);
});

test("Hearts double taps deal once, play once and preserve review on resume", async () => {
  const { feature, options } = setup();
  await Promise.all([feature.start(), feature.start()]);
  expect(get(feature).session!.fullHand.id).toContain("8");
  for (const card of get(feature).session!.fullHand.playerHand.slice(0, 3)) feature.selectPass(card.id);
  feature.pass();
  const cardId = get(feature).session!.fullHand.legalCardIds[0];
  feature.select(cardId);
  feature.select(cardId);
  const reviewed = get(feature).session!;
  expect(reviewed.fullHandReviewTrickCount).toBe(1);
  feature.play(reviewed.fullHand.legalCardIds[0]);
  expect(get(feature).session).toEqual(reviewed);
  const restored = createHeartsFeature(options);
  restored.resume();
  expect(get(restored).session).toEqual(reviewed);
  restored.nextTrick();
  expect(get(restored).session!.fullHandReviewTrickCount).toBe(0);
  expect(get(restored).selectedCardId).toBe("");
});

test("Hearts can resume in memory when storage is unavailable", async () => {
  const feature = createHeartsFeature({ storage: () => { throw Error("unavailable"); }, nextSeed: () => 4 });
  await feature.start();
  feature.selectPass(get(feature).session!.fullHand.playerHand[0].id);
  const session = get(feature).session;
  expect(get(feature).error).toContain("could not be saved");
  feature.openTable();
  feature.resume();
  expect(get(feature).session).toEqual(session);
});

test("automatic trick pace is optional, persistent, and independent of saved matches", async () => {
  const { feature, data, options } = setup();
  await feature.start();
  const saved = data.get(heartsSaveKey);
  expect(get(feature.trickPace)).toBe(false);
  feature.trickPace.set(true);
  expect(get(createHeartsFeature(options).trickPace)).toBe(true);
  expect(data.get(heartsSaveKey)).toBe(saved);
  feature.trickPace.set(false);
  expect(get(createHeartsFeature(options).trickPace)).toBe(false);
  const unavailable = createHeartsFeature({ storage: () => { throw Error("unavailable"); }, nextSeed: () => 3 });
  unavailable.trickPace.set(true);
  expect(get(unavailable.trickPace)).toBe(true);
});

test("opponent choice applies to new matches, not existing saves", async () => {
  const { feature, data, options } = setup();
  feature.opponentPreference.set("jack");
  await feature.start();
  expect(get(feature).session!.fullHand.heartsOpponentProfile).toBe("jack");
  const saved = data.get(heartsSaveKey);
  feature.openTable("play");
  feature.opponentPreference.set("dame");
  expect(data.get(heartsSaveKey)).toBe(saved);
  const restored = createHeartsFeature(options);
  expect(get(restored.opponentPreference)).toBe("dame");
  restored.resume();
  expect(get(restored).session!.fullHand.heartsOpponentProfile).toBe("jack");
  await restored.start();
  expect(get(restored).session!.fullHand.heartsOpponentProfile).toBe("dame");
});

test("only settled independent matches count, including a recovered terminal save", async () => {
  const { data, options } = setup();
  let hand = startBrowserHeartsHand(8, "jack");
  for (let i = 0; i < 12; i++) hand = playBrowserHeartsCard(hand, hand.legalCardIds[0]);
  const complete = playBrowserHeartsCard(hand, hand.legalCardIds[0]);
  const starting = { ...createHeartsSession(8, "jack"), matchId: "test-match", phase: "playing" as const, fullHand: hand };
  const points = heartsSessionSettlement({ ...starting, fullHand: complete }).result!.seatPenalties;
  const session = { ...starting, scores: { You: 0, Tutor: 100 - points.Tutor, Left: 40, Right: 40 } };
  expect(heartsCompletedMatchRecord(session)).toBeNull();
  expect(heartsCompletedMatchRecord({ ...starting, fullHand: complete })).toBeNull();
  data.set(heartsSaveKey, JSON.stringify(saveHeartsSession(session, "now")));
  const normalStorage = options.storage();
  const failClear = { ...normalStorage, removeItem(key: string) { if (key === heartsSaveKey) throw Error("blocked"); normalStorage.removeItem(key); } };
  const feature = createHeartsFeature({ ...options, storage: () => failClear });
  feature.opponentPreference.set("dame");
  feature.resume();
  feature.play(hand.legalCardIds[0]);
  const performance = heartsCompletedMatchRecord(get(feature).session!)!;
  expect(performance.profile).toBe("jack");
  expect(get(feature.records).jack).toMatchObject({ matches: 1, wins: Number(performance.won), bestStars: performance.stars });
  expect(get(feature.records).dame.matches).toBe(0);
  const restored = createHeartsFeature(options);
  restored.resume();
  restored.play(hand.legalCardIds[0]);
  expect(get(restored.records).jack.matches).toBe(1);
  expect(data.has(heartsSaveKey)).toBe(false);
  await restored.start(true);
  expect(get(restored).session!.matchId).not.toBe(session.matchId);
  expect(get(restored.records).jack.matches).toBe(1);
});

test("generated lesson adapter preserves every Hearts decision and explanation", () => {
  for (const scenario of generateHeartsPracticeSet(12).scenarios) {
    const step = drillStepFromGeneratedScenario(scenario);
    expect(step.trick.legalCardIds).toEqual(scenario.legalCardIds);
    for (const outcome of scenario.outcomes) {
      const card = scenario.playerHand.find(card => card.id === outcome.cardId)!;
      const decision = drillDecision(step, card);
      expect(decision.result.outcome).toBe(outcome.outcomeKind);
      expect(decision.result.reason).toBe(outcome.reason);
      expect(decision.feedback).toBe(outcome.explanation);
    }
  }
});
