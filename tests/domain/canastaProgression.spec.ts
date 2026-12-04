import { test, expect } from "@playwright/test";
import { get } from "svelte/store";
import { createCanastaSession, transitionCanastaSession, replayCanastaHand, canastaComplete, type CanastaSession } from "../../src/domain/canastaSession";
import { canastaObservation, chooseCanastaAction, advanceCanastaOpponents } from "../../src/domain/canastaPolicy";
import { canastaHandPerformance, canastaMatchPerformance, canastaCompletedMatchRecord } from "../../src/domain/canastaAchievements";
import { canastaDeck, canastaSideScoring, type CanastaSide } from "../../src/domain/canastaRules";
import { opponentProfiles, type OpponentProfile } from "../../src/domain/opponentProfiles";
import { normalizeCanastaSave, saveCanastaSession, restoreCanastaSession } from "../../src/persistence/canastaSave";
import { createCanastaFeature } from "../../src/features/canasta/canastaFeature";
import { createHapticFeedback } from "../../src/features/hapticFeedback";
import { withCanastaHaptics } from "../../src/features/canasta/canastaHaptics";

function finish(session: CanastaSession) {
  for (let step = 0; session.hand.phase !== "complete" && step < 600; step++) {
    session = transitionCanastaSession(session, chooseCanastaAction(canastaObservation(session), session.hand.turn % 2 ? session.opponentProfile : "barbu"));
  }
  expect(session.hand.phase).toBe("complete");
  return session;
}
test("difficulty preserves deals, legal moves, hidden information and the partner policy", () => {
  const base = createCanastaSession(3);
  for (const profile of opponentProfiles) {
    const session = createCanastaSession(3, profile);
    expect(session.hand).toEqual(base.hand);
    const changed = structuredClone(session);
    changed.hand.stock.reverse(); changed.hand.hands[1].reverse();
    expect(chooseCanastaAction(canastaObservation(changed), profile)).toEqual(chooseCanastaAction(canastaObservation(session), profile));
    const end = finish(session);
    const h = end.hand;
    expect([...h.hands.flat(), ...h.stock, ...h.discards, ...h.talons.flat(), ...h.sides.flatMap(s => [...s.threes, ...s.melds.flatMap(m => m.cards)])].map(c => c.id).sort()).toEqual(canastaDeck(0).map(c => c.id).sort());
  }
  // North goes first for seed 1; the entire partner turn uses the former policy.
  const start = createCanastaSession(1, "jack");
  const advanced = advanceCanastaOpponents(start);
  let partner = start;
  while (partner.hand.turn === 2 && partner.hand.phase !== "complete") partner = transitionCanastaSession(partner, chooseCanastaAction(canastaObservation(partner)));
  expect(advanced.events.slice(0, partner.events.length)).toEqual(partner.events);
});

test("seeded opponents produce increasing aggregate difficulty", () => {
  test.setTimeout(120000);
  const margins = opponentProfiles.map(profile => Array.from({ length: 32 }, (_, seed) => finish(createCanastaSession(seed, profile)))
    .reduce((sum, session) => sum + session.scores[1] - session.scores[0], 0));
  expect(margins[0], JSON.stringify(margins)).toBeLessThan(margins[1]);
  expect(margins[1], JSON.stringify(margins)).toBeLessThan(margins[2]);
});

test("ratings use settled bonuses and penalties, not a premature go-out", () => {
  const deck = canastaDeck(0), side: CanastaSide = { opened: true, threes: [], melds: ["4", "5"].map(rank => ({ rank, cards: deck.filter(c => c.rank === rank).slice(0, 7) })) };
  const ours = canastaSideScoring(side, [[], []], true), theirs = canastaSideScoring({ opened: false, threes: [], melds: [] }, [[], []], false);
  const session = createCanastaSession(3);
  expect(canastaHandPerformance(session)).toBeNull();
  session.hand.phase = "complete";
  session.hand.result = { reason: "Finished", scores: [ours.score, theirs.score], scoreItems: [ours.items, theirs.items] };
  expect(canastaHandPerformance(session)).toMatchObject({ stars: 3, earned: { canastas: 2, naturalCanastas: 2, goOuts: 1 } });
  const penalty = canastaSideScoring({ ...side, melds: [...side.melds, { rank: "7", cards: deck.filter(c => c.rank === "7").slice(0, 3) }] }, [[], []], true);
  session.hand.result.scores[0] = penalty.score; session.hand.result.scoreItems[0] = penalty.items;
  expect(canastaHandPerformance(session)).toMatchObject({ stars: 1, earned: { cleanHands: 0 } });
  session.scores = [8500, 8500]; expect(canastaMatchPerformance(session)).toMatchObject({ stars: 1, won: false });
  session.scores = [9000, 6500]; expect(canastaMatchPerformance(session)).toMatchObject({ stars: 3, won: true });
});

test("action-log saves preserve profile and identity and reconstruct earned highlights", async () => {
  const values = new Map<string, string>(), storage = () => ({ getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } });
  const feature = createCanastaFeature({ storage, nextSeed: () => 3 });
  feature.opponentPreference.set("jack"); await feature.start();
  const start = get(feature).session!;
  feature.opponentPreference.set("dame"); feature.openTable(); feature.resume();
  expect(get(feature).session).toEqual(start);
  let session = finish(start);
  expect(session.highlights).toBeDefined();
  expect(replayCanastaHand(session)).toEqual(start);
  while (!canastaComplete(session) && session.handNumber < 30) session = finish(transitionCanastaSession(session, { type: "next", seed: session.handNumber + 3 }));
  expect(canastaComplete(session)).toBe(true);
  const saved = saveCanastaSession(session, "2026-12-04");
  const restored = restoreCanastaSession(normalizeCanastaSave({ ...saved, highlights: { canastas: 999 } })!);
  expect(restored).toEqual(session);
  feature.records.record(canastaCompletedMatchRecord(restored)!);
  feature.records.record(canastaCompletedMatchRecord(restored)!);
  expect(get(feature.records).jack.matches).toBe(1);
  expect(get(feature.records).dame.matches).toBe(0);
  expect(normalizeCanastaSave({ ...saved, opponentProfile: "bad" })).toBeNull();
});

test("haptics acknowledge accepted actions only and respect the shared setting", () => {
  const events: string[] = [], haptics = createHapticFeedback(() => undefined, event => { events.push(event); });
  let session = createCanastaSession(3);
  const run = (action: () => void) => withCanastaHaptics(haptics, () => session, action);
  run(() => {}); expect(events).toEqual([]);
  run(() => { session = transitionCanastaSession(session, chooseCanastaAction(canastaObservation(session))); });
  expect(events).toEqual(["play"]);
  haptics.set(false);
  run(() => { session = transitionCanastaSession(session, chooseCanastaAction(canastaObservation(session))); });
  expect(events).toEqual(["play"]);
});
