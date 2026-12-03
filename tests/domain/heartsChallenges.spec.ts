import { expect, test } from "@playwright/test";
import { opponentMatchRecords, type CompletedMatchRecord } from "../../src/domain/matchRecords";
import { heartsChallengeProgress, heartsNewChallenges, heartsMatchChallenges } from "../../src/features/hearts/heartsChallenges";

const record = (id: string, profile: CompletedMatchRecord["profile"], won: boolean, highlights: Record<string, number> = {}): CompletedMatchRecord =>
  ({ id, profile, won, score: won ? 20 : 100, stars: won ? 3 : 1, highlights });
const totals = (matches: CompletedMatchRecord[]) => opponentMatchRecords(matches, "low");

test("Hearts lists every objective and marks existing accomplishments without a mission save", () => {
  const matches: CompletedMatchRecord[] = [];
  const progress = () => heartsChallengeProgress(totals(matches));
  const done = () => progress().items.filter(item => item.complete).map(item => item.id);
  expect(progress()).toMatchObject({ completed: 0, total: 6 });
  expect(done()).toEqual([]);
  matches.push(record("jack-loss", "jack", false));
  expect(done()).toEqual(["jack-match"]);
  matches.push(record("jack-win", "jack", true));
  expect(done()).toEqual(["jack-match", "jack-win"]);
  matches.push(record("lady-win", "dame", true, { cleanHands: 1 }));
  expect(progress().completed).toBe(4);
  matches.push(record("moon", "jack", false, { moonShots: 1 }));
  expect(progress().completed).toBe(5);
  matches.push(record("barbu-win", "barbu", true));
  expect(progress()).toMatchObject({ completed: 6, total: 6 });
  expect(progress().items.every(item => item.complete)).toBe(true);
  expect(new Set(heartsMatchChallenges.map(challenge => challenge.id)).size).toBe(6);
});

test("goals earned out of order count, but clean hands and victories are opponent-specific", () => {
  const matches = [record("barbu-win", "barbu", true, { cleanHands: 2, moonShots: 1 })];
  expect(heartsChallengeProgress(totals(matches)).completed).toBe(2);
  expect(heartsChallengeProgress(totals(matches)).items.filter(item => item.complete).map(item => item.id)).toEqual(["moonshot", "barbu-win"]);
  const next = [...matches, record("jack-win", "jack", true, { cleanHands: 2 })];
  expect(heartsNewChallenges(totals(matches), totals(next)).map(challenge => challenge.id)).toEqual(["jack-match", "jack-win"]);
  expect(heartsChallengeProgress(totals(next)).completed).toBe(4);
  expect(heartsChallengeProgress(totals(next)).items.find(item => item.id === "lady-clean")?.complete).toBe(false);
  expect(heartsNewChallenges(totals(next), totals(next))).toEqual([]);
});
