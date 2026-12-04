import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { createBeloteSession, beloteComplete, belotePosition, replayBeloteHand, transitionBeloteSession, type BeloteSession } from "../../src/domain/beloteSession";
import { advanceBeloteOpponents, chooseBeloteAction } from "../../src/domain/belotePolicy";
import { beloteOutcomeHighlights, scoreBeloteHand, type BeloteSide } from "../../src/domain/beloteRules";
import { normalizeOpponentProfile, opponentProfiles, type OpponentProfile } from "../../src/domain/opponentProfiles";
import { beloteHandPerformance, beloteMatchPerformance } from "../../src/domain/beloteAchievements";
import { saveBeloteSession, restoreBeloteSession, normalizeBeloteSave, beloteSaveKey } from "../../src/persistence/beloteSave";
import { createBeloteFeature } from "../../src/features/belote/beloteFeature";
import { beloteChallengeProgress } from "../../src/features/belote/beloteProgression";
import { createHapticFeedback, type HapticEvent } from "../../src/features/hapticFeedback";

const stamp = "2026-12-03T12:00:00Z";
function finish(session: BeloteSession) {
  for (let i = 0; !["complete", "passed_out"].includes(session.hand.phase); i++) {
    expect(i).toBeLessThan(60);
    const hand = session.hand;
    session = transitionBeloteSession(session, hand.phase === "review" ? { type: "next-trick" }
      : chooseBeloteAction(belotePosition(hand, hand.turn), hand.turn % 2 === 0 ? "barbu" : normalizeOpponentProfile(session.opponentProfile)));
  }
  return session;
}

test("Belote levels preserve deals, public information, partner policy and replay", () => {
  const sessions = opponentProfiles.map(profile => createBeloteSession(1, 3, profile));
  for (const [i, session] of sessions.entries()) {
    expect(session.hand).toEqual(sessions[0].hand);
    const completed = finish({ ...session, matchId: "test" });
    expect(restoreBeloteSession(normalizeBeloteSave(saveBeloteSession(completed, stamp))!)).toEqual(completed);
    expect(replayBeloteHand(completed)).toEqual({ ...session, matchId: "test" });
    const next = transitionBeloteSession(completed, { type: "next-hand", seed: 8 });
    expect(normalizeOpponentProfile(next.opponentProfile)).toBe(opponentProfiles[i]);
    expect(next.highlights).toEqual(completed.highlights);
    const north = createBeloteSession(1, 1, opponentProfiles[i]);
    expect(advanceBeloteOpponents(north).events[0]).toEqual(chooseBeloteAction(belotePosition(north.hand, 0), "barbu"));
    const east = createBeloteSession(1, 2, opponentProfiles[i]);
    const hidden = { ...east.hand, hands: east.hand.hands.map((cards, j) => j === 1 ? cards : []) };
    expect(chooseBeloteAction(belotePosition(hidden, 1), opponentProfiles[i])).toEqual(chooseBeloteAction(belotePosition(east.hand, 1), opponentProfiles[i]));
  }
});

test("stronger Belote opponents improve settled margins across common seeded deals", () => {
  const margins = opponentProfiles.map(profile => {
    let margin = 0;
    let carry = 0;
    for (let seed = 1; seed <= 128; seed++) {
      const settled = finish({ ...createBeloteSession(seed, undefined, profile), carry });
      carry = settled.carry;
      margin += settled.scores[1] - settled.scores[0];
    }
    return margin;
  });
  expect(margins[1], margins.join(", ")).toBeGreaterThan(margins[0]);
  expect(margins[2], margins.join(", ")).toBeGreaterThan(margins[1]);
});

function scoredDeal(taker: BeloteSide, points: [number, number], tricks: [number, number], last: BeloteSide, owner: BeloteSide | null, carry = 0) {
  const initial = createBeloteSession(1);
  const result = scoreBeloteHand(taker, points, tricks, last, owner, carry);
  const winners = Array.from({ length: 8 }, (_, i) => i < tricks[0] ? 2 as const : 1 as const);
  if (last === 0) winners.reverse();
  return { ...initial, scores: result.awarded, carry: result.carry, hand: { ...initial.hand,
    phase: "complete" as const, contract: { taker, trump: "H" as const }, result,
    completedTricks: winners.map((winner, i) => ({ cards: [], winner, points: winners.indexOf(winner) === i ? points[winner % 2] : 0 })),
    beloteOwner: owner === 0 ? 2 as const : owner === 1 ? 1 as const : null,
    announcements: owner === null ? [] : [{ seat: owner === 0 ? 2 as const : 1 as const, label: "Belote" as const },
      { seat: owner === 0 ? 2 as const : 1 as const, label: "Rebelote" as const }] } };
}

test("ratings distinguish captured points from bonuses, litige, sets and personal Belote pairs", () => {
  expect(beloteHandPerformance(scoredDeal(0, [90, 62], [5, 3], 0, null, 200))).toMatchObject({ stars: 2, points: 300, cardPoints: 90, won: true });
  expect(beloteHandPerformance(scoredDeal(1, [90, 62], [5, 3], 0, null))).toMatchObject({ stars: 2, points: 162, cardPoints: 90, earned: { sets: 1 } });
  expect(beloteHandPerformance(scoredDeal(0, [120, 32], [6, 2], 0, null))).toMatchObject({ stars: 3, cardPoints: 120, earned: { contracts: 1 } });
  expect(beloteHandPerformance(scoredDeal(1, [152, 0], [8, 0], 0, null))).toMatchObject({ stars: 3, points: 252, earned: { sets: 1, capots: 1 } });
  expect(beloteHandPerformance(scoredDeal(0, [40, 112], [2, 6], 1, 0))).toMatchObject({ stars: 1, points: 20, earned: { belotes: 1, contracts: 0 } });
  const tied = scoredDeal(0, [81, 71], [4, 4], 1, null);
  expect(beloteHandPerformance(tied)).toMatchObject({ stars: 1, tied: true, won: false, earned: { contracts: 0, sets: 0 } });
  expect(beloteMatchPerformance({ ...tied, scores: [1000, 1000] })).toBeNull();
  expect(beloteOutcomeHighlights(0, scoreBeloteHand(0, [40, 112], [2, 6], 1, 0), false).belotes).toBe(0);
  expect(beloteHandPerformance(createBeloteSession(1))).toBeNull();
});

function finishGame(seed: number, profile: OpponentProfile) {
  let session = createBeloteSession(seed, undefined, profile);
  for (let i = 0; i < 100; i++) {
    session = finish(session);
    if (beloteComplete(session)) return session;
    session = transitionBeloteSession(session, { type: "next-hand", seed: seed + i + 1 });
  }
  throw Error("Expected a completed Belote game");
}

test("terminal records are replay-derived and deduplicated, with fixed saved difficulty", async () => {
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  let session = finishGame(1, "jack");
  for (let seed = 2; !beloteMatchPerformance(session)?.won && seed < 100; seed++) session = finishGame(seed, "jack");
  const result = beloteMatchPerformance(session)!;
  expect(result.won).toBe(true);
  expect(result.stars).toBe(result.margin >= 250 ? 3 : 2);
  data.set(beloteSaveKey, JSON.stringify(saveBeloteSession({ ...session, matchId: "completed" }, stamp)));
  const options = { storage, nextSeed: () => 1 };
  const feature = createBeloteFeature(options);
  feature.resume();
  expect(get(feature.records).jack).toMatchObject({ matches: 1, wins: 1, bestWinningScore: result.margin, highlights: session.highlights });
  expect(beloteChallengeProgress(get(feature.records)).completed).toBeGreaterThanOrEqual(2);
  const recovered = createBeloteFeature(options);
  recovered.resume();
  expect(get(recovered.records).jack.matches).toBe(1);
  expect(get(recovered.records.latestCompletion)).toBeNull();
  recovered.opponentPreference.set("dame");
  await recovered.start();
  recovered.opponentPreference.set("jack");
  recovered.resume();
  expect(get(recovered).session!.opponentProfile).toBe("dame");
  expect(get(recovered.records).dame.matches).toBe(0);
});

test("accepted taking, selection and double taps use the common review-safe haptics", async () => {
  const pulses: HapticEvent[] = [];
  const storage = () => undefined;
  const feature = createBeloteFeature({ storage, nextSeed: () => 3, now: () => 1000 }, createHapticFeedback(storage, event => { pulses.push(event); }));
  await feature.start();
  const hand = get(feature).session!.hand;
  expect(hand.phase).toBe("calling");
  feature.act({ type: "take", trump: hand.upcard.suit });
  const action = chooseBeloteAction(belotePosition(get(feature).session!.hand, 2));
  if (action.type !== "play-card") throw Error("Expected card");
  feature.select(action.cardId);
  feature.select(action.cardId);
  expect(pulses).toEqual(["play", "selection", "play"]);
  feature.act({ type: "next-trick" });
  expect(pulses).toHaveLength(3);
});
