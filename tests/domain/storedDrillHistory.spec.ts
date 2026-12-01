import { expect, test } from "@playwright/test";
import { normalizePlayBarbuHistory } from "../../src/lessons/storedDrillHistory";

test("reloading exercise history preserves game-specific reasons and still reads legacy attempts", () => {
  const stored = [{ id: "1", completedAt: "2026-12-01", results: [
    { outcome: "risky", reason: "meld_risk" }, { outcome: "illegal", reason: "illegal_lead" },
    { outcome: "safe" }, { outcome: "penalty", reason: "unknown" }
  ].map(result => ({ ...result, contract: "example", cardLabel: "A", clean: false })) }];
  expect(normalizePlayBarbuHistory(stored)[0].results.map(({ reason, outcome, clean }) => [reason, outcome, clean])).toEqual([
    ["meld_risk", "risky", false], ["illegal_lead", "illegal", false],
    ["followed_suit", "good", true], ["captured_penalty", "penalty", false]
  ]);
});
