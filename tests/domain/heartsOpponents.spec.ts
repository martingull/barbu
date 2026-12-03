import { expect, test } from "@playwright/test";
import { createHeartsSession, transitionHeartsSession, heartsSessionSettlement, type HeartsSession } from "../../src/domain/heartsSession";
import { chooseHeartsCard, chooseHeartsPass, heartsPositionFromHand } from "../../src/domain/heartsPolicy";
import { opponentProfiles, type OpponentProfile } from "../../src/domain/opponentProfiles";
import { normalizeHeartsSave, restoreHeartsSession, saveHeartsSession } from "../../src/persistence/heartsSave";

function playHand(seed: number, profile: OpponentProfile) {
  let session = createHeartsSession(seed, profile);
  for (const card of chooseHeartsPass(session.fullHand.playerHand)) {
    session = transitionHeartsSession(session, { type: "select-pass", cardId: card.id });
  }
  session = transitionHeartsSession(session, { type: "pass" });
  const opening = session.fullHand;
  for (let i = 0; i < 13; i++) {
    const hand = session.fullHand;
    const legal = hand.playerHand.filter(card => hand.legalCardIds.includes(card.id));
    const card = chooseHeartsCard(heartsPositionFromHand(hand, legal));
    expect(card).toBeDefined();
    session = transitionHeartsSession(session, { type: "play-card", cardId: card!.id });
    session = transitionHeartsSession(session, { type: "next-trick" });
  }
  return { session, opening };
}

test("difficulty changes opponent choices without changing the deal or rules", () => {
  const initial = createHeartsSession(8).fullHand.hands;
  for (const profile of opponentProfiles) {
    expect(createHeartsSession(8, profile).fullHand.hands).toEqual(initial);
  }
  const results = opponentProfiles.map(profile => playHand(8, profile));
  expect(new Set(results.map(({ session }) => JSON.stringify(session.fullHand.completedTricks))).size).toBe(3);
  for (const { session, opening } of results) {
    const hand = session.fullHand;
    expect(hand.status).toBe("complete");
    expect(hand.completedTricks).toHaveLength(13);
    expect(new Set(hand.completedTricks.flatMap(trick => trick.cards.map(play => play.card.id))).size).toBe(52);
    expect(hand.totalPenalty).toBe(26);
    expect(transitionHeartsSession(session, { type: "replay" }).fullHand).toEqual(opening);
    expect(transitionHeartsSession(session, { type: "next-hand", seed: 9 }).fullHand.heartsOpponentProfile).toBe(hand.heartsOpponentProfile);
  }
});

test("save and restore retain the selected profile and old saves keep the original policy", () => {
  for (const profile of opponentProfiles) {
    const session = createHeartsSession(8, profile);
    const saved = saveHeartsSession(session, "2026-12-03")!;
    expect(restoreHeartsSession(normalizeHeartsSave(saved)!)).toEqual(session);
  }
  const legacy: HeartsSession = createHeartsSession(8);
  delete legacy.fullHand.heartsOpponentProfile;
  const restored = restoreHeartsSession(normalizeHeartsSave(saveHeartsSession(legacy, "2026-12-03"))!);
  expect(restored).toEqual(legacy);
  const selections = chooseHeartsPass(legacy.fullHand.playerHand);
  let session = restored;
  for (const card of selections) session = transitionHeartsSession(session, { type: "select-pass", cardId: card.id });
  const played = transitionHeartsSession(session, { type: "pass" }).fullHand;
  expect(played.completedTricks).toEqual(playHand(8, "barbu").opening.completedTricks);
  expect(played.hands).toEqual(playHand(8, "barbu").opening.hands);
});

test("compare the three policies on a common set of deals", () => {
  const totals = opponentProfiles.map(profile => {
    let points = 0, clean = 0;
    for (let seed = 1; seed <= 64; seed++) {
      const { session } = playHand(seed, profile);
      const score = heartsSessionSettlement(session).scores.You;
      points += score;
      clean += Number(score === 0);
      expect(session.fullHand.status).toBe("complete");
    }
    return { profile, points, clean };
  });
  expect(totals[0].points).toBeLessThan(totals[1].points);
  expect(totals[1].points).toBeLessThan(totals[2].points);
});
