import { expect, test } from "@playwright/test";
import { whistTrumpExamples } from "../../src/lessons/whist/interactiveExamples";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import { legalCards, trickWinner } from "../../src/domain/trickTakingRules";
import { whistLearningSteps } from "../../src/lessons/whist/learning";
import type { Suit } from "../../src/domain/types";

test("Whist interactive examples distinguish capturing a trick from wasting trump", () => {
  const [opponent, partner] = whistTrumpExamples();
  expect(opponent.trick.hand).toEqual(partner.trick.hand);
  for (const [step, preferred] of [[opponent, "2S"], [partner, "6D"]] as const) {
    expect(step.trick.legalCardIds).toEqual(legalCards(step.trick.hand, "H").map(card => card.id));
    expect(step.teaching?.guidance).toBeUndefined();
    for (const choice of step.trick.hand) {
      const table = drillTableCards(step, choice);
      expect(table.map(play => play.seat)).toEqual(["Left", "Tutor", "Right", "You"]);
      expect(new Set(table.map(play => play.card.id)).size).toBe(4);
      const winner = trickWinner(table, "S")!;
      expect(step.winningCardByChoice?.[choice.id]).toBe(winner.card.id);
      const summary = step.contextSummaryAfterByCard![choice.id];
      expect(summary.find(item => item.label === "Trick for")?.value).toBe(
        winner.seat === "You" || winner.seat === "Tutor" ? "Your side" : "Opponents");
      expect(drillDecision(step, choice).result.clean).toBe(choice.id === preferred);
    }
  }
  expect(drillDecision(opponent, opponent.trick.hand[2]).result.outcome).toBe("risky");
  expect(drillDecision(partner, partner.trick.hand[0]).result.outcome).toBe("risky");
});

test("all five trump decisions and their companions use the same summary and actual winner", () => {
  const originals = whistLearningSteps("trump");
  const steps = [...whistTrumpExamples(), ...originals, ...originals.map(step => step.followUp!)];
  for (const step of steps) {
    expect(step.contextSummary?.map(item => item.label)).toEqual(["Trump", "Winner", "Trick for"]);
    const trump = { Spades: "S", Clubs: "C", Diamonds: "D", Hearts: "H" }[step.contextSummary![0].value] as Suit;
    expect(trump).toBeDefined();
    for (const card of step.trick.hand) {
      const winner = trickWinner(drillTableCards(step, card), trump)!;
      expect(step.winningCardByChoice?.[card.id]).toBe(winner.card.id);
      const summary = step.contextSummaryAfterByCard![card.id];
      expect(summary.map(item => item.label)).toEqual(["Trump", "Winner", "Trick for"]);
      expect(summary[2].value).toBe(winner.seat === "You" || winner.seat === "Tutor" ? "Your side" : "Opponents");
    }
  }
});
