import { expect, test } from "@playwright/test";
import { euchreCourseLearningSteps, euchreLearningSteps, euchreFollowPosition } from "../../src/lessons/euchre/exercises";
import { euchreCourses } from "../../src/lessons/euchre/courses";
import { courseHasInteractiveExample } from "../../src/lessons/courseTypes";
import { evaluateEuchreAnswer } from "../../src/domain/euchreLearning";

test("the diamond jack follows hearts, not diamonds, in contrasting completed tricks", () => {
  expect(courseHasInteractiveExample(euchreCourses.find(course => course.id === "euchre-follow")!)).toBe(true);
  const steps = euchreCourseLearningSteps("follow");
  expect(steps.slice(2)).toEqual(euchreLearningSteps("follow"));
  const [hearts, diamonds] = steps;
  expect(hearts.hand).toEqual(diamonds.hand);
  for (const [question, legal, illegal, winner, winningCard] of [
    [hearts, "JD", "10D", "South", "JD"],
    [diamonds, "10D", "JD", "East", "AD"]
  ] as const) {
    expect(question.trump).toBe("H");
    expect(evaluateEuchreAnswer(question, legal)).toMatchObject({ good: true, illegal: false });
    expect(evaluateEuchreAnswer(question, illegal)).toMatchObject({ good: false, illegal: true });
    expect(euchreFollowPosition(question).winningCardId).toBeUndefined();
    const refused = euchreFollowPosition(question, illegal);
    expect(refused.tableCards).toHaveLength(3);
    expect(refused.winningCardId).toBeUndefined();
    expect(refused.explanation).toContain("J♦ counts as hearts");
    const played = euchreFollowPosition(question, legal);
    expect(played.tableCards).toHaveLength(4);
    expect(played.winningCardId).toBe(winningCard);
    expect(played.summary.at(-1)?.value).toBe(winner);
  }
  const partial = euchreFollowPosition(steps[2], "JD");
  expect(partial.tableCards).toHaveLength(2);
  expect(partial.winningCardId).toBeUndefined();
  expect(partial.summary.at(-1)?.value).toBe("—");
  expect(euchreFollowPosition(steps[4]).summary[1].value).toBe("♠");
});
