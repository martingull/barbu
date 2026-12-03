import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { createGinSession, ginComplete, replayGinHand, transitionGinSession, type GinSession } from "../../src/domain/ginRummySession";
import { advanceGinOpponent, chooseGinAction, ginObservation } from "../../src/domain/ginRummyPolicy";
import { defaultGinSettings, type GinSettings } from "../../src/domain/ginRummyRules";
import { normalizeOpponentProfile, opponentProfiles, type OpponentProfile } from "../../src/domain/opponentProfiles";
import { ginCompletedMatchRecord, ginHandPerformance, ginMatchPerformance } from "../../src/domain/ginAchievements";
import { ginSaveKey, normalizeGinSave, restoreGinSession, saveGinSession } from "../../src/persistence/ginRummySave";
import { createGinRummyFeature } from "../../src/features/gin-rummy/ginRummyFeature";
import { ginChallengeProgress } from "../../src/features/gin-rummy/ginProgression";
import { createHapticFeedback, type HapticEvent } from "../../src/features/hapticFeedback";

function completeHand(start: GinSession) {
  let session = start, count = 0;
  while (session.hand.phase !== "complete" && count++ < 200) {
    const action = chooseGinAction(ginObservation(session), session.hand.turn === 0 ? "barbu" : normalizeOpponentProfile(session.opponentProfile));
    session = transitionGinSession(session, action);
    expect(new Set([...session.hand.hands.flat(), ...session.hand.stock, ...session.hand.discards].map(card => card.id)).size).toBe(52);
  }
  expect(session.hand.phase).toBe("complete");
  return session;
}

test("opponent profiles preserve Gin's cards and rules and survive replay and restore", () => {
  const initial = createGinSession(8);
  const results = opponentProfiles.map(profile => {
    const dealt = createGinSession(8, defaultGinSettings, profile);
    expect(dealt.hand).toEqual(initial.hand);
    const finished = completeHand(dealt);
    expect(restoreGinSession(normalizeGinSave(saveGinSession(finished, "now"))!)).toEqual(finished);
    expect(replayGinHand(finished)).toEqual(dealt);
    const next = transitionGinSession(finished, { type: "next", seed: 15 });
    expect(normalizeOpponentProfile(next.opponentProfile)).toBe(profile);
    const hidden = structuredClone(dealt);
    const other = hidden.hand.turn === 0 ? 1 : 0;
    [hidden.hand.hands[other][0], hidden.hand.stock[0]] = [hidden.hand.stock[0], hidden.hand.hands[other][0]];
    expect(chooseGinAction(ginObservation(hidden), profile)).toEqual(chooseGinAction(ginObservation(dealt), profile));
    return finished;
  });
  expect(new Set(results.map(session => JSON.stringify(session.events))).size).toBe(3);
});

test("Gin difficulty improves across common deals in both scoring agreements", () => {
  test.setTimeout(120_000);
  for (const settings of [defaultGinSettings, { profile: "american" }] as GinSettings[]) {
    const margins = opponentProfiles.map(profile => {
      let margin = 0;
      for (let seed = 1; seed <= 128; seed++) {
        const result = completeHand(createGinSession(seed, settings, profile));
        margin += result.scores[0] - result.scores[1];
      }
      return margin;
    });
    expect(margins[0], `${settings.profile}: ${margins.join(", ")}`).toBeGreaterThan(margins[1]);
    expect(margins[1], `${settings.profile}: ${margins.join(", ")}`).toBeGreaterThan(margins[2]);
  }
});

function completeGame(seed: number, settings: GinSettings, profile: OpponentProfile) {
  let session = createGinSession(seed, settings, profile), hands = 0;
  while (!ginComplete(session) && hands++ < 50) {
    session = completeHand(session);
    if (!ginComplete(session)) session = transitionGinSession(session, { type: "next", seed: seed + hands });
  }
  expect(ginComplete(session)).toBe(true);
  return session;
}

test("Gin ratings and highlights use settled results and replay only committed history", () => {
  const session = completeGame(8, defaultGinSettings, "jack");
  const result = ginMatchPerformance(session)!;
  expect(result.won).toBe(session.scores[0] >= 100);
  expect(result.margin).toBe(session.scores[0] - session.scores[1]);
  expect(Object.values(result.highlights).reduce((sum, count) => sum + count, 0)).toBe(session.wins[0]);
  const restored = restoreGinSession(normalizeGinSave(saveGinSession(session, "now"))!);
  expect(ginMatchPerformance(restored)).toEqual(result);
  const replay = replayGinHand(session);
  const hand = ginHandPerformance(session)!;
  expect(Object.values(replay.highlights).reduce((sum, count) => sum + count, 0)).toBe(session.wins[0] - Number(hand.won));
  expect(ginMatchPerformance(replay)).toBeNull();
});

test("Gin records are scoped by scoring agreement, deduplicated, and saved matches retain difficulty", async () => {
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  const options = { storage, nextSeed: () => 9 };
  const session = completeGame(8, defaultGinSettings, "jack");
  const legacy = saveGinSession(session, "legacy");
  data.set(ginSaveKey, JSON.stringify(legacy));
  const feature = createGinRummyFeature(options);
  feature.resume();
  const completed = get(feature).session!;
  const match = ginCompletedMatchRecord(completed)!;
  expect(get(feature.records.classic).jack).toMatchObject({ matches: 1, wins: Number(match.won) });
  expect(ginChallengeProgress(get(feature.records.classic)).items[0].complete).toBe(true);
  expect(ginChallengeProgress(get(feature.records.american)).completed).toBe(0);
  feature.replay();
  expect(get(feature).session).toEqual(completed);
  data.set(ginSaveKey, JSON.stringify(legacy));
  const recovered = createGinRummyFeature(options);
  recovered.resume();
  expect(get(recovered.records.classic).jack.matches).toBe(1);
  expect(get(recovered.records.classic.latestCompletion)).toBeNull();
  recovered.openTable(); recovered.selectSettings({ profile: "american" }); recovered.opponentPreference.set("dame");
  await recovered.start();
  const active = get(recovered).session!;
  expect(active.settings.profile).toBe("american");
  expect(active.opponentProfile).toBe("dame");
  recovered.opponentPreference.set("jack"); recovered.resume();
  expect(get(recovered).session).toEqual(active);
});

test("Gin accepted draws, discards and card selection share device haptics", async () => {
  const pulses: HapticEvent[] = [];
  const storage = () => undefined;
  const feedback = createHapticFeedback(storage, event => { pulses.push(event); });
  const feature = createGinRummyFeature({ storage, nextSeed: () => 1 }, feedback);
  await feature.start();
  expect(get(feature).session).toEqual(expect.objectContaining(advanceGinOpponent(createGinSession(1))));
  feature.act({ type: "draw", source: "discard" });
  const hand = get(feature).session!.hand;
  const card = hand.hands[0].find(card => card.id !== hand.blockedDiscard)!;
  feature.select(hand.blockedDiscard);
  feature.select(card.id);
  feature.act({ type: "discard", cardId: card.id });
  expect(pulses).toEqual(["play", "selection", "play"]);
  feature.resume();
  expect(pulses).toHaveLength(3);
  feedback.set(false);
  const next = get(feature).session!;
  feature.act(chooseGinAction(ginObservation(next)));
  expect(pulses).toHaveLength(3);
});
