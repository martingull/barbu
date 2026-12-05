import { expect, test } from "@playwright/test";
import { beloteCourseLearningSteps, beloteLearningSteps, beloteTrumpingPosition } from "../../src/lessons/belote/exercises";
import { beloteCourses } from "../../src/lessons/belote/courses";
import { courseHasInteractiveExample } from "../../src/lessons/courseTypes";
import { evaluateBeloteAnswer, type BeloteQuestion } from "../../src/domain/beloteLearning";

test("the same trumping situation changes legality when North wins instead of West", () => {
  const course = beloteCourses.find(course => course.id === "belote-trumping")!;
  expect(courseHasInteractiveExample(course)).toBe(true);
  const steps = beloteCourseLearningSteps("trumping");
  expect(steps.slice(2)).toEqual(beloteLearningSteps("trumping"));
  const [west, north] = steps.map(step => step.question as Extract<BeloteQuestion, { kind: "play" }>);
  expect(west.hand).toEqual(north.hand);
  expect(west.trick.map(p => p.card.id).sort()).toEqual(north.trick.map(p => p.card.id).sort());
  for (const id of ["8H", "10C"]) {
    expect(evaluateBeloteAnswer(west, id)).toMatchObject({ illegal: true, good: false });
    expect(evaluateBeloteAnswer(north, id)).toMatchObject({ illegal: false, good: true });
    expect(beloteTrumpingPosition(west, id)).toMatchObject({ playedCardId: undefined, winningCardId: undefined });
  }
  const before = beloteTrumpingPosition(west);
  expect(before.winningCardId).toBeUndefined();
  expect(before.summary.at(-1)?.value).toBe("—");
  const overtrump = beloteTrumpingPosition(west, "JH");
  expect(overtrump.tableCards).toHaveLength(4);
  expect(overtrump.winningCardId).toBe("JH");
  expect(overtrump.summary.slice(-2).map(item => item.value)).toEqual(["South", "38"]);
  const feed = beloteTrumpingPosition(north, "10C");
  expect(feed.tableCards).toHaveLength(4);
  expect(feed.winningCardId).toBe("9H");
  expect(feed.summary.slice(-2).map(item => item.value)).toEqual(["North", "28"]);
  const partial = beloteTrumpingPosition(steps[2].question as typeof west, "7H");
  expect(partial.tableCards).toHaveLength(2);
  expect(partial.winningCardId).toBeUndefined();
  expect(partial.summary.at(-1)?.value).toBe("—");
});
