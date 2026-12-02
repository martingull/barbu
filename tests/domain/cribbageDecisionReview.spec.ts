import { expect, test } from "@playwright/test";
import { advanceCribbageOpponent, createCribbageSession, cribbageComplete, cribbageSuggestion, cribbageLegalCards,
  transitionCribbageSession, countCribbageHand, type CribbageSession, type CribbageAction } from "../../src/domain/cribbage";
import { cribbageCompletedReview, cribbageReviewDeal, cribbageDiscardLearning, cribbageDiscardAlternative, cribbagePegAlternative,
  cribbageLearningPosition, cribbageQuestionCorrect, cribbageQuestionAnswer, cribbageQuestionChoices,
  createCribbageGuidedSession, transitionCribbageGuidedSession } from "../../src/domain/cribbageLearning";
import { cribbageLearningSteps } from "../../src/lessons/cribbage/exercises";
import { restoreCribbageSession, saveCribbageSession } from "../../src/persistence/cribbageSave";
import { standardDeck } from "../../src/domain/deck";

function action(session: CribbageSession): CribbageAction {
  if (session.review) return { type: "continue" };
  const position = cribbageLearningPosition(session), suggestion = cribbageSuggestion(session);
  if (position.phase === "crib") {
    const pair = position.hand.slice(0, 2) as [string,string];
    return { type: "discard", cards: pair };
  }
  return { type: "play", card: cribbageLegalCards(session).find(id => cribbagePegAlternative(position,id)) ?? suggestion[0] };
}

test("peg alternatives compare immediate combinations without predicting a go or using concealed cards", () => {
  const position = { phase: "pegging" as const, hand: ["5H","2D","KC"], run: ["10C"], count: 10, ownCrib: false, playerTurn: true };
  expect(cribbagePegAlternative(position, "2D")).toMatchObject({ card: "5H", points: 2, after: 15 });
  expect(cribbagePegAlternative(position, "5H")).toBeUndefined();
  expect(cribbagePegAlternative({ ...position, hand: ["2D"] }, "2D")).toBeUndefined();
  expect(cribbagePegAlternative({ ...position, run: ["10C","KD","QH"], count: 30 }, "2D")).toBeUndefined();
});

test("kept-hand alternatives compare the same 46 possible starters, not the actual cut or crib", () => {
  const position = { phase: "crib" as const, hand: ["5C","5D","6H","7S","KC","2D"], run: [], count: 0, ownCrib: true, playerTurn: true };
  const choice = cribbageDiscardLearning(position, ["5C","5D"])!;
  const alternative = cribbageDiscardAlternative(position, ["5C","5D"])!;
  for (const plan of [choice, alternative]) {
    const counts = standardDeck().filter(card => !position.hand.includes(card.id)).map(card => countCribbageHand(plan.kept, card.id).total);
    expect(counts).toHaveLength(46);
    expect(plan.mean).toBe(counts.reduce((sum,score) => sum + score, 0) / 46);
  }
  expect(alternative.mean).toBeGreaterThan(choice.mean);
  expect(cribbageDiscardAlternative(position, alternative.discarded)).toBeUndefined();
  expect(cribbageDiscardAlternative({ ...position, ownCrib: false }, ["5C","5D"])?.mean).toBe(alternative.mean);
});

test("both tactics have varied engine-graded choices and fresh independent companions", () => {
  for (const topic of ["keep-choice","peg-choice"]) {
    for (const step of cribbageLearningSteps(topic).flatMap(step => [step, step.followUp!])) {
      const q = step.question, answers = cribbageQuestionChoices(q);
      expect(cribbageQuestionCorrect(q, cribbageQuestionAnswer(q))).toBe(true);
      expect(answers.some(answer => !cribbageQuestionCorrect(q, answer))).toBe(true);
      expect(cribbageQuestionCorrect(q, "unknown")).toBe(false);
    }
  }
});

test("completed review matches the actual guided choices and excludes later deals and uncounted scores", () => {
  let comparisons = 0, terminalReviews = 0;
  for (const seed of [2,9,31,42]) {
    let guided = createCribbageGuidedSession(seed);
    while (!guided.finished) {
      guided = transitionCribbageGuidedSession(guided, guided.review ? { type: "continue" } : action(guided.session));
    }
    const completed = cribbageCompletedReview(guided.session);
    expect(completed.moments).toEqual(guided.moments);
    expect(completed.counting).toEqual(guided.session.review);
    expect(cribbageCompletedReview(restoreCribbageSession(saveCribbageSession(guided.session, "2026-12-02")))).toEqual(completed);
    if (completed.moments.some(moment => moment.alternative)) comparisons++;
    let session = guided.session;
    while (!cribbageComplete(session)) {
      if (session.review && session.review.index === session.review.rows.length - 1) {
        const review = cribbageCompletedReview(session);
        expect(review.moments.filter(moment => moment.kind === "discard")).toHaveLength(1);
        expect(review.counting?.rows).toEqual(session.review.rows);
        expect(cribbageCompletedReview({ ...session, review: { ...session.review, index: -1 } })).toEqual({ moments: [], counting: null });
      }
      session = advanceCribbageOpponent(transitionCribbageSession(session, action(session)));
    }
    const before = structuredClone(session), review = cribbageCompletedReview(session);
    expect(review.moments.filter(moment => moment.kind === "discard").length).toBeLessThanOrEqual(1);
    expect(review.moments.filter(moment => moment.kind === "peg").length).toBeLessThanOrEqual(4);
    if (review.counting) {
      expect(review.counting.rows.at(-1)?.scores).toEqual(session.game.scores);
      terminalReviews++;
    }
    expect(session).toEqual(before);
    expect(cribbageReviewDeal(session)).toBe(session.game.deal);
  }
  expect(comparisons).toBeGreaterThan(0);
  expect(terminalReviews).toBeGreaterThan(0);
});
