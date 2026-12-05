import { expect, test } from "@playwright/test";
import { cribbageCourseLearningSteps, cribbageLearningSteps, cribbagePegPlayOutcome, cribbageQuestionAnswer } from "../../src/lessons/cribbage/exercises";
import { cribbageCourses } from "../../src/lessons/cribbage/courses";
import { courseHasInteractiveExample } from "../../src/lessons/courseTypes";
import { cribbageQuestionCorrect, type CribbageQuestion } from "../../src/domain/cribbageLearning";

test("the same hand scores a fifteen and run, or a pair, depending on the count", () => {
  expect(courseHasInteractiveExample(cribbageCourses.find(course => course.pathStepId === "cribbage-peg-choice")!)).toBe(true);
  const steps = cribbageCourseLearningSteps("peg-choice");
  expect(steps.slice(2)).toEqual(cribbageLearningSteps("peg-choice"));
  const [first, second] = steps.map(step => step.question as Extract<CribbageQuestion, { kind: "peg-choice" }>);
  expect(first.hand).toEqual(second.hand);
  for (const [question, card, count, points] of [[first, "5H", "15", "5"], [second, "7S", "22", "2"]] as const) {
    expect(cribbageQuestionAnswer(question)).toBe(card);
    expect(cribbageQuestionCorrect(question, card)).toBe(true);
    const before = cribbagePegPlayOutcome(question);
    expect(before.summary.at(-1)?.value).toBe("—");
    const outcome = cribbagePegPlayOutcome(question, card);
    expect(outcome.played.map(card => card.id)).toEqual([...question.run, card]);
    expect(outcome.summary[0].value).toBe(count);
    expect(outcome.summary[2].value).toBe(points);
  }
  expect(cribbagePegPlayOutcome(first, "5H").explanation).toContain("2 for fifteen and 3 for a run of 3");
  const risky = cribbagePegPlayOutcome(first, "KC");
  expect(risky.summary[2].value).toBe("0");
  expect(risky.explanation).toContain("5♥ earns 5 instead");
  const late = cribbageLearningSteps("peg-choice")[2].followUp!.question as typeof first;
  const illegal = cribbagePegPlayOutcome(late, "6C");
  expect(illegal.played.map(card => card.id)).toEqual(late.run);
  expect(illegal.summary.map(item => item.value)).toEqual(["26", "—", "0"]);
  expect(illegal.explanation).toContain("exceeds 31");
  const thirtyOne = cribbagePegPlayOutcome(late, "5S");
  expect(thirtyOne.summary.map(item => item.value)).toEqual(["31", "5", "2"]);
  expect(thirtyOne.explanation).toContain("next count starts at zero");
});
