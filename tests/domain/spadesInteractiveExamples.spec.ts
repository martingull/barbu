import { expect, test } from "@playwright/test";
import { spadesBagExamples } from "../../src/lessons/spades/interactiveExamples";
import { spadesBagPositions, spadesBagPracticePositions } from "../../src/lessons/spades/bagSummary";
import { spadesLearningSteps } from "../../src/lessons/spades/learning";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import { trickWinner } from "../../src/domain/trickTakingRules";
import { legalSpadesCards } from "../../src/domain/spadesRules";
import { spadesBooksForSide, spadesPlayerSideSeats } from "../../src/domain/spadesScoring";

test("the same Spades cards require different choices before and after making the bid", () => {
  const [need, covered] = spadesBagExamples();
  expect(need.trick.hand).toEqual(covered.trick.hand);
  expect(need.trick.tableBeforeChoice).toEqual(covered.trick.tableBeforeChoice);
  for (const [step, good, wrong] of [[need, "AD", "2D"], [covered, "2D", "AD"]] as const) {
    expect(step.teaching?.guidance).toBeUndefined();
    expect(drillDecision(step, step.trick.hand.find(card => card.id === good)!).result.clean).toBe(true);
    expect(drillDecision(step, step.trick.hand.find(card => card.id === wrong)!).result.clean).toBe(false);
  }
  expect(need.contextSummaryAfterByCard!.AD.map(cell => cell.value)).toEqual(["5", "5", "0", "Not bid"]);
  expect(covered.contextSummaryAfterByCard!.AD.map(cell => cell.value)).toEqual(["5", "6", "1", "Not bid"]);
});

test("all bag exercises and companions use the same summary and live book counting", () => {
  const practice = spadesLearningSteps("bags");
  const steps = [...spadesBagExamples(), ...practice, ...practice.map(step => step.followUp!)];
  const positions = [spadesBagPositions.needBook, spadesBagPositions.covered, ...spadesBagPracticePositions, ...spadesBagPracticePositions];
  for (const [index, step] of steps.entries()) {
    const position = positions[index];
    expect(Object.values(position.tricks).reduce((total, count) => total + count, 0)).toBe(10);
    expect(step.contextSummary?.map(cell => cell.label)).toEqual(["Side bid", "Books", "Hand bags", "North nil"]);
    expect(step.trick.legalCardIds).toEqual(legalSpadesCards(step.trick.hand, step.trick.tableBeforeChoice[0].card.suit, true).map(card => card.id));
    for (const card of step.trick.hand) {
      if (!step.trick.legalCardIds.includes(card.id)) {
        expect(step.winningCardByChoice?.[card.id]).toBeUndefined();
        expect(step.contextSummaryAfterByCard?.[card.id]).toBeUndefined();
        continue;
      }
      const table = drillTableCards(step, card);
      expect(new Set([...step.trick.hand.map(card => card.id), ...step.trick.tableBeforeChoice.map(play => play.card.id)]).size).toBe(6);
      const winner = trickWinner(table, "S")!;
      const counts = { ...position.tricks, [winner.seat]: position.tricks[winner.seat] + 1 };
      const books = spadesBooksForSide(counts, position.bids, spadesPlayerSideSeats);
      expect(step.winningCardByChoice?.[card.id]).toBe(winner.card.id);
      expect(step.contextSummaryAfterByCard?.[card.id].map(cell => cell.value)).toEqual([
        String(books.bid), String(books.won), String(books.extra),
        position.bids.Tutor > 0 ? "Not bid" : counts.Tutor > 0 ? "Failed" : "Intact"
      ]);
    }
  }
  expect(practice[2].contextSummaryAfterByCard!.KH.map(cell => cell.value)).toEqual(["5", "6", "1", "Intact"]);
  expect(practice[2].contextSummaryAfterByCard!["4H"].map(cell => cell.value)).toEqual(["5", "5", "1", "Failed"]);
});
