import { expect, test } from "@playwright/test";
import { ginCourses } from "../../src/lessons/gin-rummy/courses";
import { ginCourseLearningSteps, ginLearningSteps, ginDiscardOutcome, ginExerciseAnswer, ginExerciseChoices } from "../../src/lessons/gin-rummy/exercises";
import { courseHasInteractiveExample } from "../../src/lessons/courseTypes";

test("Gin course compares the same hand with one changed card", () => {
  const course = ginCourses.find(course => course.id === "gin-overlap")!;
  expect(courseHasInteractiveExample(course)).toBe(true);
  const steps = ginCourseLearningSteps("overlap");
  expect(steps.slice(2)).toEqual(ginLearningSteps("overlap"));
  const [first, second] = steps;
  expect(first.hand.filter(card => !second.hand.some(other => other.id === card.id)).map(card => card.id)).toEqual(["QH"]);
  expect(second.hand.filter(card => !first.hand.some(other => other.id === card.id)).map(card => card.id)).toEqual(["JC"]);
  for (const [step, discard, points] of [[first, "JD", 0], [second, "10H", 9]] as const) {
    expect(ginExerciseChoices("overlap", step).filter(choice => ginExerciseAnswer("overlap", step, choice.id).good).map(choice => choice.id)).toEqual([discard]);
    const outcome = ginDiscardOutcome(step, discard);
    expect(outcome.remaining).toHaveLength(10);
    expect(outcome.layout.points).toBe(points);
    expect(outcome.layout.melds).toHaveLength(3);
  }
  expect(ginExerciseAnswer("overlap", second, "JD").good).toBe(false);
  expect(ginDiscardOutcome(second, "JD").layout.points).toBe(10);
});
