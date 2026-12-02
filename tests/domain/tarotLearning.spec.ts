import { expect, test } from "@playwright/test";
import { tarotBasicSettlement, tarotBids, tarotCardHalfPoints, tarotContract, tarotDogDiscardCandidates, tarotLegalCalls, tarotTargets } from "../../src/domain/tarotContracts";
import { tarotDeck } from "../../src/domain/tarotDeck";
import { tarotPlayOptions } from "../../src/domain/tarotRules";
import { tarotDef } from "../../src/games/tarot";
import { tarotLesson } from "../../src/lessons/tarot/learning";
import { hand } from "../../src/lessons/tarot/positions";

test("the beginner path introduces the deck before play and points before scoring", () => {
  const steps = tarotDef.learnSteps;
  expect(steps.map(step => step.action)).toEqual(["deck", "table", "trick", "follow", "trumping", "excuse", "auction", "dog", "points", "bouts", "settlement"]);
  for (const step of steps) {
    expect(step.decisionFirst).toBe(false);
    const lesson = tarotLesson(step.action)!;
    expect(lesson.course.pathStepId).toBe(step.id);
    expect(lesson.course.example.sequence.length).toBeGreaterThan(0);
    expect(lesson.decisions.length).toBeGreaterThan(1);
    for (const decision of lesson.decisions) {
      const options = decision.kind === "play" ? decision.hand.map(card => card.id)
        : decision.kind === "identify" ? decision.cards.map(card => card.id) : decision.options;
      expect(new Set(options).size).toBe(options.length);
      if (decision.kind === "play") {
        const ids = [...options, ...decision.trick.map(play => play.card.id)];
        expect(new Set(ids).size).toBe(ids.length);
        expect(tarotPlayOptions(decision.hand, decision.trick).legalCardIds.length).toBeGreaterThan(0);
      } else {
        expect(options).toContain(decision.correct);
      }
    }
  }
  expect(tarotLesson("constructor")).toBeUndefined();
});

test("calls increase strictly and each contract handles the chien correctly", () => {
  expect(tarotLegalCalls()).toEqual(["Pass", ...tarotBids]);
  expect(tarotLegalCalls("Garde")).toEqual(["Pass", "Garde sans", "Garde contre"]);
  expect(tarotLegalCalls("Garde contre")).toEqual(["Pass"]);
  expect(tarotBids.map(bid => tarotContract(bid).dog)).toEqual(["pick-up", "pick-up", "taker", "defenders"]);
  const protectedAndTrump = hand("KD", "EX", "T1", "T21", "T12");
  expect(tarotDogDiscardCandidates([...hand("7C", "8C", "9C", "QS", "6S", "JH"), ...protectedAndTrump]).map(card => card.id))
    .toEqual(["7C", "8C", "9C", "QS", "6S", "JH"]);
  expect(tarotDogDiscardCandidates([...hand("7C", "QS"), ...protectedAndTrump]).map(card => card.id)).toEqual(["7C", "QS", "T12"]);
});

test("card values total 91 points and basic settlement balances all four seats", () => {
  expect(tarotDeck().reduce((sum, card) => sum + tarotCardHalfPoints(card), 0)).toBe(182);
  expect(hand("KD", "QD", "CD", "JD", "AD", "T1", "T20", "T21", "EX").map(tarotCardHalfPoints)).toEqual([9, 7, 5, 3, 1, 9, 1, 9, 9]);
  expect(tarotTargets).toEqual([56, 51, 41, 36]);
  expect(tarotBasicSettlement("Garde", 45, 2)).toEqual({ target: 41, won: true, margin: 4, taker: 174, defender: -58 });
  expect(tarotBasicSettlement("Garde", 39, 2)).toMatchObject({ won: false, taker: -162, defender: 54 });
  for (const bid of tarotBids) {
    const { won, taker, defender } = tarotBasicSettlement(bid, 51, 1);
    expect(won).toBe(true);
    expect(taker + 3 * defender).toBe(0);
  }
});
