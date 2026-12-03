import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { createSpadesSession, transitionSpadesSession, spadesSessionSettlement, type SpadesSession } from "../../src/domain/spadesSession";
import { chooseSpadesCard, spadesPositionFromHand } from "../../src/domain/spadesPolicy";
import { chooseBrowserOpponentCardForState } from "../../src/domain/trickTakingHand";
import { normalizeOpponentProfile, opponentProfiles } from "../../src/domain/opponentProfiles";
import { spadesHandPerformance, spadesMatchPerformance } from "../../src/domain/spadesAchievements";
import { normalizeSpadesSave, restoreSpadesSession, saveSpadesSession, spadesSaveKey } from "../../src/persistence/spadesSave";
import { createSpadesFeature } from "../../src/features/spades/spadesFeature";
import { spadesChallengeProgress } from "../../src/features/spades/spadesProgression";
import { createHapticFeedback, type HapticEvent } from "../../src/features/hapticFeedback";

function finish(session: SpadesSession) {
  session = transitionSpadesSession(session, { type: "start-play" });
  for (let i = 0; i < 13 && session.fullHand.status !== "complete"; i++) {
    const card = chooseBrowserOpponentCardForState(session.fullHand)!;
    expect(session.fullHand.legalCardIds).toContain(card.id);
    session = transitionSpadesSession(session, { type: "play-card", cardId: card.id });
    session = transitionSpadesSession(session, { type: "next-trick" });
  }
  expect(session.fullHand.completedTricks).toHaveLength(13);
  return session;
}

test("difficulty affects opponents only, with the same deal and locked profile", () => {
  const deals = opponentProfiles.map(profile => createSpadesSession(8, undefined, profile));
  const completed = deals.map(finish);
  expect(new Set(completed.map(session => JSON.stringify(session.fullHand.completedTricks))).size).toBe(3);
  for (const [i, session] of deals.entries()) {
    expect(session.fullHand.hands).toEqual(deals[0].fullHand.hands);
    expect(session.bids.You).toBe(deals[0].bids.You);
    expect(session.bids.Tutor).toBe(deals[0].bids.Tutor);
    expect(restoreSpadesSession(normalizeSpadesSave(saveSpadesSession(session, "now"))!)).toEqual(session);
    const replay = transitionSpadesSession(completed[i], { type: "replay" });
    expect(replay.fullHand).toEqual(transitionSpadesSession(session, { type: "start-play" }).fullHand);
    expect(normalizeOpponentProfile(transitionSpadesSession(completed[i], { type: "next-hand", seed: 17 }).fullHand.opponentProfile)).toBe(opponentProfiles[i]);
    const position = { ...session.fullHand, spadesBids: session.bids, currentPlayerIndex: 0 };
    expect(chooseBrowserOpponentCardForState(position)).toEqual(chooseSpadesCard(spadesPositionFromHand(position), "barbu"));
    const opponent = { ...position, currentPlayerIndex: 1 };
    expect(chooseBrowserOpponentCardForState({ ...opponent, hands: opponent.hands.map((cards, j) => j === 1 ? cards : []) })).toEqual(chooseBrowserOpponentCardForState(opponent));
  }
});

test("successive levels improve settled opponent margins over common deals", () => {
  const margins = opponentProfiles.map(profile => {
    let margin = 0;
    let session = createSpadesSession(1, undefined, profile);
    for (let seed = 2; seed <= 129; seed++) {
      session = finish(session);
      const { result, bags } = spadesSessionSettlement(session);
      margin += result!.opponentSideScore - result!.playerSideScore;
      session = { ...createSpadesSession(seed, seed % 4, profile), bags };
    }
    return margin;
  });
  expect(margins[1], margins.join(", ")).toBeGreaterThan(margins[0]);
  expect(margins[2], margins.join(", ")).toBeGreaterThan(margins[1]);
});

test("exact bids, failed nils and bag penalties use settled points", () => {
  const session = finish(createSpadesSession(8));
  const winners = ["Tutor", "Tutor", "Tutor", "Tutor", "Left", "Left", "Left", "Left", "Left", "Right", "Right", "Right", "Right"] as const;
  const seats = ["Tutor", "Right", "You", "Left"];
  const fixture = { ...session, bids: { You: 0, Tutor: 4, Left: 5, Right: 4 },
    fullHand: { ...session.fullHand, completedTricks: session.fullHand.completedTricks.map((trick, i) => ({ ...trick, winner: winners[i], winnerIndex: seats.indexOf(winners[i]) })) } };
  expect(spadesHandPerformance(fixture)).toMatchObject({ books: 4, bags: 0, exact: true, nil: true, stars: 3, points: 140 });
  const failed = { ...fixture, bags: { playerSide: 9, opponentSide: 0 }, fullHand: { ...fixture.fullHand,
    completedTricks: fixture.fullHand.completedTricks.map((trick, i) => i === 0 ? { ...trick, winner: "You" as const, winnerIndex: 2 } : trick) } };
  expect(spadesHandPerformance(failed)).toMatchObject({ books: 3, bags: 1, exact: false, nil: false, contractMade: false, stars: 1, points: -239 });
  expect(spadesMatchPerformance({ ...fixture, scores: { playerSide: 360, opponentSide: 410 } })).toBeNull();
  expect(spadesMatchPerformance({ ...fixture, scores: { playerSide: 360, opponentSide: 310 } })).toMatchObject({ won: true, stars: 3, margin: 100 });
});

test("terminal recovery records a match once and new choices do not alter saved difficulty", async () => {
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  const options = { storage, nextSeed: () => 8 };
  const session = finish(createSpadesSession(8, undefined, "jack"));
  const { result } = spadesSessionSettlement(session);
  const terminal = { ...session, matchId: "test", scores: { playerSide: 500 - result!.playerSideScore, opponentSide: 350 - result!.opponentSideScore }, version: 1, savedAt: "now", usingBrowserFullHand: true };
  data.set(spadesSaveKey, JSON.stringify(terminal));
  const feature = createSpadesFeature(options);
  feature.resume();
  expect(get(feature.records).jack).toMatchObject({ matches: 1, wins: 1, bestWinningScore: 150 });
  expect(spadesChallengeProgress(get(feature.records)).completed).toBeGreaterThanOrEqual(2);
  data.set(spadesSaveKey, JSON.stringify(terminal));
  const recovered = createSpadesFeature(options);
  recovered.resume();
  expect(get(recovered.records).jack.matches).toBe(1);
  expect(get(recovered.records.latestCompletion)).toBeNull();
  recovered.opponentPreference.set("dame");
  await recovered.start();
  recovered.opponentPreference.set("jack");
  recovered.resume();
  expect(get(recovered).session!.fullHand.opponentProfile).toBe("dame");
  expect(get(recovered.records).dame.matches).toBe(0);
});

test("accepted bids and plays share haptics, but toggles and review do not", async () => {
  const pulses: HapticEvent[] = [];
  const storage = () => undefined;
  const haptics = createHapticFeedback(storage, event => { pulses.push(event); });
  const feature = createSpadesFeature({ storage, nextSeed: () => 8, now: () => 1000 }, haptics);
  await feature.start();
  feature.toggleBids();
  feature.setBid(get(feature).session!.bids.You + 1);
  feature.startPlay();
  feature.select(get(feature).session!.fullHand.legalCardIds[0]);
  feature.play();
  feature.nextTrick();
  expect(pulses).toEqual(["selection", "play", "selection", "play"]);
});
