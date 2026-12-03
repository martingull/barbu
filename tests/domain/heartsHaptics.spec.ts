import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { createHeartsFeature } from "../../src/features/hearts/heartsFeature";
import { createHapticFeedback, hapticPreferenceKey, type HapticEvent } from "../../src/features/hapticFeedback";
import { heartsHapticEvent } from "../../src/features/hearts/heartsHaptics";
import { createHeartsSession } from "../../src/domain/heartsSession";
import { startBrowserHeartsHand, playBrowserHeartsCard } from "../../src/domain/trickTakingHand";
import { heartsSessionSettlement } from "../../src/domain/heartsSession";

function setup() {
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  const pulses: HapticEvent[] = [];
  const feedback = createHapticFeedback(storage, event => { pulses.push(event); });
  return { data, storage, pulses, feedback };
}

test("haptics can be disabled persistently and native errors do not interrupt play", () => {
  const { data, storage, pulses, feedback } = setup();
  expect(get(feedback)).toBe(true);
  feedback.emit("selection");
  feedback.set(false);
  feedback.emit("play");
  expect(pulses).toEqual(["selection"]);
  expect(data.get(hapticPreferenceKey)).toBe(JSON.stringify("off"));
  const restored = createHapticFeedback(storage, event => { pulses.push(event); });
  expect(get(restored)).toBe(false);
  restored.emit("success");
  restored.set(true);
  expect(pulses).toEqual(["selection", "selection"]);
  expect(data.has(hapticPreferenceKey)).toBe(false);
  expect(() => createHapticFeedback(storage, () => { throw Error("Unavailable"); }).emit("play")).not.toThrow();
  expect(() => createHapticFeedback(storage, () => Promise.reject(Error("Unavailable"))).emit("success")).not.toThrow();
});

test("accepted Hearts choices emit one pulse, including double-tap play, without review or resume pulses", async () => {
  const { storage, pulses, feedback } = setup();
  const feature = createHeartsFeature({ storage, nextSeed: () => 8, now: () => 1000 }, feedback);
  await feature.start();
  feature.pass();
  const ids = get(feature).session!.fullHand.playerHand.slice(0, 4).map(card => card.id);
  ids.slice(0, 3).forEach(feature.selectPass);
  feature.selectPass(ids[3]);
  expect(pulses).toEqual(["selection", "selection", "selection"]);
  feature.pass();
  expect(pulses.at(-1)).toBe("play");
  const cardId = get(feature).session!.fullHand.legalCardIds[0];
  feature.select(cardId);
  feature.select(cardId);
  expect(pulses.slice(-2)).toEqual(["selection", "play"]);
  const count = pulses.length;
  feature.play();
  feature.nextTrick();
  feature.openTable();
  feature.resume();
  expect(pulses).toHaveLength(count);
  feedback.set(false);
  feature.play(get(feature).session!.fullHand.legalCardIds[0]);
  expect(pulses).toHaveLength(count);
});

test("a successful match gets one success pulse; losing and invalid moves do not", () => {
  let hand = startBrowserHeartsHand(8);
  for (let i = 0; i < 12; i++) hand = playBrowserHeartsCard(hand, hand.legalCardIds[0]);
  const complete = playBrowserHeartsCard(hand, hand.legalCardIds[0]);
  const base = { ...createHeartsSession(8), phase: "playing" as const, fullHand: hand };
  const points = heartsSessionSettlement({ ...base, fullHand: complete }).result!.seatPenalties;
  const winning = { ...base, scores: { You: 0, Tutor: 100 - points.Tutor, Left: 40, Right: 40 } };
  const snap = (session: typeof base) => ({ session, selectedCardId: "" });
  expect(heartsHapticEvent(snap(winning), snap({ ...winning, fullHand: complete }))).toBe("success");
  const losing = { ...base, scores: { You: 100 - points.You, Tutor: 0, Left: 40, Right: 40 } };
  expect(heartsHapticEvent(snap(losing), snap({ ...losing, fullHand: complete }))).toBe("play");
  expect(heartsHapticEvent(snap(base), snap(base))).toBeUndefined();
});
