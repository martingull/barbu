import { expect, test } from "@playwright/test";
import { standardDeck } from "../../src/domain/deck";
import { heartsCompletedDecisions, heartsDecisionMoment, heartsOwnPenalty } from "../../src/domain/heartsDecisionReview";
import { heartsPoints, legalHeartsCards } from "../../src/domain/heartsRules";
import { createHeartsSession, transitionHeartsSession } from "../../src/domain/heartsSession";
import { normalizeHeartsSave, restoreHeartsSession, saveHeartsSession } from "../../src/persistence/heartsSave";
import { heartsDecisionCopy, heartsHandRecommendation } from "../../src/features/hearts/heartsGuidance";
import { heartsDef } from "../../src/games/hearts";
import type { HeartsLearningPosition } from "../../src/domain/heartsLearning";
import type { CompletedHandTrick, Seat } from "../../src/domain/types";

const card = (id: string) => standardDeck().find(card => card.id === id)!;
const prior = (winner: Seat, penalty = 1): CompletedHandTrick => ({ winner, winnerIndex: ["Tutor", "Right", "You", "Left"].indexOf(winner), cards: [], penalty, outcome: "captured_penalty" });
function position(hand: string, table: string): HeartsLearningPosition {
  const playerHand = hand.split(" ").map(card), before = table.split(" ").map(card);
  return { playerHand, currentTrick: before.map((card, i) => ({ card, seat: (["Left", "Tutor", "Right"] as const)[i] })),
    completedTricks: [prior("Tutor"), prior("Right")], trickNumber: 3,
    legalCardIds: legalHeartsCards(playerHand, before[0].suit, false, true).map(card => card.id) };
}

test("Hearts compares only legal last-seat alternatives when ordinary avoidance applies", () => {
  const last = position("2C KC 5H", "7C QS 9C");
  expect(heartsDecisionMoment(last, "KC")).toMatchObject({ kind: "queen", actual: { points: 13, winner: { seat: "You" } }, alternative: { card: { id: "2C" }, winner: { seat: "Right" } } });
  expect(heartsDecisionMoment(last, "2C")).toMatchObject({ kind: "queen", alternative: { card: { id: "KC" } } });
  expect(heartsDecisionMoment(last, "5H")).toBeUndefined();
  expect(heartsDecisionMoment({ ...last, legalCardIds: ["KC"] }, "KC")).toBeUndefined();
  expect(heartsDecisionMoment({ ...last, currentTrick: last.currentTrick.slice(0, 2) }, "KC")).toBeUndefined();
  expect(heartsDecisionMoment({ ...last, completedTricks: [prior("You")] }, "KC")).toBeUndefined();
  const discard = position("QS 2H 3D", "7C 9C JC");
  expect(heartsDecisionMoment(discard, "3D")).toMatchObject({ kind: "discard", alternative: { card: { id: "QS" } } });
  expect(heartsDecisionMoment(discard, "QS")).toMatchObject({ kind: "discard" });
  const exit = heartsDecisionMoment(position("2C KC", "7C 9C JC"), "KC")!;
  expect(exit.kind).toBe("exit");
  expect(heartsDecisionCopy(exit).summary).toContain("not a mistake");
});

test("Hearts recognises moon defense without confusing it with avoiding penalties", () => {
  const last = { ...position("2C KC", "7C QH 9C"), completedTricks: [prior("Right", 13), prior("Right", 4)] };
  const stopped = heartsDecisionMoment(last, "KC")!;
  expect(stopped).toMatchObject({ kind: "moon", moonThreat: "Right", actual: { winner: { seat: "You" } }, alternative: { winner: { seat: "Right" } } });
  expect(heartsDecisionCopy(stopped).summary).toContain("Your choice made a moon impossible");
  expect(heartsDecisionCopy(heartsDecisionMoment(last, "2C")!).summary).toContain("alternative would have made a moon impossible");
  const self = { ...last, completedTricks: [prior("You", 13)] };
  expect(heartsDecisionMoment(self, "KC")).toBeUndefined();
  expect(heartsHandRecommendation([], [stopped])).toBeUndefined();
  expect(heartsDecisionMoment({ ...last, completedTricks: [] }, "KC")).toBeUndefined();
});

test("Hearts completed review reconstructs the player's actual post-pass cards without changing saves", () => {
  const kinds = new Set<string>();
  for (let seed = 0; seed < 96; seed++) {
    let session = createHeartsSession(seed);
    for (const chosen of session.fullHand.playerHand.slice(0, 3)) session = transitionHeartsSession(session, { type: "select-pass", cardId: chosen.id });
    session = transitionHeartsSession(session, { type: "pass" });
    const live = [];
    expect(heartsCompletedDecisions(session)).toEqual([]);
    for (let i = 0; i < 13; i++) {
      const hand = session.fullHand, choice = hand.legalCardIds[seed % hand.legalCardIds.length];
      const moment = heartsDecisionMoment(hand, choice, session.scores);
      session = transitionHeartsSession(session, { type: "play-card", cardId: choice });
      if (moment) live.push({ ...moment, cards: session.fullHand.completedTricks.at(-1)!.cards });
      session = transitionHeartsSession(session, { type: "next-trick" });
    }
    const snapshot = JSON.stringify(session), moments = heartsCompletedDecisions(session);
    expect(moments).toEqual(live);
    for (const moment of moments) {
      kinds.add(moment.kind);
      expect(moment.actual.points).toBe(moment.cards.reduce((sum, play) => sum + heartsPoints(play.card), 0));
      if (moment.kind === "avoid" || moment.kind === "queen") expect(heartsOwnPenalty(moment.actual)).not.toBe(heartsOwnPenalty(moment.alternative));
      expect(heartsDef.learnSteps.some(step => step.action === heartsDecisionCopy(moment).action)).toBe(true);
    }
    const recommendation = heartsHandRecommendation(session.fullHand.completedTricks, moments);
    if (recommendation) expect(heartsDef.learnSteps.some(step => step.action === recommendation.action)).toBe(true);
    expect(heartsCompletedDecisions(restoreHeartsSession(normalizeHeartsSave(saveHeartsSession(session, "now"))!))).toEqual(moments);
    expect(JSON.stringify(session)).toBe(snapshot);
  }
  expect([...kinds]).toEqual(expect.arrayContaining(["avoid", "queen", "moon", "discard"]));
});

test("Hearts compares completed penalty totals before recommending match pressure", () => {
  const last = { ...position("2D AD", "6D QH KD"), completedTricks: [prior("Tutor", 4), prior("Left", 5), prior("Right", 16)] };
  const scores = { You: 99, Tutor: 22, Left: 30, Right: 40 };
  const moment = heartsDecisionMoment(last, "AD", scores)!;
  expect(moment.kind).toBe("match-pressure");
  expect(moment.matchComparison).toEqual({ actual: { You: 100, Tutor: 26, Left: 35, Right: 56 }, alternative: { You: 99, Tutor: 26, Left: 35, Right: 57 } });
  expect(heartsDecisionCopy(moment).action).toBe("match-pressure");
  expect(heartsDecisionMoment({ ...last, completedTricks: [prior("Tutor", 4), prior("Left", 5)] }, "AD", scores)?.kind).not.toBe("match-pressure");
});
