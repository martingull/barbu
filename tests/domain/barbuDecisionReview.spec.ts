import { expect, test } from "@playwright/test";
import { barbuDecisionMoment, barbuCompletedDecisions, barbuPreferredDecision } from "../../src/domain/barbuDecisionReview";
import { barbuTrickContracts, barbuTrickPoints } from "../../src/domain/barbuRules";
import { barbuStrategyTopics } from "../../src/games/barbu";
import { barbuStrategySteps } from "../../src/lessons/barbu/learning";
import { lessonCards } from "../../src/lessons/barbu/guidedFeedback";
import { barbuReviewAdapter } from "../../src/lessons/barbu/review";
import { barbuHandSuggestion } from "../../src/features/barbu/barbuGuidance";
import { createBarbuLearningHand, transitionBarbuLearningHand } from "../../src/domain/barbuLearning";
import { legalCards } from "../../src/domain/trickTakingRules";
import { drillDecision } from "../../src/lessons/drillDecision";
import type { Seat } from "../../src/domain/types";

const prefix = (...ids: string[]) => lessonCards(...ids).map((card,index) => ({ seat: (["Left","Tutor","Right"] as Seat[])[index], card }));

test("contract-specific alternatives compare only certain, legal last-seat outcomes", () => {
  const hand = lessonCards("2H","AH"), table = prefix("8H","KH","3H");
  expect(barbuDecisionMoment("No Hearts", hand, table, "AH", 12)).toMatchObject({ kind: "score", actual: { value: -12 }, alternative: { value: 0 } });
  expect(barbuDecisionMoment("King of Hearts", hand, table, "AH", 12)).toMatchObject({ kind: "score", actual: { value: -20 } });
  expect(barbuDecisionMoment("No Queens", hand, table, "AH", 12)).toBeUndefined();
  expect(barbuDecisionMoment("No Tricks", hand, table, "AH", 12)).toMatchObject({ kind: "score", actual: { value: -2 } });
  expect(barbuDecisionMoment("No Last Two", hand, table, "AH", 11)).toBeUndefined();
  expect(barbuDecisionMoment("No Last Two", hand, table, "AH", 12)).toMatchObject({ kind: "score", actual: { value: -10 } });
  expect(barbuDecisionMoment("Hearts Trumps", hand, table, "2H", 12)).toMatchObject({ kind: "score", alternative: { value: 5 } });
  expect(barbuDecisionMoment("No Hearts", hand, table.slice(0, 2), "AH", 12)).toBeUndefined();
  expect(barbuDecisionMoment("No Hearts", lessonCards("AH"), table, "AH", 13)).toBeUndefined();
  expect(barbuDecisionMoment("No Hearts", lessonCards("AH","KC"), table, "KC", 12)).toBeUndefined();
  expect(barbuDecisionMoment("No Queens", lessonCards("QS","2S"), prefix("5S","AS","9S"), "2S", 12)).toMatchObject({ kind: "discard", alternative: { points: 6 } });
  expect(barbuDecisionMoment("Hearts Trumps", hand, prefix("5C","AC","9C"), "AH", 12)).toMatchObject({ kind: "economy", alternative: { card: { id: "2H" }, value: 5 } });
});

test("all four tactics have three distinct legal decisions and independent companions", () => {
  for (const topic of barbuStrategyTopics) {
    const steps = barbuStrategySteps(topic.action);
    expect(steps).toHaveLength(3);
    for (const [position, step] of steps.entries()) {
      const companion = barbuReviewAdapter.load({ skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 1, reviewAttempt: 0 }, 1);
      expect(companion).toMatchObject({ teaching: { stage: "independent" }, followUp: undefined });
      expect("trick" in companion && companion.trick.hand).not.toEqual(step.trick.hand);
      for (const example of [step, step.followUp!]) {
        const { trick } = example;
        const number = trick.trickNumber!;
        expect(trick.hand).toHaveLength(14 - number);
        expect(new Set([...trick.hand, ...trick.tableBeforeChoice.map(play => play.card)].map(card => card.id)).size).toBe(trick.hand.length + 3);
        expect(trick.legalCardIds).toEqual(legalCards(trick.hand, trick.tableBeforeChoice[0].card.suit).map(card => card.id));
        expect(trick.hand.filter(card => drillDecision(example, card).result.clean)).toHaveLength(1);
        expect(trick.hand.some(card => trick.legalCardIds.includes(card.id) && !drillDecision(example, card).result.clean)).toBe(true);
      }
    }
  }
});

test("completed comparisons recover only actual decision-time cards from every contract", () => {
  for (const contract of barbuTrickContracts) {
    let found = 0;
    for (let seed = 1; seed <= 12; seed++) {
      let state = createBarbuLearningHand(contract, seed);
      const expected = [];
      while (state.kind === "trick" && state.reviewed.fullHand.status !== "complete") {
        const { fullHand: hand, fullHandReviewTrickCount } = state.reviewed;
        if (fullHandReviewTrickCount) state = transitionBarbuLearningHand(state, { type: "next-trick" });
        else {
          const card = hand.legalCardIds.find(id => barbuDecisionMoment(contract, hand.playerHand, hand.currentTrick, id, hand.trickNumber)) ?? hand.legalCardIds[0];
          const moment = barbuDecisionMoment(contract, hand.playerHand, hand.currentTrick, card, hand.trickNumber);
          if (moment) expected.push(moment);
          state = transitionBarbuLearningHand(state, { type: "play-card", cardId: card });
        }
      }
      if (state.kind !== "trick") throw Error("Expected trick contract");
      const hand = state.reviewed.fullHand, before = structuredClone(hand);
      const moments = barbuCompletedDecisions(hand);
      expect(moments.map(moment => [moment.number, moment.actual.card.id, moment.alternative.card.id])).toEqual(expected.map(moment => [moment.number, moment.actual.card.id, moment.alternative.card.id]));
      for (const moment of moments) {
        expect(moment.actual.points).toBe(barbuTrickPoints(contract, hand.completedTricks[moment.number - 1].cards, moment.number));
        expect(moment.actual.winner).toBe(hand.completedTricks[moment.number - 1].winner);
      }
      expect(hand).toEqual(before);
      if (barbuPreferredDecision(moments)) {
        found++;
        expect(barbuHandSuggestion(contract, moments)?.action).toBeTruthy();
      }
    }
    expect(found).toBeGreaterThan(0);
  }
});
