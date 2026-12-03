import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { createBridgeSession, transitionBridgeSession, type BridgeSession } from "../../src/domain/bridgeSession";
import { bridgeBoardPerformance } from "../../src/domain/bridgeAchievements";
import { bridgePositionFromHand, chooseBridgeCard } from "../../src/domain/bridgePolicy";
import { chooseBrowserOpponentCardForState } from "../../src/domain/trickTakingHand";
import { trickTakingSeats as seats } from "../../src/domain/trickTakingScore";
import { normalizeOpponentProfile, opponentProfiles, type OpponentProfile } from "../../src/domain/opponentProfiles";
import { saveBridgeSession, normalizeBridgeSave, restoreBridgeSession, bridgeSaveKey } from "../../src/persistence/bridgeSave";
import { createBridgeFeature } from "../../src/features/bridge/bridgeFeature";
import { bridgeChallengeProgress } from "../../src/features/bridge/bridgeProgression";
import { bridgeActiveHand } from "../../src/features/bridge/bridgePresentation";
import { createHapticFeedback, type HapticEvent } from "../../src/features/hapticFeedback";

function deal(seed: number, profile: OpponentProfile, call = "2S", declarer = seed % 4) {
  const session = createBridgeSession(seed, declarer + 1, "standard-american", profile);
  return transitionBridgeSession({ ...session, auctionCalls: [call, "Pass", "Pass", "Pass"].map((call, i) =>
    ({ seat: seats[(declarer + i) % 4], call })) }, { type: "start-play" });
}
function finish(session: BridgeSession) {
  for (let i = 0; i < 60 && session.fullHand.status !== "complete"; i++) {
    if (session.fullHandReviewTrickCount) session = transitionBridgeSession(session, { type: "next-trick" });
    const card = chooseBrowserOpponentCardForState(session.fullHand)!;
    expect(bridgeActiveHand(session.fullHand).legalCardIds).toContain(card.id);
    session = transitionBridgeSession(session, { type: "play-card", cardId: card.id });
  }
  expect(session.fullHand.completedTricks).toHaveLength(13);
  return session;
}
test("Bridge difficulty does not change the bidding agreement, deals or NS partner policy", () => {
  for (const profile of opponentProfiles) {
    const initial = createBridgeSession(9, 1, "acol-foundation", profile);
    const baseline = createBridgeSession(9, 1, "acol-foundation");
    expect(initial.auctionCalls).toEqual(baseline.auctionCalls);
    expect(initial.fullHand.hands).toEqual(baseline.fullHand.hands);
    expect(initial.selectedCall).toBe(baseline.selectedCall);
    const playing = deal(8, profile);
    expect(restoreBridgeSession(normalizeBridgeSave(saveBridgeSession(playing, "now"))!)).toEqual(playing);
    const complete = finish(playing);
    expect(transitionBridgeSession(complete, { type: "replay" }).fullHand).toEqual(playing.fullHand);
    const next = transitionBridgeSession(complete, { type: "next-hand", seed: 7 });
    expect(normalizeOpponentProfile(next.fullHand.opponentProfile)).toBe(profile);
    expect(next.biddingSystem).toBe("standard-american");
    for (let player = 0; player < 4; player++) {
      const hand = { ...playing.fullHand, currentPlayerIndex: player };
      const original = bridgePositionFromHand(hand);
      const allowed = player % 2 === 0 ? [0, 2] : [player, 2];
      // At a North-declared board, South is visible dummy after the opening lead.
      const hidden = { ...hand, hands: hand.hands.map((cards, i) => allowed.includes(i) ? cards : []) };
      expect(chooseBrowserOpponentCardForState(hidden)).toEqual(chooseBrowserOpponentCardForState(hand));
      expect(chooseBrowserOpponentCardForState(hand)).toEqual(chooseBridgeCard(original, player % 2 === 0 ? "barbu" : profile));
    }
  }
});

test("stronger levels take more EW tricks on the same contracts and deals", () => {
  const totals = opponentProfiles.map(profile => {
    let tricks = 0;
    for (let seed = 1; seed <= 128; seed++) {
      const session = finish(deal(seed, profile, seed % 2 ? "3NT" : "2S"));
      tricks += session.fullHand.completedTricks.filter(trick => trick.winnerIndex % 2 === 1).length;
    }
    return tricks;
  });
  expect(totals[1], totals.join(", ")).toBeGreaterThan(totals[0]);
  expect(totals[2], totals.join(", ")).toBeGreaterThan(totals[1]);
});

function resultWithTricks(declarer: number, call: string, tricks: number) {
  const complete = finish(deal(8, "jack", call, declarer));
  return { ...complete, fullHand: { ...complete.fullHand, completedTricks: complete.fullHand.completedTricks.map((trick, i) => {
    const winnerIndex = i < tricks ? declarer : (declarer + 1) % 4;
    return { ...trick, winnerIndex, winner: seats[winnerIndex] };
  }) } };
}
test("ratings follow declaring or defending objectives and official duplicate score", () => {
  expect(bridgeBoardPerformance(resultWithTricks(0, "2S", 8))).toMatchObject({ stars: 2, nsScore: 110, contractMade: true, game: false });
  expect(bridgeBoardPerformance(resultWithTricks(0, "2S", 9))).toMatchObject({ stars: 3, overtrick: true, game: false });
  expect(bridgeBoardPerformance(resultWithTricks(0, "3NT", 9))).toMatchObject({ stars: 3, nsScore: 400, game: true });
  expect(bridgeBoardPerformance(resultWithTricks(0, "7NT", 13))).toMatchObject({ stars: 3, slam: true });
  expect(bridgeBoardPerformance(resultWithTricks(1, "2S", 7))).toMatchObject({ stars: 2, defeated: true, nsScore: 50 });
  expect(bridgeBoardPerformance(resultWithTricks(1, "2S", 6))).toMatchObject({ stars: 3, defeated: true, nsScore: 100 });
  expect(bridgeBoardPerformance(resultWithTricks(1, "2S", 8))).toMatchObject({ stars: 1, success: false, nsScore: -110 });
  expect(bridgeBoardPerformance(createBridgeSession(8))).toBeNull();
});

test("records scope by system, survive replay and resume, and new boards have fresh identities", async () => {
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  const session = resultWithTricks(0, "3NT", 9);
  data.set(bridgeSaveKey, JSON.stringify(saveBridgeSession({ ...session, matchId: "first" }, "now")));
  const feature = createBridgeFeature({ storage, nextSeed: () => 8 });
  feature.resume();
  const records = feature.records["standard-american"];
  expect(get(records).jack).toMatchObject({ matches: 1, wins: 1, bestStars: 3 });
  expect(bridgeChallengeProgress(get(records)).completed).toBe(3);
  feature.replay();
  expect(get(feature).session!.matchId).toBe("first");
  for (let i = 0; i < 60 && get(feature).session!.fullHand.status !== "complete"; i++) {
    if (get(feature).session!.fullHandReviewTrickCount) feature.nextTrick();
    feature.play(bridgeActiveHand(get(feature).session!.fullHand).legalCardIds[0]);
  }
  expect(get(records).jack.matches).toBe(1);
  expect(get(records.latestCompletion)).toBeNull();
  feature.openTable();
  feature.selectSystem("acol-foundation");
  feature.opponentPreference.set("dame");
  feature.resume();
  expect(get(feature).session!.fullHand.opponentProfile).toBe("jack");
  expect(get(feature).session!.biddingSystem).toBe("standard-american");
  await feature.start(true);
  expect(get(feature).session!.matchId).not.toBe("first");
  expect(get(feature).session!.fullHand.opponentProfile).toBe("jack");
  expect(get(feature.records["acol-foundation"]).jack.matches).toBe(0);
});

test("dummy and declarer choices emit haptics only for accepted interactions", () => {
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  const pulses: HapticEvent[] = [];
  const haptics = createHapticFeedback(storage, event => { pulses.push(event); });
  const session = deal(8, "jack");
  data.set(bridgeSaveKey, JSON.stringify(saveBridgeSession(session, "now")));
  const feature = createBridgeFeature({ storage, nextSeed: () => 8 }, haptics);
  feature.resume();
  for (let i = 0; i < 4; i++) {
    if (get(feature).session!.fullHandReviewTrickCount) feature.nextTrick();
    feature.select(bridgeActiveHand(get(feature).session!.fullHand).legalCardIds[0]);
    feature.play();
  }
  expect(pulses).toEqual(["selection", "play", "selection", "play", "selection", "play", "selection", "play"]);
});
