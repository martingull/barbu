import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { advanceCribbageOpponent, createCribbageSession, cribbageComplete, cribbageSuggestion, transitionCribbageSession, countCribbagePeg, emptyCribbageHighlights, type CribbageSession } from "../../src/domain/cribbage";
import { cribbageCompletedMatchRecord, cribbageDealPerformance, cribbageMatchPerformance } from "../../src/domain/cribbageAchievements";
import { createCribbageFeature } from "../../src/features/cribbage/cribbageFeature";
import { saveCribbageSession, restoreCribbageSession, normalizeCribbageSave, cribbageSaveKey } from "../../src/persistence/cribbageSave";
import { opponentProfiles } from "../../src/domain/opponentProfiles";
import { createHapticFeedback, type HapticEvent } from "../../src/features/hapticFeedback";

function step(session: CribbageSession) {
  const cards = cribbageSuggestion(session);
  return advanceCribbageOpponent(transitionCribbageSession(session, session.review ? { type: "continue" }
    : session.game.phase === "crib" ? { type: "discard", cards: [cards[0], cards[1]] } : { type: "play", card: cards[0] }));
}

test("all Cribbage levels settle legally, use distinct policies and retain their difficulty on save", () => {
  const margins = [];
  for (const profile of opponentProfiles) {
    let margin = 0;
    for (let seed = 0; seed < 12; seed++) {
      let session = { ...advanceCribbageOpponent(createCribbageSession(seed, profile)), matchId: `${profile}:${seed}` };
      for (let i = 0; !cribbageComplete(session); i++) {
        expect(i).toBeLessThan(250);
        if (session.review) {
          expect(cribbageCompletedMatchRecord(session)).toBeNull();
          const rated = cribbageDealPerformance(session);
          if (rated) expect(rated.points.every(points => points >= 0)).toBe(true);
        }
        session = { ...step(session), matchId: session.matchId };
      }
      const result = cribbageMatchPerformance(session)!;
      let replay = createCribbageSession(seed, profile);
      const earned = emptyCribbageHighlights();
      for (const action of session.events) {
        if (action.type === "play" && replay.game.toPlay === replay.player) {
          const score = countCribbagePeg(replay.game.run.map(play => play.card), action.card);
          if (score.total === 15) earned.fifteens++;
          if (score.total === 31) earned.thirtyOnes++;
          if (score.points >= 4) earned.bigPegs++;
        }
        replay = transitionCribbageSession(replay, action);
        if (action.type === "play" && replay.review) earned.highHands += replay.review.rows.filter(row =>
          row.seat === replay.player && row.label !== "Dealer crib" && row.count.total >= 12).length;
      }
      expect(result.highlights).toEqual(earned);
      margin += result.margin;
      expect(cribbageCompletedMatchRecord(session)?.profile).toBe(profile);
      expect(result.stars).toBe(result.won ? result.scores[1] <= 90 ? 3 : 2 : 1);
      const saved = saveCribbageSession(session, "2026-12-04");
      expect(restoreCribbageSession(saved)).toEqual(session);
      expect(normalizeCribbageSave({ ...saved, opponentProfile: "unknown" })).toBeNull();
    }
    margins.push(margin);
  }
  expect(margins[0]).toBeGreaterThan(margins[1]);
  expect(margins[1]).toBeGreaterThan(margins[2]);
});

test("Cribbage records a completed match once, locks the saved profile and respects haptic settings", async () => {
  const values = new Map<string,string>(), events: HapticEvent[] = [];
  const storage = () => ({ getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } });
  const haptics = createHapticFeedback(storage, event => { events.push(event); });
  const feature = createCribbageFeature({ storage, nextSeed: () => 42 }, haptics);
  feature.opponentPreference.set("jack");
  await feature.start();
  const initial = get(feature).session!;
  feature.select("invalid");
  expect(events).toEqual([]);
  feature.select(cribbageSuggestion(initial)[0]);
  expect(events).toEqual(["selection"]);
  haptics.set(false);
  feature.opponentPreference.set("dame");
  feature.openTable();
  feature.resume();
  expect(get(feature).session?.opponentProfile).toBe("jack");
  expect(get(feature).session?.matchId).toBe(initial.matchId);
  let session = get(feature).session!;
  while (!cribbageComplete(session)) session = step(session);
  expect(session.highlights.fifteens + session.highlights.thirtyOnes).toBeGreaterThan(0);
  values.set(cribbageSaveKey, JSON.stringify(saveCribbageSession(session, "2026-12-04")));
  const recovered = createCribbageFeature({ storage, nextSeed: () => 43 }, haptics);
  recovered.resume();
  expect(get(recovered.records).jack.matches).toBe(1);
  recovered.openTable(); recovered.resume();
  expect(get(recovered.records).jack.matches).toBe(1);
  expect(get(recovered.records).dame.matches).toBe(0);
  expect(events).toEqual(["selection"]);
});
