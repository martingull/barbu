import { expect, test } from "@playwright/test";
import { canastaDiscardLearning, canastaLearningRecommendation, transitionCanastaGuidedSession,
  canastaGuidedRecap, type CanastaGuidedMoment } from "../../src/domain/canastaLearning";
import { canastaObservation } from "../../src/domain/canastaPolicy";
import { canastaCards, canastaLearningSteps } from "../../src/lessons/canasta/exercises";
import { canastaGuidance, canastaGuidedReview, canastaGuidedRecommendation } from "../../src/features/canasta/canastaGuidance";
import { canastaDef } from "../../src/games/canasta";
import { guidedLessonRecommendation } from "../../src/features/guidedHandFeature";

function discardPosition(ids: string) {
  const session = structuredClone(canastaLearningSteps("discard")[0].session);
  session.hand.hands[0] = canastaCards(ids);
  session.hand.sides = [{ melds: [], threes: [], opened: true }, { melds: [], threes: [], opened: true }];
  session.hand.discards = canastaCards("1-4H");
  session.hand.openedThisTurn = false;
  return session;
}

test("Canasta distinguishes being able to match the top discard from having enough points to open", () => {
  const session = discardPosition("0-9C 0-9D 0-KC");
  session.hand.phase = "draw";
  session.hand.sides[0].opened = false;
  session.hand.discards = canastaCards("1-9H");
  const coach = canastaGuidance(canastaObservation(session));
  expect(coach.tip).toContain("125 points from your hand");
  expect(coach.tip).toContain("No pickup is suggested");
  session.hand.discards = canastaCards("1-4H");
  expect(canastaGuidance(canastaObservation(session)).rule).toContain("needs two matching natural cards");
});

test("Canasta discard coaching distinguishes a pair, retained matches and an isolated rank", () => {
  const session = discardPosition("0-9C 0-9D 0-KC");
  const observation = canastaObservation(session), before = structuredClone(observation);
  expect(canastaDiscardLearning(observation, "0-9C")).toMatchObject({ legal: true, matchingLeft: 1, points: 10 });
  expect(canastaGuidance(observation, "0-9C").tip).toContain("gives up a natural pair");
  expect(canastaGuidance(observation, "0-KC").tip).toContain("No matching rank remains");
  session.hand.hands[0].push(...canastaCards("0-9H"));
  expect(canastaGuidance(canastaObservation(session), "0-9C").tip).toContain("keep 2 matching cards");
  expect(canastaDiscardLearning(observation, "missing")).toBeNull();
  expect(canastaDiscardLearning({ ...observation, hand: { ...observation.hand, phase: "draw" } }, "0-9C")).toBeNull();
  expect(observation).toEqual(before);
});

test("Canasta selection explains only legal meld alternatives, including their exact scoring changes", () => {
  const session = discardPosition("0-9C 0-KC 0-QC");
  session.hand.sides[0].melds = [{ rank: "9", cards: canastaCards("0-9D 0-9H 0-9S 1-9C 1-9D 1-9H") }];
  const facts = canastaDiscardLearning(canastaObservation(session), "0-9C")!;
  expect(facts.meldChanges).toMatchObject([{ before: 6, after: 7, completed: true, bonus: 500 }]);
  expect(canastaGuidance(canastaObservation(session), "0-9C").tip).toContain("could legally add this card");
  session.hand.hands[0] = canastaCards("0-9C");
  expect(canastaDiscardLearning(canastaObservation(session), "0-9C")?.meldChanges).toEqual([]);
  expect(canastaDiscardLearning(canastaObservation(session), "0-9C")?.legal).toBe(false);
});

test("held danger and closed ranks use shared Canasta scoring and pickup rules", () => {
  const aces = discardPosition("0-AC 0-AD 0-AH 0-KC");
  expect(canastaDiscardLearning(canastaObservation(aces), "0-AC")).toMatchObject({ legal: true,
    heldPenaltyBefore: 1500, heldPenaltyAfter: 0 });
  expect(canastaGuidance(canastaObservation(aces), "0-AC").tip).toContain("removes 1500 points");
  const closed = discardPosition("0-9C 0-9D 0-KC");
  closed.hand.sides[1].melds = [{ rank: "9", cards: canastaCards("0-9H 0-9S 1-9C 1-9D 1-9H 0-2H 0-JR") }];
  expect(canastaGuidance(canastaObservation(closed), "0-9C").tip).toContain("completed canasta closes this rank");
  expect(canastaGuidance(canastaObservation(closed), "0-9C").tip).not.toContain("gives up a natural pair");
  const wild = discardPosition("0-2C 0-2D 0-JR");
  wild.hand.allWildAtDraw = true;
  expect(canastaGuidance(canastaObservation(wild), "0-2C").tip).toContain("wild card gives up its flexibility");
  expect(canastaGuidance(canastaObservation(wild), "0-2C").tip).not.toContain("natural pair");
});

test("Canasta discard facts do not inspect hidden hands, stock values or bonus cards", () => {
  const original = discardPosition("0-9C 0-9D 0-KC"), changed = structuredClone(original);
  changed.hand.hands[1] = canastaCards("0-9H 0-9S");
  changed.hand.hands[2] = canastaCards("1-AC 1-AD");
  changed.hand.stock.reverse(); changed.hand.talons[2] = canastaCards("1-JR 1-JB"); changed.initialSeed = 9999;
  expect(canastaDiscardLearning(canastaObservation(changed), "0-9C"))
    .toEqual(canastaDiscardLearning(canastaObservation(original), "0-9C"));
  expect(canastaGuidance(canastaObservation(changed), "0-9C"))
    .toEqual(canastaGuidance(canastaObservation(original), "0-9C"));
});

test("Canasta reviews retain discard-time support even after opponents act", () => {
  const session = discardPosition("0-9C 0-9D 0-KC"), before = structuredClone(session);
  const next = transitionCanastaGuidedSession({ session, review: null, moments: [] }, { type: "discard", cardId: "0-9C" });
  const moment = next.moments[0];
  expect(moment.discard).toMatchObject({ card: { id: "0-9C" }, legal: true, matchingLeft: 1 });
  expect(canastaGuidedReview(moment).explanation).toContain("At decision time:");
  expect(canastaGuidedReview(moment).explanation).toContain("gives up a natural pair");
  expect(moment.discard).not.toHaveProperty("hand");
  expect(session).toEqual(before);
  expect(canastaGuidedRecap(next.moments).map(item => item.moment)).toContainEqual(moment);
});

test("Canasta recap recommendations resolve to existing topics without grading a legal discard", () => {
  const session = discardPosition("0-9C 0-9D 0-KC");
  const state = transitionCanastaGuidedSession({ session, review: null, moments: [] }, { type: "discard", cardId: "0-9C" });
  const compared = state.moments[0], base = { ...compared, comparison: undefined };
  const examples: [string, CanastaGuidedMoment[]][] = [
    ["discard-plan", [compared]],
    ["discard", [base]],
    ["risk", [{ ...base, discard: { ...base.discard!, heldPenaltyBefore: 1500 } }]],
    ["pile", [{ ...base, discard: null, action: { type: "pickup", pair: [], groups: [] } }]],
    ["finish", [{ ...base, discard: null, canastasBefore: 0, canastasAfter: 1 }]],
    ["opening", [{ ...base, discard: null, opened: true }]],
    ["score", []],
    ["score", [{ ...base, discard: { ...base.discard!, closedRank: true } }]]
  ];
  for (const [action, moments] of examples) {
    expect(canastaLearningRecommendation(moments)).toBe(action);
    const suggestion = canastaGuidedRecommendation(moments);
    expect(suggestion.action).toBe(action);
    let opened = "";
    const recommendation = guidedLessonRecommendation(canastaDef.learnSteps, suggestion, action => { opened = action; });
    expect(recommendation?.label).toBe(`Practise ${canastaDef.learnSteps.find(step => step.action === action)!.title}`);
    recommendation!.onOpen();
    expect(opened).toBe(action);
    expect(suggestion.summary).not.toContain("bad decision");
  }
});
