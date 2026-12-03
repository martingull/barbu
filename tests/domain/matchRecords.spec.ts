import { expect, test } from "@playwright/test";
import { matchMilestone, opponentMatchRecords, type CompletedMatchRecord } from "../../src/domain/matchRecords";
import { normalizeMatchRecords } from "../../src/persistence/matchRecordsSave";
import { createMatchRecordsFeature } from "../../src/features/matchRecordsFeature";
import { get } from "svelte/store";

const match = (id: string, score: number, won = true): CompletedMatchRecord => ({ id, profile: "jack", stars: won ? 3 : 1, score, won, highlights: { cleanHands: 2, moonShots: 1 } });

test("records separate difficulties and keep best winning scores in the game's scoring direction", () => {
  const matches = [match("a", 30), match("b", 12), match("c", 10, false), { ...match("d", 7), profile: "barbu" as const }];
  const totals = opponentMatchRecords(matches, "low");
  expect(totals.jack).toEqual({ matches: 3, wins: 2, bestStars: 3, bestWinningScore: 12, highlights: { cleanHands: 6, moonShots: 3 } });
  expect(totals.barbu).toMatchObject({ matches: 1, wins: 1, bestWinningScore: 7 });
  expect(totals.dame).toMatchObject({ matches: 0, wins: 0, bestStars: 0, bestWinningScore: null });
  expect(opponentMatchRecords(matches, "high").jack.bestWinningScore).toBe(30);
});

test("record storage rejects malformed entries and counts completion identities only once", () => {
  const first = match("a", 30);
  expect(normalizeMatchRecords([first, match("a", 1), { ...first, id: "b", profile: "unknown" }, { ...first, id: "c", stars: 5 },
    { ...first, id: "d", highlights: { cleanHands: -1, moonShots: 1 } }])).toEqual([first, { ...first, id: "d", highlights: { moonShots: 1 } }]);
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  const records = createMatchRecordsFeature(storage, "hearts", "low");
  records.record(first);
  expect(get(records.latestMilestone)).toEqual({ matchId: "a", milestone: { kind: "first-place" } });
  expect(get(records.latestCompletion)?.before.jack.matches).toBe(0);
  records.record(first);
  expect(get(records.latestMilestone)).toBeNull();
  expect(get(records.latestCompletion)).toBeNull();
  const restored = createMatchRecordsFeature(storage, "hearts", "low");
  expect(get(restored.latestMilestone)).toBeNull();
  expect(get(restored).jack).toMatchObject({ matches: 1, wins: 1, bestWinningScore: 30 });
  restored.record(match("b", 9));
  expect(get(restored.latestMilestone)).toEqual({ matchId: "b", milestone: { kind: "best-score", previous: 30, score: 9 } });
  expect(get(restored).jack).toMatchObject({ matches: 2, wins: 2, bestWinningScore: 9 });
  expect(get(createMatchRecordsFeature(storage, "whist", "high")).jack.matches).toBe(0);
});

test("milestones distinguish first victories, improved ratings, and strict personal bests", () => {
  const loss = match("loss", 100, false), win = match("win", 30);
  expect(matchMilestone([], loss, "low")).toBeNull();
  expect(matchMilestone([loss], { ...match("second", 40, false), stars: 2 }, "low")).toEqual({ kind: "best-stars", previous: 1, stars: 2 });
  expect(matchMilestone([loss], win, "low")).toEqual({ kind: "first-place" });
  expect(matchMilestone([win], { ...match("lady-win", 60), profile: "dame" }, "low")).toEqual({ kind: "first-place" });
  expect(matchMilestone([win], match("another", 30), "low")).toBeNull();
  expect(matchMilestone([win], match("worse", 40), "low")).toBeNull();
  expect(matchMilestone([win], match("better", 5), "low")).toEqual({ kind: "best-score", previous: 30, score: 5 });
  expect(matchMilestone([win], match("high", 40), "high")).toEqual({ kind: "best-score", previous: 30, score: 40 });
  expect(matchMilestone([win], match("win", 0), "low")).toBeNull();
});
