import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { createWhistSession, transitionWhistSession, whistSessionSettlement, type WhistSession } from "../../src/domain/whistSession";
import { chooseWhistCard, whistPositionFromHand } from "../../src/domain/whistPolicy";
import { normalizeOpponentProfile, opponentProfiles, type OpponentProfile } from "../../src/domain/opponentProfiles";
import { normalizeWhistSave, saveWhistSession, restoreWhistSession, whistSaveKey } from "../../src/persistence/whistSave";
import { whistCompletedMatchRecord, whistHandPerformance, whistMatchPerformance } from "../../src/domain/whistAchievements";
import { createWhistFeature } from "../../src/features/whist/whistFeature";
import { whistChallengeProgress } from "../../src/features/whist/whistProgression";
import { createHapticFeedback, type HapticEvent } from "../../src/features/hapticFeedback";
import { chooseBrowserOpponentCardForState } from "../../src/domain/trickTakingHand";

function finish(session: WhistSession) {
  for (let i = 0; i < 13 && session.fullHand.status !== "complete"; i++) {
    const card = chooseWhistCard(whistPositionFromHand(session.fullHand))!;
    expect(session.fullHand.legalCardIds).toContain(card.id);
    session = transitionWhistSession(session, { type: "play-card", cardId: card.id });
    session = transitionWhistSession(session, { type: "next-trick" });
  }
  expect(session.fullHand.completedTricks).toHaveLength(13);
  return session;
}

test("opponent levels preserve the deal, replay, saved profile and partner policy", () => {
  const initial = createWhistSession(8);
  const deals = opponentProfiles.map(profile => createWhistSession(8, "game", profile));
  const completed = deals.map(finish);
  expect(new Set(completed.map(session => JSON.stringify(session.fullHand.completedTricks))).size).toBe(3);
  for (const [i, session] of completed.entries()) {
    expect(new Set(session.fullHand.completedTricks.flatMap(trick => trick.cards.map(play => play.card.id))).size).toBe(52);
    // Compare actual dealt cards by seat, regardless of the opening lead.
    const cardsAt = (state: WhistSession, index: number) => [...state.fullHand.hands[index],
      ...[...state.fullHand.completedTricks.flatMap(trick => trick.cards), ...state.fullHand.currentTrick]
        .filter(play => play.seat === ["Tutor", "Right", "You", "Left"][index]).map(play => play.card)].map(card => card.id).sort();
    for (let index = 0; index < 4; index++) expect(cardsAt(deals[i], index)).toEqual(cardsAt(initial, index));
    const replay = transitionWhistSession(deals[i], { type: "replay" });
    expect(replay.fullHand).toEqual(deals[i].fullHand);
    expect(restoreWhistSession(normalizeWhistSave(saveWhistSession(deals[i], "now"))!)).toEqual(deals[i]);
    expect(normalizeOpponentProfile(session.fullHand.opponentProfile)).toBe(opponentProfiles[i]);
    if (!whistSessionSettlement(session).complete) {
      expect(normalizeOpponentProfile(transitionWhistSession(session, { type: "next-hand", seed: 17 }).fullHand.opponentProfile)).toBe(opponentProfiles[i]);
    }
  }
  for (const profile of opponentProfiles) {
    const position = { ...initial.fullHand, currentPlayerIndex: 0, opponentProfile: profile };
    expect(chooseBrowserOpponentCardForState(position)).toEqual(chooseWhistCard(whistPositionFromHand(position), "barbu"));
    const opponent = { ...position, currentPlayerIndex: 1 };
    const rearranged = { ...opponent, hands: [opponent.hands[2], opponent.hands[1], opponent.hands[0], opponent.hands[3]] };
    expect(chooseBrowserOpponentCardForState(rearranged)).toEqual(chooseBrowserOpponentCardForState(opponent));
  }
});

test("successive opponent levels take more tricks across common seeded deals", () => {
  const tricks = opponentProfiles.map(profile => {
    let total = 0;
    for (let seed = 1; seed <= 128; seed++) total += whistHandPerformance(finish(createWhistSession(seed, "game", profile)))!.tricks;
    return total;
  });
  expect(tricks[0]).toBeGreaterThan(tricks[1]);
  expect(tricks[1]).toBeGreaterThan(tricks[2]);
});

function winningHand(profile: OpponentProfile = "jack") {
  for (let seed = 1; seed < 100; seed++) {
    const session = finish(createWhistSession(seed, "game", profile));
    if (whistHandPerformance(session)!.tricks >= 7) return session;
  }
  throw Error("Expected a winning Whist deal");
}

test("stars, achievements and official settlement distinguish games from rubbers", () => {
  const session = winningHand();
  const odd = whistHandPerformance(session)!.tricks - 6;
  const end = { ...session, matchId: "test", scores: { playerSide: Math.max(0, 5 - odd), opponentSide: 0 } };
  const result = whistMatchPerformance(end)!;
  expect(result.won).toBe(true);
  expect(result.stars).toBe(3);
  expect(whistCompletedMatchRecord(end)?.score).toBe(result.scores.playerSide);
  const rubber = { ...end, mode: "rubber" as const };
  expect(whistMatchPerformance(rubber)).toBeNull();
  const rubberEnd = { ...rubber, games: { playerSide: 1, opponentSide: 1 } };
  expect(whistMatchPerformance(rubberEnd)).toMatchObject({ won: true, stars: 2, margin: 1, shutout: false });
  expect(whistMatchPerformance({ ...rubberEnd, games: { playerSide: 1, opponentSide: 0 } })).toMatchObject({ stars: 3, margin: 2 });
});

test("completion records and challenges are scoped, idempotent and remain separate from preferences", async () => {
  const data = new Map<string, string>();
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } });
  const options = { storage, nextSeed: () => 8 };
  const session = winningHand();
  const saved = { ...session, version: 1, savedAt: "legacy", usingBrowserFullHand: true,
    scores: { playerSide: 4, opponentSide: 0 } };
  data.set(whistSaveKey, JSON.stringify(saved));
  const feature = createWhistFeature(options);
  feature.resume();
  expect(get(feature.records.game).jack).toMatchObject({ matches: 1, wins: 1 });
  expect(whistChallengeProgress("game", get(feature.records.game)).completed).toBeGreaterThanOrEqual(2);
  expect(whistChallengeProgress("rubber", get(feature.records.rubber)).completed).toBe(0);
  data.set(whistSaveKey, JSON.stringify(saved));
  const recovered = createWhistFeature(options);
  recovered.resume();
  expect(get(recovered.records.game).jack.matches).toBe(1);
  expect(get(recovered.records.game.latestCompletion)).toBeNull();
  recovered.opponentPreference.set("dame");
  recovered.setMode("rubber");
  await recovered.start();
  expect(get(recovered).session!.fullHand.opponentProfile).toBe("dame");
  recovered.opponentPreference.set("jack");
  recovered.resume();
  expect(get(recovered).session!.fullHand.opponentProfile).toBe("dame");
  expect(get(recovered.records.rubber).dame.matches).toBe(0);
});

test("accepted selection and play use shared haptics, not review or resume", async () => {
  const pulses: HapticEvent[] = [];
  const storage = () => undefined;
  const haptics = createHapticFeedback(storage, event => { pulses.push(event); });
  const feature = createWhistFeature({ storage, nextSeed: () => 8, now: () => 1000 }, haptics);
  await feature.start();
  const cardId = get(feature).session!.fullHand.legalCardIds[0];
  feature.select(cardId); feature.select(cardId);
  expect(pulses).toEqual(["selection", "play"]);
  feature.nextTrick(); feature.openTable(); feature.resume();
  expect(pulses).toHaveLength(2);
  haptics.set(false);
  feature.select(get(feature).session!.fullHand.legalCardIds[0]);
  feature.play();
  expect(pulses).toHaveLength(2);
});
