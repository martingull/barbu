import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { createEuchreSession, euchreComplete, euchrePosition, replayEuchreHand, transitionEuchreSession, type EuchreSession } from "../../src/domain/euchreSession";
import { advanceEuchreOpponents, chooseEuchreAction } from "../../src/domain/euchrePolicy";
import { euchreOutcomeHighlights, scoreEuchreHand } from "../../src/domain/euchreRules";
import { normalizeOpponentProfile, opponentProfiles, type OpponentProfile } from "../../src/domain/opponentProfiles";
import { euchreHandPerformance, euchreMatchPerformance } from "../../src/domain/euchreAchievements";
import { saveEuchreSession, restoreEuchreSession, normalizeEuchreSave, euchreSaveKey } from "../../src/persistence/euchreSave";
import { createEuchreFeature } from "../../src/features/euchre/euchreFeature";
import { euchreChallengeProgress } from "../../src/features/euchre/euchreProgression";
import { createHapticFeedback, type HapticEvent } from "../../src/features/hapticFeedback";

const stamp = "2026-12-03T12:00:00Z";
function finish(session: EuchreSession) {
  for (let i = 0; !["complete", "passed_out"].includes(session.hand.phase); i++) {
    expect(i).toBeLessThan(50);
    const hand = session.hand;
    session = transitionEuchreSession(session, hand.phase === "review" ? { type: "next-trick" }
      : chooseEuchreAction(euchrePosition(hand, hand.turn), hand.turn % 2 === 0 ? "barbu" : normalizeOpponentProfile(session.opponentProfile)));
  }
  return session;
}
test("profiles preserve deals, partner policy, replay and validated saves", () => {
  const sessions = opponentProfiles.map(profile => createEuchreSession(1, 1, profile));
  for (const [i, session] of sessions.entries()) {
    expect(session.hand).toEqual(sessions[0].hand);
    const complete = finish({ ...session, matchId: "test" });
    expect(restoreEuchreSession(normalizeEuchreSave(saveEuchreSession(complete, stamp))!)).toEqual(complete);
    const replay = replayEuchreHand(complete);
    expect(replay).toEqual({ ...session, matchId: "test" });
    const next = transitionEuchreSession(complete, { type: "next-hand", seed: 8 });
    expect(normalizeOpponentProfile(next.opponentProfile)).toBe(opponentProfiles[i]);
    expect(next.highlights).toEqual(complete.highlights);
    const partner = createEuchreSession(1, 3, opponentProfiles[i]);
    const expected = chooseEuchreAction(euchrePosition(partner.hand, 0), "barbu");
    expect(advanceEuchreOpponents(partner).events[0]).toEqual(expected);
  }
});

test("stronger opponent profiles improve settled margins across common seeded hands", () => {
  const margins = opponentProfiles.map(profile => {
    let margin = 0;
    for (let seed = 0; seed < 256; seed++) {
      const settled = finish(createEuchreSession(seed, undefined, profile));
      margin += settled.scores[1] - settled.scores[0];
    }
    return margin;
  });
  expect(margins[1], margins.join(", ")).toBeGreaterThan(margins[0]);
  expect(margins[2], margins.join(", ")).toBeGreaterThan(margins[1]);
});

test("achievements distinguish defending, partnership marches and personal lone hands", () => {
  const contract = { maker: 2 as const, trump: "H" as const, alone: true };
  expect(euchreOutcomeHighlights(contract, scoreEuchreHand(contract, 3))).toEqual({ contracts: 1, euchres: 0, marches: 0, loneHands: 1, loneMarches: 0 });
  expect(euchreOutcomeHighlights(contract, scoreEuchreHand(contract, 5))).toEqual({ contracts: 1, euchres: 0, marches: 1, loneHands: 1, loneMarches: 1 });
  const partner = { ...contract, maker: 0 as const };
  expect(euchreOutcomeHighlights(partner, scoreEuchreHand(partner, 5))).toEqual({ contracts: 1, euchres: 0, marches: 1, loneHands: 0, loneMarches: 0 });
  const theirContract = { ...contract, maker: 1 as const };
  expect(euchreOutcomeHighlights(theirContract, scoreEuchreHand(theirContract, 2))).toEqual({ contracts: 0, euchres: 1, marches: 0, loneHands: 0, loneMarches: 0 });
  expect(euchreOutcomeHighlights(contract, scoreEuchreHand(contract, 2))).toEqual({ contracts: 0, euchres: 0, marches: 0, loneHands: 0, loneMarches: 0 });
  expect(euchreHandPerformance(createEuchreSession(1))).toBeNull();
  for (let seed = 1; seed < 32; seed++) {
    const session = finish(createEuchreSession(seed));
    const result = euchreHandPerformance(session);
    if (result) expect(result.stars).toBe(result.points >= 2 ? 3 : result.points === 1 ? 2 : 1);
  }
});

function finishGame(seed: number, profile: OpponentProfile) {
  let session = createEuchreSession(seed, undefined, profile);
  for (let i = 0; i < 100; i++) {
    session = finish(session);
    if (euchreComplete(session)) return session;
    session = transitionEuchreSession(session, { type: "next-hand", seed: seed + i + 1 });
  }
  throw Error("Expected completed Euchre game");
}
test("terminal records deduplicate and changing a preference does not change the saved game", async () => {
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  let session = finishGame(1, "jack");
  for (let seed = 2; !euchreMatchPerformance(session)?.won && seed < 100; seed++) session = finishGame(seed, "jack");
  const result = euchreMatchPerformance(session)!;
  expect(result.won).toBe(true);
  expect(result.stars).toBe(result.margin >= 5 ? 3 : 2);
  data.set(euchreSaveKey, JSON.stringify(saveEuchreSession({ ...session, matchId: "completed" }, stamp)));
  const options = { storage, nextSeed: () => 1 };
  const feature = createEuchreFeature(options);
  feature.resume();
  expect(get(feature.records).jack).toMatchObject({ matches: 1, wins: 1, bestWinningScore: result.margin, highlights: session.highlights });
  expect(euchreChallengeProgress(get(feature.records)).completed).toBeGreaterThanOrEqual(2);
  const recovered = createEuchreFeature(options);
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

test("calling, selection, play and double taps emit one accepted haptic event each", async () => {
  const pulses: HapticEvent[] = [];
  const storage = () => undefined;
  const feature = createEuchreFeature({ storage, nextSeed: () => 1, now: () => 1000 }, createHapticFeedback(storage, event => { pulses.push(event); }));
  await feature.start();
  feature.act({ type: "call", trump: get(feature).session!.hand.upcard.suit });
  const action = chooseEuchreAction(euchrePosition(get(feature).session!.hand, 2));
  if (action.type !== "play-card") throw Error("Expected play");
  feature.select(action.cardId);
  feature.select(action.cardId);
  expect(pulses).toEqual(["play", "selection", "play"]);
  feature.act({ type: "next-trick" });
  expect(pulses).toHaveLength(3);
});
