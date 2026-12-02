import { expect, test } from "@playwright/test";
import { get } from "svelte/store";
import { standardDeck } from "../../src/domain/deck";
import { trickLearningSelection } from "../../src/domain/trickTakingLearning";
import { createWhistSession } from "../../src/domain/whistSession";
import { whistLearningPosition, whistLearningRecommendation } from "../../src/domain/whistLearning";
import { whistGuidance, whistGuidedRecommendation, whistGuidedReview } from "../../src/features/whist/whistGuidance";
import { createSpadesSession } from "../../src/domain/spadesSession";
import { spadesLearningPosition, spadesLearningRecommendation } from "../../src/domain/spadesLearning";
import { spadesGuidance, spadesGuidedRecommendation } from "../../src/features/spades/spadesGuidance";
import { ginLearningDiscard, ginLearningRecommendation, createGinGuidedSession, transitionGinGuidedSession } from "../../src/domain/ginRummyLearning";
import { ginObservation } from "../../src/domain/ginRummyPolicy";
import { ginGuidance, ginGuidedReview, ginGuidedRecommendation } from "../../src/features/gin-rummy/ginGuidance";
import { ginCards } from "../../src/lessons/gin-rummy/exercises";
import { createGuidedLearningNavigation, guidedLessonRecommendation } from "../../src/features/guidedHandFeature";
import { whistDef } from "../../src/games/whist";
import { spadesDef } from "../../src/games/spades";
import { ginDefinitionFor } from "../../src/games/ginRummy";
import type { Card, CompletedHandTrick, Seat } from "../../src/domain/types";

const card = (id: string): Card => standardDeck().find(card => card.id === id)!;
function history(winners: Seat[]): CompletedHandTrick[] {
  return winners.map(winner => ({ winner, winnerIndex: 0, penalty: 0, outcome: "won_clean_trick", cards: [] }));
}

test("shared selected-trick facts honour legality, trump, partner and last-seat uncertainty", () => {
  const position = { playerHand: [card("AC"), card("2D")], legalCardIds: ["2D"],
    currentTrick: [{ seat: "Tutor" as const, card: card("KC") }, { seat: "Right" as const, card: card("3C") }] };
  expect(trickLearningSelection(position, "AC", "D")).toBeNull();
  expect(trickLearningSelection(position, "unknown", "D")).toBeNull();
  expect(trickLearningSelection(position, "2D", "D")).toMatchObject({
    winner: { seat: "You" }, previousWinner: { seat: "Tutor" }, trumped: true, followedSuit: false, last: false
  });
  expect(trickLearningSelection(position, "2D", "S")?.winner.seat).toBe("Tutor");
  const last = { ...position, currentTrick: [...position.currentTrick, { seat: "Left" as const, card: card("4C") }] };
  expect(trickLearningSelection(last, "2D", "D")?.last).toBe(true);
});

test("Whist selected-card guidance distinguishes overtaking partner, leaving partner ahead and trumping", () => {
  const position = { ...whistLearningPosition(createWhistSession(8).fullHand), trump: "D" as const,
    playerHand: [card("AC"), card("2C")], legalCardIds: ["AC", "2C"],
    currentTrick: [{ seat: "Tutor" as const, card: card("KC") }, { seat: "Right" as const, card: card("3C") }] };
  expect(whistGuidance(position, "AC").tip).toContain("overtakes Barbu's K♣");
  expect(whistGuidance(position, "AC").tip).toContain("may change the winner");
  expect(whistGuidance(position, "2C").tip).toContain("leaves Barbu's K♣ ahead");
  const trump = { ...position, playerHand: [card("2D")], legalCardIds: ["2D"] };
  expect(whistGuidance(trump, "2D").tip).toContain("wins with trump");
  const hidden = { ...createWhistSession(8).fullHand, hands: [[], [], [], []] };
  expect(whistLearningPosition(hidden)).toEqual(whistLearningPosition(createWhistSession(8).fullHand));
  expect(whistGuidance(position, "unknown")).toEqual(whistGuidance(position));
  const completed: CompletedHandTrick = { ...history(["Tutor"])[0], cards: [
    ...position.currentTrick, { seat: "You", card: card("2C") }, { seat: "Left", card: card("4C") }] };
  expect(whistGuidedReview([completed], "D")!.choice).toContain("did not need to win it personally");
  const overtook = { ...completed, winner: "You" as const, cards: completed.cards.map(play =>
    play.seat === "You" ? { ...play, card: card("AC") } : play) };
  expect(whistLearningRecommendation([overtook], "D")).toBe("follow");
  expect(whistLearningRecommendation([], "D")).toBe("odd");
});

test("Spades proposed winners follow nil, failed-nil and bag objectives rather than always winning", () => {
  const position = { ...spadesLearningPosition(createSpadesSession(8)), playStarted: true,
    bids: { You: 0, Tutor: 2, Left: 4, Right: 4 }, completedTricks: [],
    playerHand: [card("AC"), card("2C")], legalCardIds: ["AC", "2C"],
    currentTrick: [{ seat: "Tutor" as const, card: card("KC") }, { seat: "Right" as const, card: card("3C") }] };
  expect(spadesGuidance(position, "AC").tip).toContain("would break your nil");
  expect(spadesGuidance(position, "2C").tip).toContain("avoid taking a trick yourself");
  const failed = { ...position, completedTricks: history(["You"]) };
  expect(spadesGuidance(failed, "AC").tip).toContain("add a bag, not a book");
  const bags = { ...position, bids: { ...position.bids, You: 1, Tutor: 1 }, completedTricks: history(["You", "Tutor"]) };
  expect(spadesGuidance(bags, "AC").tip).toContain("further tricks add bags");
  const coveredWithNil = { ...bags, bids: { ...bags.bids, Tutor: 0 }, completedTricks: history(["You"]) };
  expect(spadesGuidance(coveredWithNil, "AC").tip).toContain("add bags, even when taking one protects nil");
  expect(spadesLearningRecommendation(bags.completedTricks, bags.bids)).toBe("score");
  expect(spadesLearningRecommendation([...bags.completedTricks, ...history(["You"])], bags.bids)).toBe("bags");
  expect(spadesLearningRecommendation([], bags.bids)).toBe("bid");
  expect(spadesLearningRecommendation([], position.bids)).toBe("nil");
  const partnerNil = { ...position, bids: { ...position.bids, You: 2, Tutor: 0 } };
  expect(spadesGuidance(partnerNil, "2C").tip).toContain("Barbu's nil would be at risk");
  expect(spadesGuidance({ ...position, playStarted: false, bids: { ...position.bids, You: 13 } }).tip).toContain("above that estimate");
});

test("Gin explains actual melds, connected cards, public opponent cards and lower-deadwood alternatives", () => {
  const position = { hand: ginCards("3C 4C 5C 7D 7H 7S 9H 10H JH 2D KS"), upcard: card("AH"),
    opponentKnown: [card("4D")], blockedDiscard: "KS", phase: "discard" as const, forcedStock: false };
  const before = JSON.stringify(position);
  const facts = ginLearningDiscard(position, "4C")!;
  expect(facts.meld?.kind).toBe("run");
  expect(facts.connections.map(card => card.id)).toEqual(["3C", "5C"]);
  expect(facts.opponentConnections.map(card => card.id)).toEqual(["4D"]);
  expect(facts.alternative!.points).toBeLessThan(facts.points);
  const tip = ginGuidance(position, "4C").tip;
  expect(tip).toContain("changes that combination");
  expect(tip).toContain("publicly taken 4♦");
  expect(tip).toContain("not a guarantee");
  expect(ginLearningDiscard(position, "KS")).toBeNull();
  expect(ginGuidance(position, "").tip).toContain("ace = 1, face cards = 10");
  expect(ginGuidance({ ...position, blockedDiscard: "", stockCount: 18 }, "KS").tip).toContain("2 or fewer points after layoffs");
  expect(ginGuidance({ ...position, blockedDiscard: "", stockCount: 2 }, "KS").tip).toContain("ordinary discard draws the hand without points");
  expect(ginGuidance({ ...position, blockedDiscard: "", stockCount: 2 }, "KS").tip).not.toContain("wait for gin");
  expect(ginLearningDiscard({ ...position, phase: "draw" }, "4C")).toBeNull();
  const isolated = { ...position, blockedDiscard: "", opponentKnown: [] };
  expect(ginGuidance(isolated, "KS").tip).toContain("no matching rank");
  expect(ginGuidance({ ...isolated, hand: ginCards("2C 3C 5C 6C 8D 9D JC QH KH AS 7S") }, "2C").tip).toContain("possible combinations");
  expect(JSON.stringify(position)).toBe(before);
});

test("Gin review snapshots retain the reasons visible when discarding, without hidden-card dependence", () => {
  let state = createGinGuidedSession(1);
  state = transitionGinGuidedSession(state, { type: "draw", source: "discard" });
  state = transitionGinGuidedSession(state, { type: "continue" });
  const observation = ginObservation(state.session);
  const id = observation.hand.find(card => card.id !== observation.blockedDiscard)!.id;
  const expected = ginLearningDiscard(observation, id);
  const next = transitionGinGuidedSession(state, { type: "discard", cardId: id });
  expect(next.moments.at(-1)?.discard).toEqual(expected);
  expect(ginGuidedReview(next.moments.at(-1)!).explanation).toContain("Deadwood:");
  const hidden = structuredClone(state.session);
  [hidden.hand.stock[0], hidden.hand.hands[1][0]] = [hidden.hand.hands[1][0], hidden.hand.stock[0]];
  expect(ginLearningDiscard(ginObservation(hidden), id)).toEqual(expected);
});

test("all recommendations map to registered exercises for both Gin scoring profiles", () => {
  for (const settings of [{ profile: "classic" }, { profile: "american" }] as const) {
    const state = createGinGuidedSession(1, settings);
    const suggestion = ginGuidedRecommendation(state);
    expect(ginLearningRecommendation(state)).toBe(suggestion.action);
    expect(guidedLessonRecommendation(ginDefinitionFor(settings).learnSteps, suggestion, () => {})).toBeDefined();
  }
  expect(guidedLessonRecommendation(whistDef.learnSteps, whistGuidedRecommendation([], "C"), () => {})).toBeDefined();
  expect(guidedLessonRecommendation(spadesDef.learnSteps,
    spadesGuidedRecommendation([], { You: 0, Tutor: 3, Left: 4, Right: 4 }), () => {})).toBeDefined();
  expect(guidedLessonRecommendation([], { action: "unknown", summary: "" }, () => {})).toBeUndefined();
});

test("shared guided navigation opens lessons once, resets stale entries and never awards progress", () => {
  let seed = 4;
  const routes: string[] = [], lessons: string[] = [];
  const navigation = createGuidedLearningNavigation(() => seed++, tab => routes.push(tab));
  navigation.start();
  expect(get(navigation).seed).toBe(4);
  const recommendation = guidedLessonRecommendation(whistDef.learnSteps,
    { action: "trump", summary: "Compare trump and discard." }, action => { lessons.push(action); navigation.lesson(action); })!;
  recommendation.onOpen();
  expect(lessons).toEqual(["trump"]);
  expect(get(navigation)).toEqual({ seed: null, entry: { kind: "exercise", action: "trump" } });
  navigation.consumeEntry();
  expect(get(navigation).entry).toBeUndefined();
  navigation.start();
  expect(get(navigation).seed).toBe(5);
  navigation.play(); navigation.back();
  expect(routes).toEqual(["learn", "play", "guided"]);
  expect(get(navigation).seed).toBeNull();
});
