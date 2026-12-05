import { expect, test } from "@playwright/test";
import { canastaCourseLearningSteps, canastaLearningSteps, canastaPilePosition, answerCanastaExercise } from "../../src/lessons/canasta/exercises";
import { canastaCourses } from "../../src/lessons/canasta/courses";
import { courseHasInteractiveExample } from "../../src/lessons/courseTypes";

test("a 150-point opening qualifies for the pile only below the higher threshold", () => {
  expect(courseHasInteractiveExample(canastaCourses.find(course => course.id === "canasta-pile")!)).toBe(true);
  const steps = canastaCourseLearningSteps("pile");
  expect(steps.slice(2)).toEqual(canastaLearningSteps("pile"));
  const [low, high] = steps, before = structuredClone(low.session);
  expect(low.session.hand).toEqual(high.session.hand);
  expect(low.action).toEqual(high.action);
  expect(canastaPilePosition(low).summary.map(item => item.value)).toEqual(["0", "Not open", "150/125", "2"]);
  expect(canastaPilePosition(high).summary.map(item => item.value)).toEqual(["3200", "Not open", "150/155", "2"]);
  expect(canastaPilePosition(low).groups.flatMap(group => group.cards).some(card => card.id === "1-5C")).toBe(false);
  const taken = canastaPilePosition(low, "yes");
  expect(taken.answer).toMatchObject({ good: true, illegal: false });
  expect(taken.summary.map(item => item.value)).toEqual(["0", "Open", "150/125", "0"]);
  expect(taken.groups[1].cards.map(card => card.id)).toContain("1-QH");
  expect(taken.groups[1].cards).toHaveLength(4);
  expect(taken.groups[2].cards).toHaveLength(4);
  expect(taken.hand.map(card => card.id)).toEqual(["0-4C", "1-5C"]);
  expect(low.session).toEqual(before);
  const blocked = canastaPilePosition(high, "yes");
  expect(blocked.answer).toMatchObject({ good: false, illegal: true });
  expect(blocked.answer.text).toContain("155 points from your hand");
  expect(blocked.hand).toEqual(high.session.hand.hands[0]);
  expect(blocked.groups[0].cards).toEqual(high.session.hand.discards.slice(-1));
  for (const [step, good] of [[low, false], [high, true]] as const) {
    const stock = canastaPilePosition(step, "no");
    expect(stock.answer).toMatchObject({ good, illegal: false });
    expect(stock.hand).toEqual(step.session.hand.hands[0]);
    expect(stock.summary.at(-1)?.value).toBe("2");
    expect(stock.answer.text).toContain("stock card is unknown");
  }
  expect(steps.slice(2).map(step => answerCanastaExercise("pile", step, "yes").good)).toEqual([true, false, false]);
});
