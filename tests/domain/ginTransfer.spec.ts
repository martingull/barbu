import { expect, test } from "@playwright/test";
import { captureGinMoment, createGinGuidedSession, ginGuidedRecap, ginIndependentMoments, ginLearningRecommendation, ginReviewFocus, transitionGinGuidedSession } from "../../src/domain/ginRummyLearning";
import { advanceGinOpponent, chooseGinAction, ginObservation } from "../../src/domain/ginRummyPolicy";
import { ginComplete, transitionGinSession } from "../../src/domain/ginRummySession";
import { ginCards } from "../../src/lessons/gin-rummy/exercises";
import { ginGuidedReview, ginRecapReview } from "../../src/features/gin-rummy/ginGuidance";
import { restoreGinSession, saveGinSession } from "../../src/persistence/ginRummySave";

test("guided and independent recaps reconstruct the same player decisions from actual events", () => {
  for (const profile of ["classic", "american"] as const) for (const seed of [1, 2, 12]) {
    let guided = createGinGuidedSession(seed, { profile });
    expect(ginIndependentMoments(guided.session)).toEqual([]);
    while (guided.session.hand.phase !== "complete") {
      const action = chooseGinAction(ginObservation(guided.session));
      if (action.type === "next") throw Error("Unexpected next hand");
      guided = transitionGinGuidedSession(guided, action);
      guided = transitionGinGuidedSession(guided, { type: "continue" });
    }
    const saved = saveGinSession(guided.session, "now"), before = structuredClone(guided.session);
    expect(ginIndependentMoments(restoreGinSession(saved))).toEqual(guided.moments);
    expect(ginIndependentMoments(guided.session)).toEqual(guided.moments);
    expect(guided.session).toEqual(before);
    if (ginComplete(guided.session)) continue;
    let next = advanceGinOpponent(transitionGinSession(guided.session, { type: "next", seed: seed + 100 }));
    const playerActions = [];
    while (next.hand.phase !== "complete") {
      const action = chooseGinAction(ginObservation(next));
      playerActions.push(action);
      next = advanceGinOpponent(transitionGinSession(next, action));
    }
    const review = ginIndependentMoments(next);
    expect(review.map(moment => moment.action)).toEqual(playerActions);
    expect(review.every(moment => JSON.stringify(moment.scores) === JSON.stringify(guided.session.scores))).toBe(true);
    expect(ginGuidedRecap(review).length).toBeLessThanOrEqual(3);
  }
});

test("the recap selects a defensive alternative, a preserved meld and the final decision", () => {
  const hand = ginCards("2C 3C 4C 6D 6H 6S 8H 9H 10H KC QS");
  const position = { hand, upcard: undefined, opponentKnown: ginCards("KD"), blockedDiscard: "",
    phase: "discard" as const, forcedStock: false, stockCount: 15, ownScore: 0, opponentScore: 0, settings: { profile: "classic" as const } };
  const discard = (cardId: string, knock = false) => captureGinMoment(position, { type: "discard", cardId, knock }, hand.filter(card => card.id !== cardId));
  const risky = discard("KC"), preserved = discard("QS"), final = discard("QS", true);
  expect(risky.discard?.saferAlternative?.card.id).toBe("QS");
  expect(risky.discard?.alternative).toBeUndefined();
  expect(ginReviewFocus(risky)).toBe("defence");
  expect(ginGuidedReview(risky).explanation).toContain("same deadwood with fewer links");
  expect(ginReviewFocus(preserved)).toBe("preserved-meld");
  expect(preserved.discard?.keptMelds).toHaveLength(3);
  expect(ginRecapReview(preserved, "preserved-meld").explanation).toContain("You kept");
  expect(ginRecapReview(risky, "defence").explanation).toContain("fewer links, not guaranteed safety");
  const recap = ginGuidedRecap([discard("QS"), risky, preserved, final]);
  expect(recap.map(entry => entry.focus)).toEqual(["preserved-meld", "defence", "finish"]);
  expect(recap.at(-1)?.decision).toBe(4);
  expect(ginLearningRecommendation({ session: createGinGuidedSession(1).session, moments: [risky], review: null })).toBe("defence");
});

test("draw review uses the visible upcard and not the hidden stock or opponent hand", () => {
  const session = createGinGuidedSession(1).session;
  const changed = structuredClone(session);
  [changed.hand.stock[0], changed.hand.hands[1][0]] = [changed.hand.hands[1][0], changed.hand.stock[0]];
  const action = { type: "draw" as const, source: "discard" as const };
  const played = transitionGinSession(session, action), other = transitionGinSession(changed, action);
  expect(captureGinMoment(ginObservation(session), action, played.hand.hands[0]))
    .toEqual(captureGinMoment(ginObservation(changed), action, other.hand.hands[0]));
});

test("score pressure uses the agreement and does not claim waiting guarantees a win", () => {
  const hand = ginCards("3C 4C 5C 7D 7H 7S 9H 10H JH 2D KS");
  const position = { hand, upcard: undefined, opponentKnown: [], blockedDiscard: "", phase: "discard" as const,
    forcedStock: false, stockCount: 12, ownScore: 80, opponentScore: 80, settings: { profile: "american" as const } };
  const action = { type: "discard" as const, cardId: "KS" };
  const moment = captureGinMoment(position, action, hand.filter(card => card.id !== "KS"));
  expect(ginReviewFocus(moment)).toBe("match-pressure");
  expect(ginGuidedReview(moment).explanation).toContain("tied knock would have given Barbu the game");
  expect(ginGuidedReview(moment).explanation).toContain("Barbu could still finish first");
  expect(ginRecapReview(moment, "match-pressure", undefined, "Jack").explanation).toContain("Jack could still finish first");
  expect(ginReviewFocus(captureGinMoment({ ...position, settings: { profile: "classic" } }, action, hand.filter(card => card.id !== "KS")))).not.toBe("match-pressure");
});
