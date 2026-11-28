import { expect, test } from "@playwright/test";
import { barbuLearningPosition, barbuLearningSelection, createBarbuLearningHand, dominoLearningPosition,
  dominoLearningRecap, dominoLearningSelection, transitionBarbuLearningHand } from "../../src/domain/barbuLearning";
import { barbuTrickContracts } from "../../src/domain/barbuRules";
import { barbuGuidance, barbuGuidedReview, dominoGuidance, dominoGuidedMove } from "../../src/features/barbu/barbuGuidance";
import { guidedLessonRecommendation } from "../../src/features/guidedHandFeature";
import { barbuDef } from "../../src/games/barbu";
import { guidedLessons } from "../../src/lessons/catalog";
import type { Card, Suit, TableCard } from "../../src/domain/types";

function card(id: string): Card {
  return { id, rank: id.slice(0, -1), suit: id.slice(-1) as Suit, label: id };
}
function position(contract: typeof barbuTrickContracts[number], ids = ["AH", "2H"], trickNumber = 1) {
  return { contract, playerHand: ids.map(card), legalCardIds: ids, trickNumber, completedTricks: [],
    currentTrick: [{ seat: "Left", card: card("10H") }, { seat: "Tutor", card: card("3H") },
      { seat: "Right", card: card("4H") }] as TableCard[] };
}

test("Barbu selected cards use the actual contract's points, not a universal win objective", () => {
  for (const [contract, expected] of [["No Hearts", 12], ["No Queens", 0], ["King of Hearts", 0],
    ["No Last Two", 0], ["No Tricks", 2], ["Hearts Trumps", 5]] as const) {
    const state = position(contract);
    expect(barbuLearningSelection(state, "AH")).toMatchObject({ points: expected, last: true,
      winner: { seat: "You" }, reward: contract === "Hearts Trumps" });
    expect(barbuLearningSelection(state, "2H")).toMatchObject({ winner: { seat: "Left" } });
    const tip = barbuGuidance(state, "AH").tip;
    expect(tip).toContain("A♥");
    expect(tip).toContain(contract === "Hearts Trumps" ? "want to win" : expected ? "takes this penalty"
      : contract === "No Last Two" ? "scores nothing" : "contains no penalty cards");
    expect(barbuLearningSelection(state, "missing")).toBeNull();
    expect(barbuLearningSelection({ ...state, legalCardIds: ["2H"] }, "AH")).toBeNull();
  }
  expect(barbuLearningSelection(position("No Last Two", ["AH"], 12), "AH")?.points).toBe(10);
  expect(barbuLearningSelection(position("No Last Two", ["AH"], 13), "AH")?.points).toBe(20);
  expect(barbuLearningSelection(position("No Queens", ["QH"]), "QH")?.points).toBe(6);
  expect(barbuLearningSelection(position("King of Hearts", ["KH"]), "KH")?.points).toBe(20);
});

test("only Hearts Trumps lets an off-suit heart win; unfinished tricks retain uncertainty", () => {
  for (const contract of barbuTrickContracts) {
    const state = { ...position(contract), currentTrick: [{ seat: "Tutor" as const, card: card("AC") }] };
    const before = JSON.stringify(state);
    expect(barbuLearningSelection(state, "2H")).toMatchObject({ last: false,
      winner: { seat: contract === "Hearts Trumps" ? "You" : "Tutor" } });
    expect(barbuGuidance(state, "2H").tip).toContain("Players still to act can change the winner");
    expect(JSON.stringify(state)).toBe(before);
    const leading = barbuGuidance({ ...state, currentTrick: [] }, "AH");
    expect(leading.tip).toContain("later cards decide who wins");
    expect(leading.tip).not.toContain("Your card takes");
  }
});

test("all Barbu guided contracts offer their existing lesson, without another curriculum", () => {
  for (const lesson of guidedLessons) {
    let action = "";
    const rec = guidedLessonRecommendation(barbuDef.learnSteps, { action: lesson.id, summary: "Revisit this contract." }, value => { action = value; });
    expect(rec?.label).toBe(`Practise ${barbuDef.learnSteps.find(step => step.lessonId === lesson.id)!.title}`);
    rec!.onOpen();
    expect(action).toBe(lesson.id);
  }
});

test("Domino previews only newly unblocked own cards and respects starting rank and gaps", () => {
  const state = { layout: [[card("7C")], [], [], []], playerHand: ["6C", "5C", "3C", "7H", "8H"].map(card),
    legalCardIds: ["6C", "7H"], startRank: "7", outOrder: [] };
  const before = JSON.stringify(state);
  expect(dominoLearningSelection(state, "6C")).toMatchObject({ opensSuit: false, finishes: false,
    newlyLegalCards: [{ id: "5C" }] });
  expect(dominoLearningSelection(state, "7H")).toMatchObject({ opensSuit: true, newlyLegalCards: [{ id: "8H" }] });
  expect(dominoLearningSelection(state, "3C")).toBeNull();
  expect(dominoLearningSelection({ ...state, legalCardIds: ["3C"] }, "3C")).toBeNull();
  expect(dominoGuidance(state, "6C").tip).toContain("5♣");
  expect(dominoGuidance(state, "6C").tip).not.toContain("3♣");
  expect(dominoGuidance(state, "3C").tip).toContain("cannot leave a gap");
  expect(dominoGuidance(state, "6C").tip).toContain("must wait for your next turn");
  expect(JSON.stringify(state)).toBe(before);
  const custom = { ...state, startRank: "9", layout: [[], [], [], []], playerHand: ["9D", "10D"].map(card), legalCardIds: ["9D"] };
  expect(dominoLearningSelection(custom, "9D")).toMatchObject({ opensSuit: true, newlyLegalCards: [{ id: "10D" }] });
  expect(dominoLearningSelection({ ...state, playerHand: [card("6C")] }, "6C")?.finishes).toBe(true);
});

test("Domino teaching moments capture the actual legal placement before opponents move", () => {
  let session = createBarbuLearningHand("Domino", 28);
  const initial = session;
  for (let turn = 0; turn < 100 && session.kind === "domino" && session.hand.status !== "complete"; turn++) {
    const before = session;
    const id = before.hand.legalCardIds[0];
    const selection = id ? dominoLearningSelection(dominoLearningPosition(before.hand), id) : null;
    session = transitionBarbuLearningHand(session, id ? { type: "play-card", cardId: id } : { type: "pass" });
    if (session.kind !== "domino") throw Error("Expected Domino");
    const move = session.moves.at(-1)!;
    expect(move.card).toEqual(selection?.card);
    expect(move.openedCards).toEqual(selection?.newlyLegalCards ?? []);
    expect(move.remaining).toBe(before.hand.playerHand.length - (id ? 1 : 0));
    expect(move).not.toHaveProperty("hands");
    expect(dominoGuidedMove(move)).toBeTruthy();
    expect(transitionBarbuLearningHand(before, { type: "play-card", cardId: "missing" })).toBe(before);
  }
  if (session.kind !== "domino") throw Error("Expected Domino");
  expect(session.hand.status).toBe("complete");
  const recap = dominoLearningRecap(session.moves);
  expect(recap.length).toBeLessThanOrEqual(3);
  expect(recap.at(-1)?.move).toMatchObject({ remaining: 0 });
  expect(recap.at(-1)?.move.card).toBeDefined();
  expect(createBarbuLearningHand("Domino", 28)).toEqual(initial);
});

test("Barbu trick reviews describe the real consequence without grading forced losses", () => {
  for (const contract of barbuTrickContracts) {
    let session = createBarbuLearningHand(contract, 28);
    for (let turn = 0; turn < 30 && session.kind === "trick"; turn++) {
      const { fullHand: hand, fullHandReviewTrickCount: count } = session.reviewed;
      if (count) {
        const review = barbuGuidedReview(barbuLearningPosition(hand), count)!;
        expect(review.choice).toContain("You");
        expect(review.scoring).toContain(contract === "Hearts Trumps" ? "reward" : "penalty");
        expect(review.choice).not.toContain("should have");
        break;
      }
      session = transitionBarbuLearningHand(session, { type: "play-card", cardId: hand.legalCardIds[0] });
    }
  }
});
