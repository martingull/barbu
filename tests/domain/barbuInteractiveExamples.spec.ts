import { expect, test } from "@playwright/test";
import { barbuCourses } from "../../src/lessons/barbu/courses";
import { barbuLearningSteps, barbuTrumpExamples } from "../../src/lessons/barbu/learning";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";

test("a small trump wins against clubs but loses to a higher trump", () => {
  const [trump, overtrump] = barbuTrumpExamples();
  expect(trump.trick.hand).toEqual(overtrump.trick.hand);
  expect(trump.trick.legalCardIds).toEqual(overtrump.trick.legalCardIds);
  const summary = (step: typeof trump, id: string) => step.contextSummaryAfterByCard![id].map(item => item.value);
  expect(summary(trump, "AH")).toEqual(["Hearts", "South", "+5"]);
  expect(summary(trump, "3H")).toEqual(summary(trump, "AH"));
  expect(summary(trump, "2D")).toEqual(["Hearts", "North", "+5"]);
  expect(summary(overtrump, "AH")).toEqual(["Hearts", "South", "+5"]);
  expect(summary(overtrump, "3H")).toEqual(["Hearts", "North", "+5"]);
  expect(summary(overtrump, "2D")).toEqual(summary(overtrump, "3H"));
  expect(trump.winningCardByChoice).toEqual({ AH: "AH", "3H": "3H", "2D": "AC" });
  expect(overtrump.winningCardByChoice).toEqual({ AH: "AH", "3H": "7H", "2D": "7H" });
  for (const [step, good] of [[trump, ["3H", "AH"]], [overtrump, ["AH"]]] as const) {
    expect(step.contract).toBe("Hearts Trumps");
    expect(step.trick.hand.filter(card => drillDecision(step, card).result.clean).map(card => card.id)).toEqual(good);
    expect(step.contextSummary!.slice(-2).map(item => item.value)).toEqual(["?", "?"]);
  }
});

test("Barbu keeps three practice positions and never reveals illegal outcomes", () => {
  const practice = barbuLearningSteps("barbu-hearts-trumps");
  expect(barbuCourses.find(course => course.id === "hearts-trumps")!.example.interactiveSteps).toEqual(barbuTrumpExamples());
  expect(practice).toHaveLength(3);
  let illegalCount = 0;
  for (const step of [...practice, ...practice.map(step => step.followUp!)]) {
    expect(step.contract).toBe("Hearts Trumps");
    expect(step.contextSummary!.slice(-2).map(item => item.value)).toEqual(["?", "?"]);
    for (const card of step.trick.hand) {
      if (step.trick.legalCardIds.includes(card.id)) {
        expect(step.contextSummaryAfterByCard![card.id].at(-1)!.value).toBe("+5");
      } else {
        illegalCount++;
        expect(drillTableCards(step, card)).toEqual(step.trick.tableBeforeChoice);
        expect(step.winningCardByChoice![card.id]).toBeUndefined();
        expect(step.contextSummaryAfterByCard![card.id]).toBeUndefined();
      }
    }
  }
  expect(illegalCount).toBeGreaterThan(0);
});
