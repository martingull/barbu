import { expect, test } from "@playwright/test";
import { spadesStrategyTopics } from "../../src/games/spades";
import { spadesChoiceDecision, spadesChoiceSteps } from "../../src/lessons/spades/choices";
import { spadesLastBookComparison } from "../../src/lessons/spades/strategyChoices";
import { spadesLearningSteps } from "../../src/lessons/spades/learning";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import { legalSpadesCards } from "../../src/domain/spadesRules";
import { trickWinner } from "../../src/domain/trickTakingRules";
import { spadesBidEstimate } from "../../src/domain/spadesBidding";
import { spadesStrategyCourses } from "../../src/lessons/spades/strategyCourses";
import { spadesLearningRecommendation } from "../../src/domain/spadesLearning";

test("all added Spades topics introduce concepts before decisions and have fresh companions", () => {
  expect(spadesStrategyCourses.map(course => course.pathStepId)).toEqual(spadesStrategyTopics.map(topic => topic.id));
  expect(spadesStrategyTopics.every(topic => topic.decisionFirst === false)).toBe(true);
  for (const topic of ["bid-risk", "bid-pressure", "match-plan"] as const) {
    const steps = spadesChoiceSteps(topic);
    expect(steps.map(step => step.teaching?.stage)).toEqual(topic === "bid-pressure" ? ["worked", "supported", "independent"] : ["worked", "supported", "independent", "independent"]);
    for (const step of steps.flatMap(step => [step, step.followUp!])) {
      expect(step.options).toHaveLength(3);
      expect(new Set(step.options.map(option => option.id)).size).toBe(3);
      expect(step.options.filter(option => spadesChoiceDecision(step, option.id).result.clean)).toHaveLength(1);
      if (topic === "bid-risk") {
        expect(step.hand).toHaveLength(13);
        expect(new Set(step.hand.map(card => card.id)).size).toBe(13);
        expect(step.hand.every(Boolean)).toBe(true);
        expect(spadesBidEstimate(step.hand).nilSuggested).toBe(false);
      } else {
        expect(spadesChoiceDecision(step, step.correct).review.context).toBeTruthy();
      }
    }
  }
});

test("table pressure and last-book questions distinguish set, bag penalty and making own bid", () => {
  expect(spadesChoiceSteps("bid-pressure").map(step => step.correct)).toEqual(["At least one set", "Extra books if both make", "Both can make exactly"]);
  for (const step of spadesChoiceSteps("match-plan").flatMap(step => [step, step.followUp!])) {
    const {player, opponents} = step.comparison!;
    expect(player.won + opponents.won).toBe(12);
    const scores = spadesLastBookComparison({ You: 1, Tutor: player.bid - 1, Left: 1, Right: opponents.bid - 1 },
      { You: 0, Tutor: player.won, Left: opponents.won, Right: 0 }, player.bags, opponents.bags);
    expect(step.correct).toBe(scores.win.margin > scores.lose.margin ? "win" : scores.win.margin < scores.lose.margin ? "lose" : "equal");
    expect(step.breakdown.rows).toHaveLength(4);
  }
  expect(spadesChoiceSteps("match-plan").map(step => step.correct)).toEqual(["win", "lose", "win", "win"]);
  const penaltyTradeoff = spadesLastBookComparison({ You: 1, Tutor: 4, Left: 1, Right: 7 }, { You: 0, Tutor: 5, Left: 7, Right: 0 }, 9, 0);
  expect(penaltyTradeoff.win.us.bagPenalty).toBe(100);
  expect(penaltyTradeoff.win.margin).toBeGreaterThan(penaltyTradeoff.lose.margin);
});

test("card-reading and nil tactics grade legal cards using real trick winners, without predicting a lead", () => {
  for (const topic of ["counting", "cover-nil", "attack-nil"] as const) {
    const steps = spadesLearningSteps(topic);
    expect(steps.map(step => step.teaching?.stage)).toEqual(["worked", "supported", "independent"]);
    for (const [index, base] of steps.entries()) for (const step of [base, base.followUp!]) {
      const { hand, tableBeforeChoice, legalCardIds } = step.trick;
      const ids = [...hand, ...tableBeforeChoice.map(play => play.card)].map(card => card.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(legalCardIds).toEqual(legalSpadesCards(hand, tableBeforeChoice[0]?.card.suit, true).map(card => card.id));
      expect(hand.some(card => drillDecision(step, card).result.clean)).toBe(true);
      for (const card of hand) {
        const result = drillDecision(step, card).result;
        if (!legalCardIds.includes(card.id)) expect(result.outcome).toBe("illegal");
        if (topic === "counting") {
          expect(step.choiceMode).toBe("select");
          expect(drillTableCards(step, card)).toEqual([]);
        } else if (result.clean) {
          const winner = trickWinner(drillTableCards(step, card), "S")!.seat;
          if (topic === "cover-nil") expect(winner).toBe(index === 1 ? step.trick.tableBeforeChoice.find(play => play.card.rank === (base === step ? "A" : "K"))!.seat : "You");
          else expect(winner).toBe(index === 2 ? "You" : "Right");
        }
      }
    }
  }
  expect(spadesLearningSteps("counting")[2].trick.cardOutcomes).toMatchObject({ AS: "good", KS: "good", QH: "risky" });
});

test("guided recommendations distinguish personal nil from partnership cover and attacking nil", () => {
  const bids = { You: 3, Tutor: 3, Left: 3, Right: 4 };
  expect(spadesLearningRecommendation([], { ...bids, You: 0 })).toBe("nil");
  expect(spadesLearningRecommendation([], { ...bids, Tutor: 0 })).toBe("cover-nil");
  expect(spadesLearningRecommendation([], { You: 0, Tutor: 0, Left: 6, Right: 7 })).toBe("nil");
  expect(spadesLearningRecommendation([], { ...bids, Right: 0 })).toBe("bid");
  const books = Array.from({length: 6}, () => ({ cards: [], winner: "You" as const, winnerIndex: 2, penalty: 1, outcome: "won_clean_trick" as const }));
  expect(spadesLearningRecommendation(books, { ...bids, Right: 0 })).toBe("attack-nil");
});
