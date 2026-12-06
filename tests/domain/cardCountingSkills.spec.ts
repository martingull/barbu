import { expect, test } from "@playwright/test";
import { memorySkills, memorySkillSteps, evaluateMemorySkill } from "../../src/lessons/card-counting/skills";
import { demonstratedVoids, unplayedSuitCards } from "../../src/domain/cardCountingQuestions";
import { validMemoryAnswer } from "../../src/domain/cardCountingSession";
import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../src/domain/learningSession";

test("memory techniques give worked, supported and independent positions with correct visible evidence", () => {
  for (const { action } of memorySkills) {
    const steps = memorySkillSteps(action);
    expect(steps.map(step => step.teaching.stage)).toEqual(["worked", "supported", "independent"]);
    for (const position of [...steps, steps[2].followUp!]) {
      const { question, tricks, ownCards } = position;
      const seen = tricks.flat().map(play => play.card);
      const ids = [...seen, ...ownCards].map(card => card.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(seen.length).toBeGreaterThan(0);
      expect(validMemoryAnswer(question, question.answer)).toBe(true);
      expect(evaluateMemorySkill(action, position, question.answer).result.clean).toBe(true);
      if (question.kind === "count") {
        const suit = ownCards[0]?.suit ?? "H";
        expect(question.answer).toBe(action === "count-remaining" ? unplayedSuitCards(tricks, suit, ownCards).length : seen.filter(card => card.suit === suit).length);
        expect(question.options).toContain(question.answer);
      } else if (question.kind === "specific") {
        expect(question.answer).toBe(seen.some(card => card.id === question.targetCard.id));
      } else if (question.kind === "boss_card") {
        expect(question.highestCard).toEqual(unplayedSuitCards(tricks, question.targetCard.suit).at(-1));
        expect(question.answer).toBe(question.highestCard.id === question.targetCard.id);
      } else if (question.kind === "void_spotter") {
        expect(question.answers).toEqual(demonstratedVoids(tricks).filter(play => play.seat !== "You" && play.suit === question.targetSuit).map(play => play.seat));
        for (const answer of question.answers) expect(evaluateMemorySkill(action, position, answer).result.clean).toBe(true);
      }
    }
  }
});

test("an independent memory miss adds one fresh companion and retains the original decision", () => {
  const steps = memorySkillSteps("apply-memory");
  let session = createLearningSession<typeof steps[number], ReturnType<typeof evaluateMemorySkill>["result"], ReturnType<typeof evaluateMemorySkill>["review"]>(steps);
  for (const [index, step] of steps.entries()) {
    const answer = index === 2 ? !step.question.answer : step.question.answer;
    const { result, review } = evaluateMemorySkill("apply-memory", step, answer);
    session = advanceLearningSession(checkLearningAnswer(session, result, review));
  }
  expect(session.steps).toHaveLength(4);
  expect(session.results.map(result => result.clean)).toEqual([true, true, false]);
  const companion = session.steps[3];
  expect(companion.teaching.stage).toBe("reinforcement");
  const { result, review } = evaluateMemorySkill("apply-memory", companion, !companion.question.answer);
  session = advanceLearningSession(checkLearningAnswer(session, result, review));
  expect(session.phase).toBe("complete");
  expect(session.results).toHaveLength(4);
});
