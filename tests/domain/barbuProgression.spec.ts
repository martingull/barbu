import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { opponentProfiles } from "../../src/domain/opponentProfiles";
import { barbuContractPerformance, barbuMatchPerformance, barbuCompletedMatchRecord } from "../../src/domain/barbuAchievements";
import { barbuSeatTotals, createBarbuSession, transitionBarbuSession } from "../../src/domain/barbuSession";
import { createBarbuFeature } from "../../src/features/barbu/barbuFeature";
import { barbuSaveKey, normalizeBarbuSave, saveBarbuSession, restoreBarbuSession } from "../../src/persistence/barbuSave";
import { createHapticFeedback, type HapticEvent } from "../../src/features/hapticFeedback";
import { finishBarbuForProgression, advanceBarbuForProgression } from "../fixtures/barbuProgressionFixture";

test("Barbu difficulty changes legal public-information play across seven-contract sessions", () => {
  const scores = [];
  for (const profile of opponentProfiles) {
    let score = 0;
    for (let seed = 1; seed <= 32; seed++) {
      const { session, before } = finishBarbuForProgression(seed, profile);
      const result = barbuMatchPerformance(session)!;
      expect(session.results).toHaveLength(7);
      expect(Object.values(barbuSeatTotals(session.results)).reduce((a,b) => a+b,0)).toBe(0);
      expect(result.stars).toBe(result.place === 1 ? 3 : result.place === 2 ? 2 : 1);
      expect(restoreBarbuSession(normalizeBarbuSave(saveBarbuSession(before, "2026-12-04"))!)).toEqual(before);
      expect(barbuCompletedMatchRecord(before)).toBeNull();
      score += result.score;
    }
    scores.push(score);
  }
  expect(scores[0]).toBeGreaterThan(scores[1]);
  expect(scores[1]).toBeGreaterThan(scores[2]);
});

test("Barbu achievements distinguish avoidance, trump taking and Domino finishes", () => {
  const { session } = finishBarbuForProgression(8, "jack");
  for (const result of session.results) {
    const performance = barbuContractPerformance(result);
    expect(performance.stars).toBe(performance.strong ? 3 : performance.good ? 2 : 1);
    expect(performance.highlights.cleanContracts).toBe(Number(result.contract !== "Hearts Trumps" && result.contract !== "Domino" && result.playerPenalty === 0));
    expect(performance.highlights.dominoFirst).toBe(Number(result.contract === "Domino" && result.playerPenalty === 45));
    expect(performance.highlights.trumpFive).toBe(Number(result.contract === "Hearts Trumps" && result.playerPenalty >= 25));
    expect(performance.highlights.noTricks).toBe(Number(result.contract === "No Tricks" && result.playerPenalty === 0));
  }
  const result = session.results[0];
  expect(barbuContractPerformance({ ...result, playerPenalty: 0 }).stars).toBe(3);
  expect(barbuContractPerformance({ ...result, playerPenalty: 8 }).stars).toBe(1);
  expect(barbuContractPerformance({ ...result, contract: "Domino", playerPenalty: 20 }).stars).toBe(2);
  expect(barbuContractPerformance({ ...result, contract: "Hearts Trumps", playerPenalty: 25 }).stars).toBe(3);
});

test("Barbu keeps difficulty through resume/replay and records only the final session once", async () => {
  const values = new Map<string,string>(), events: HapticEvent[] = [];
  const storage = () => ({ getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } });
  const haptics = createHapticFeedback(storage, event => { events.push(event); });
  const options = { storage, nextSeed: () => 8 };
  const feature = createBarbuFeature(options, haptics);
  feature.opponentPreference.set("jack");
  await feature.start(); feature.startHand();
  const initial = get(feature).session!;
  feature.opponentPreference.set("dame");
  feature.openTable(); feature.resume();
  expect(get(feature).session).toEqual(initial);
  const id = initial.fullHand!.legalCardIds[0];
  feature.select("missing"); expect(events).toEqual([]);
  feature.select(id); feature.select(id);
  expect(events).toHaveLength(2);
  expect(events[0]).toBe("selection");
  feature.nextTrick(); expect(events).toHaveLength(2);
  feature.replay(); expect(get(feature).session).toEqual(initial);
  expect(events).toHaveLength(2);
  expect(get(feature.records).jack.matches).toBe(0);
  const { before, session } = finishBarbuForProgression(8, "jack");
  const saved = saveBarbuSession({ ...before, matchId: initial.matchId }, "2026-12-04")!;
  expect(normalizeBarbuSave({ ...saved, opponentProfile: "dame" })).toBeNull();
  values.set(barbuSaveKey, JSON.stringify(saved));
  const resumed = createBarbuFeature(options, haptics);
  resumed.resume();
  const hand = before.dominoHand!;
  const after = advanceBarbuForProgression(before);
  const cardId = hand.legalCardIds.find(id => !after.dominoHand!.playerHand.some(card => card.id === id));
  if (cardId) resumed.play(cardId); else resumed.pass();
  expect(barbuMatchPerformance(get(resumed).session!)).toEqual(barbuMatchPerformance(session));
  expect(get(resumed.records).jack.matches).toBe(1);
  expect(get(resumed.records).dame.matches).toBe(0);
  expect(values.has(barbuSaveKey)).toBe(false);
  resumed.replay(); resumed.nextContract();
  expect(get(resumed.records).jack.matches).toBe(1);
  expect(normalizeBarbuSave(saveBarbuSession(transitionBarbuSession(createBarbuSession(8), { type: "start-hand" }), "2026-12-04"))?.opponentProfile).toBeUndefined();
});
