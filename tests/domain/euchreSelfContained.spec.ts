import { expect, test } from "@playwright/test";
import { createEuchreTurnLesson, discardEuchreTurnLesson } from "../../src/domain/euchreTurnLesson";
import { createEuchreGuidedSession, transitionEuchreGuidedSession, replayEuchreGuidedSession,
  euchreRecommendedChoice, evaluateEuchreAnswer } from "../../src/domain/euchreLearning";
import { euchrePosition, transitionEuchreSession } from "../../src/domain/euchreSession";
import { chooseEuchreAction } from "../../src/domain/euchrePolicy";
import { legalEuchreCards, euchreTrickWinner } from "../../src/domain/euchreRules";
import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../src/domain/learningSession";
import { euchreLearningSteps, continueEuchreLinkedSteps, euchreExerciseFeedback } from "../../src/lessons/euchre/exercises";
import { euchreDef } from "../../src/games/euchre";
import { euchreCourses } from "../../src/lessons/euchre/courses";
import { euchreSeatNames } from "../../src/presentation/euchreDisplay";

test("Euchre begins with tricks, partners and trump before introducing bowers", () => {
  expect(euchreDef.learnSteps[0]).toMatchObject({ id: "euchre-first-trick", decisionFirst: false });
  expect(euchreCourses[0].concept.body).toContain("24-card pack");
  expect(euchreCourses[0].concept.points.map(point => point.text).join(" ")).toContain("four cards are one trick");
  for (const question of euchreLearningSteps("first-trick").flatMap(step => [step, step.followUp!])) {
    expect(question.hand).toEqual([]);
    expect(question.trick).toHaveLength(4);
    expect(euchreRecommendedChoice(question)).toBe(String(euchreTrickWinner(question.trick!, question.trump)));
    expect(euchreExerciseFeedback(question, euchreRecommendedChoice(question))).toContain("leads next");
  }
  expect(euchreDef.learnSteps.filter(step => ["euchre-bowers", "euchre-follow", "euchre-order", "euchre-second", "euchre-partner", "euchre-score"].includes(step.id))).toHaveLength(6);
});

test("linked Euchre positions keep a unique deal and the actual dealer pickup", () => {
  const { calling, ordered } = createEuchreTurnLesson(14);
  const all = [...calling.hand.hands.flat(), calling.hand.upcard, ...calling.hand.kitty];
  expect(all).toHaveLength(24);
  expect(new Set(all.map(card => card.id)).size).toBe(24);
  expect(calling.hand.turn).toBe(3);
  expect(ordered.hand.contract?.maker).toBe(3);
  expect(ordered.hand).toMatchObject({ dealer: 2, turn: 2, phase: "discard" });
  expect(ordered.hand.hands[2]).toHaveLength(6);
  expect(ordered.hand.hands[2].map(card => card.id)).toContain(calling.hand.upcard.id);
  expect(calling.hand.hands[2]).toHaveLength(5);
});

test("every owned dealer discard changes the linked opening position through normal play", () => {
  const steps = euchreLearningSteps("hand"), before = structuredClone(steps);
  const ordered = steps[1].linked!.session;
  for (const discard of ordered.hand.hands[2]) {
    const changed = continueEuchreLinkedSteps(steps, 1, discard.id), play = changed[2];
    expect(play.hand).toHaveLength(5);
    expect(play.hand.some(card => card.id === discard.id)).toBe(false);
    expect(play.trick).toHaveLength(3);
    expect(play.trick!.map(play => play.seat)).toEqual([3, 0, 1]);
    expect(play.linked!.session).toEqual(discardEuchreTurnLesson(ordered, discard.id));
    expect(play.linked!.session.hand.kitty.map(card => card.id)).toContain(discard.id);
    const visible = [...play.hand, ...play.trick!.map(play => play.card)];
    expect(new Set(visible.map(card => card.id)).size).toBe(visible.length);
    for (const card of legalEuchreCards(play.hand, play.trick!, play.trump)) {
      expect(evaluateEuchreAnswer(play, card.id)).toMatchObject({ good: true, illegal: false });
      const resolved = transitionEuchreSession(play.linked!.session, { type: "play-card", cardId: card.id });
      const winner = resolved.hand.completedTricks[0].winner;
      expect(euchreExerciseFeedback(play, card.id)).toContain(`${euchreSeatNames[winner]} wins the opening trick`);
    }
  }
  expect(steps).toEqual(before);
  expect(() => discardEuchreTurnLesson(ordered, "missing")).toThrow();
  expect(() => discardEuchreTurnLesson(createEuchreTurnLesson(14).calling, ordered.hand.hands[2][0].id)).toThrow();
});

test("a discard reinforcement cannot overwrite the learner's original linked position", () => {
  let session = createLearningSession<ReturnType<typeof euchreLearningSteps>[number], { clean: boolean }, string>(euchreLearningSteps("hand"));
  session = advanceLearningSession(checkLearningAnswer(session, { clean: true }, "pickup"));
  const recommended = euchreRecommendedChoice(session.steps[1]);
  const other = session.steps[1].hand.find(card => card.id !== recommended)!.id;
  session = checkLearningAnswer(session, { clean: false }, other);
  session = { ...session, steps: continueEuchreLinkedSteps(session.steps, session.index, other) };
  session = advanceLearningSession(session);
  expect(session.steps).toHaveLength(4);
  expect(session.steps[session.index].linked).toBeUndefined();
  const planned = session.steps[3];
  expect(continueEuchreLinkedSteps(session.steps, session.index, euchreRecommendedChoice(session.steps[session.index]))).toBe(session.steps);
  session = advanceLearningSession(checkLearningAnswer(session, { clean: true }, "companion"));
  expect(session.steps[session.index]).toEqual(planned);
  expect(planned.hand.some(card => card.id === other)).toBe(false);
  expect(session.phase).toBe("answer");
});

test("Partner versus Alone is an explicit legal risk decision, not only a scoring quiz", () => {
  for (const step of euchreLearningSteps("alone").flatMap(step => [step, step.followUp!])) {
    const answer = euchreRecommendedChoice(step);
    expect(evaluateEuchreAnswer(step, answer)).toMatchObject({ good: true, illegal: false });
    expect(evaluateEuchreAnswer(step, answer === "alone" ? "partner" : "alone")).toMatchObject({ good: false, illegal: false });
    expect(euchreExerciseFeedback(step, answer)).toContain("Either format is legal");
    expect(euchreExerciseFeedback(step, answer)).toContain("three or four earns only 1");
  }
});

test("guided Euchre varies all dealer seats, includes South's discard and replays exactly", () => {
  const dealers = new Set<number>();
  let dealerDiscard = false;
  for (let seed = 0; seed < 24; seed++) {
    let state = createEuchreGuidedSession(seed);
    const original = structuredClone(state);
    dealers.add(state.session.hand.dealer);
    for (let move = 0; move < 40 && !["complete", "passed_out"].includes(state.session.hand.phase); move++) {
      const position = euchrePosition(state.session.hand, 2);
      if (position.phase === "discard") { dealerDiscard = true; expect(position.dealer).toBe(2); }
      const action = position.phase === "review" ? { type: "next-trick" as const } : chooseEuchreAction(position);
      if (action.type === "next-hand") throw Error("Unexpected next hand");
      state = transitionEuchreGuidedSession(state, action);
    }
    expect(replayEuchreGuidedSession(state)).toEqual(original);
  }
  expect([...dealers].sort()).toEqual([0, 1, 2, 3]);
  expect(dealerDiscard).toBe(true);
});
