import { expect, test } from "@playwright/test";
import { createEuchreGuidedSession, euchreCallLearning, euchreDiscardLearning, euchreLearningSelection,
  euchreLearningRecommendation, transitionEuchreGuidedSession } from "../../src/domain/euchreLearning";
import { euchrePosition, type EuchrePosition } from "../../src/domain/euchreSession";
import { chooseEuchreAction } from "../../src/domain/euchrePolicy";
import { euchreCards } from "../../src/lessons/euchre/exercises";
import { euchreGuidance, euchreGuidedReview, euchreGuidedRecap, euchreGuidedRecommendation } from "../../src/features/euchre/euchreGuidance";
import { euchreDef } from "../../src/games/euchre";
import { guidedLessonRecommendation } from "../../src/features/guidedHandFeature";
import { formatCardLabel } from "../../src/presentation/cardDisplay";

function position(): EuchrePosition {
  return { ...euchrePosition(createEuchreGuidedSession(1).session.hand, 2), phase: "playing",
    contract: { maker: 2, trump: "H", alone: false }, inactiveSeat: null,
    hand: euchreCards("JH 9H AD 9C QC"), currentTrick: [
      { seat: 3, card: euchreCards("KH")[0] }, { seat: 0, card: euchreCards("JD")[0] }, { seat: 1, card: euchreCards("AH")[0] }
    ], completedTricks: [] };
}

test("Euchre selection honours bowers, effective follow suit and partnership winners", () => {
  const state = position(), before = structuredClone(state);
  expect(euchreLearningSelection(state, "JH")).toMatchObject({ winner: 2, previousWinner: 0, last: true });
  expect(euchreGuidance(state, "JH").tip).toContain("overtake North");
  expect(euchreLearningSelection(state, "9H")).toMatchObject({ winner: 0, partnerWinning: true });
  expect(euchreGuidance(state, "9H").tip).toContain("North has secured this trick");
  expect(euchreLearningSelection(state, "AD")).toBeNull();
  expect(euchreLearningSelection(state, "missing")).toBeNull();
  const bower = { ...state, hand: euchreCards("JD AD 9C 10C QS"), currentTrick: state.currentTrick.slice(0, 1) };
  expect(euchreLearningSelection(bower, "JD")).toMatchObject({ effectiveSuit: "H", leftBower: true, last: false });
  expect(euchreGuidance(bower, "JD").tip).toContain("left bower: it belongs to ♥");
  expect(euchreGuidance(bower, "JD").tip).toContain("Players still to act");
  expect(euchreLearningSelection({ ...state, turn: 1 }, "JH")).toBeNull();
  expect(state).toEqual(before);
});

test("lone-hand advice counts three active players, not four, and respects sitting out", () => {
  const state = { ...position(), contract: { maker: 3 as const, trump: "H" as const, alone: true }, inactiveSeat: 1 as const,
    currentTrick: [{ seat: 3 as const, card: euchreCards("AH")[0] }, { seat: 0 as const, card: euchreCards("JH")[0] }],
    hand: euchreCards("JD 9H AD 9C QC") };
  expect(euchreLearningSelection(state, "9H")).toMatchObject({ last: true, winner: 0 });
  expect(euchreGuidance(state, "9H").tip).toContain("has secured this trick");
  const earlier = { ...state, currentTrick: state.currentTrick.slice(1) };
  expect(euchreLearningSelection(earlier, "9H")?.last).toBe(false);
  expect(euchreGuidance(earlier, "9H").tip).toContain("Players still to act");
  expect(euchreLearningSelection({ ...state, inactiveSeat: 2 }, "9H")).toBeNull();
});

test("calling advice responds to the selected suit and alone format without treating estimates as promises", () => {
  const state = { ...position(), phase: "calling" as const, contract: null, round: 2 as const,
    hand: euchreCards("JH JD AH AS 9C"), upcard: euchreCards("KC")[0], currentTrick: [] };
  expect(euchreCallLearning(state, "H", false)).toMatchObject({ trumps: 3, rightBower: true, leftBower: true, outsideAces: 1 });
  expect(euchreCallLearning(state, "S", false)).toMatchObject({ trumps: 1, rightBower: false, leftBower: false });
  expect(euchreCallLearning(state, "C", false)).toBeNull();
  expect(euchreGuidance(state, "", "H", true).tip).toContain("Going alone leaves North out");
  expect(euchreGuidance(state, "", "H", true).tip).toContain("sweep earns 4");
  expect(euchreGuidance(state, "", "H", false).tip).toContain("North can help");
  expect(euchreGuidance(state, "", "S", false).tip).toContain("estimate favours ♥ instead");
  const dealer = { ...state, dealer: 2 as const, round: 1 as const, upcard: euchreCards("KH")[0] };
  expect(euchreCallLearning(dealer, "H", false)?.picksUp).toBe(true);
  expect(euchreGuidance(dealer, "", "H").tip).toContain("possible dealer discard");
});

test("dealer discard advice distinguishes a bower, an ace and a useful effective-suit void", () => {
  const state = { ...position(), phase: "discard" as const, dealer: 2 as const,
    hand: euchreCards("JH JD AH AS 9C QC") };
  expect(euchreDiscardLearning(state, "JD")).toMatchObject({ bower: true, trump: true, voided: false });
  expect(euchreGuidance(state, "JD").tip).toContain("gives up a bower");
  expect(euchreDiscardLearning(state, "AS")).toMatchObject({ outsideAce: true, voided: true, keptTrumps: 3 });
  expect(euchreGuidance(state, "AS").tip).toContain("void may let you trump");
  const lastTrump = { ...state, hand: euchreCards("JD AS 9C QC KD AD") };
  expect(euchreDiscardLearning(lastTrump, "JD")).toMatchObject({ voided: true, keptTrumps: 0 });
  expect(euchreGuidance(lastTrump, "JD").tip).not.toContain("void may let you trump");
});

test("Euchre coaching ignores concealed cards and reviews only actual public plays", () => {
  const original = createEuchreGuidedSession(5).session.hand, changed = structuredClone(original);
  changed.hands[0].reverse(); changed.hands[1].reverse(); changed.kitty.reverse(); changed.seed = 999;
  expect(euchreGuidance(euchrePosition(changed, 2))).toEqual(euchreGuidance(euchrePosition(original, 2)));
  let guided = createEuchreGuidedSession(5);
  for (let step = 0; step < 40 && !["complete", "passed_out"].includes(guided.session.hand.phase); step++) {
    const state = euchrePosition(guided.session.hand, 2);
    if (state.phase === "review") {
      const review = euchreGuidedReview(state)!;
      const card = state.completedTricks.at(-1)!.cards.find(play => play.seat === 2)?.card;
      expect(review.choice).toContain(card ? formatCardLabel(card) : "sat out");
      expect(review.next).toContain("leads next");
    }
    const action = state.phase === "review" ? { type: "next-trick" as const } : chooseEuchreAction(state);
    if (action.type === "next-hand") throw Error("Unexpected next hand");
    guided = transitionEuchreGuidedSession(guided, action);
  }
  const final = euchrePosition(guided.session.hand, 2);
  for (const moment of euchreGuidedRecap(final)) {
    expect(moment.explanation).not.toContain("should have");
    expect(moment.cards.length).toBe(final.inactiveSeat === null ? 4 : 3);
  }
});

test("Euchre recommendations use existing lesson topics for public hand moments and passed-out deals", () => {
  const state = position();
  const cases: [string, EuchrePosition][] = [
    ["second", { ...state, phase: "passed_out", contract: null, round: 2 }],
    ["alone", { ...state, contract: { ...state.contract!, alone: true } }],
    ["follow", { ...state, completedTricks: [{ cards: state.currentTrick, winner: 0 }] }],
    ["partner", { ...state, completedTricks: [{ cards: [{ seat: 0, card: euchreCards("AH")[0] }, { seat: 2, card: euchreCards("9H")[0] }], winner: 0 }] }],
    ["bowers", { ...state, completedTricks: [{ cards: [{ seat: 2, card: euchreCards("JH")[0] }], winner: 2 }] }],
    ["order", state]
  ];
  for (const [action, position] of cases) {
    expect(euchreLearningRecommendation(position)).toBe(action);
    const rec = guidedLessonRecommendation(euchreDef.learnSteps, euchreGuidedRecommendation(position), () => {});
    expect(rec?.label).toBe(`Practise ${euchreDef.learnSteps.find(step => step.action === action)!.title}`);
  }
});
