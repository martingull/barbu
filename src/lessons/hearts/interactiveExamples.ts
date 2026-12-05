import { standardDeck } from "../../domain/deck";
import { heartsLearningDecision } from "../../domain/heartsLearning";
import type { TableCard } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import type { DrillStep } from "../drillDecision";

const deck = standardDeck();
const card = (id: string) => deck.find(item => item.id === id)!;
const seats = ["Left", "Tutor", "Right"] as const;

function queenExample(safe: boolean): DrillStep {
  const hand = ["4S", "QS", "7H"].map(card);
  const table: TableCard[] = [safe ? "AS" : "9S", "8S", "JS"].map((id, index) => ({ seat: seats[index], card: card(id) }));
  const title = safe ? "Escape the queen" : "Know when to keep the queen";
  const step: DrillStep = {
    scenarioId: safe ? "hearts-example-queen-escape" : "hearts-example-queen-hold",
    contract: "Hearts", title: "Queen of Spades",
    teaching: { stage: "worked" },
    contextSummary: [{ label: "Trick winner", value: "?" }, { label: "Your points", value: "?" }, { label: "Trick points", value: "?" }],
    contextSummaryAfterByCard: {}, winningCardByChoice: {},
    trick: { title, trickNumber: 11,
      beforeResult: safe ? "You play last. Q♠ costs 13 points to the winner. Can you give it away without winning?"
        : "A new trick, the same choice. Can you give away Q♠ without taking its 13 points this time?",
      afterResult: "", emptyExplanation: "", hand, legalCardIds: [], tableBeforeChoice: table, tableAfterChoice: [],
      pendingBySeat: { You: "Your turn" }, playedExplanations: {}, cardOutcomes: {}, cardReasons: {} }
  };
  for (const choice of hand) {
    const result = heartsLearningDecision(table, hand, choice);
    if (!result.legal) {
      step.trick.playedExplanations[choice.id] = "Spades were led. You still hold spades, so you cannot discard a heart.";
      step.trick.cardReasons![choice.id] = "off_suit";
      continue;
    }
    step.trick.legalCardIds.push(choice.id);
    const ownPoints = result.winner.seat === "You" ? result.points : 0;
    const correct = choice.id === (safe ? "QS" : "4S");
    const winner = scoreSeatLabel(result.winner.seat);
    step.trick.cardOutcomes![choice.id] = correct ? "good" : ownPoints ? "penalty" : "risky";
    step.trick.cardReasons![choice.id] = ownPoints ? "captured_penalty" : "avoided_penalty";
    step.winningCardByChoice![choice.id] = result.winner.card.id;
    step.contextSummaryAfterByCard![choice.id] = [
      { label: "Trick winner", value: winner }, { label: "Your points", value: String(ownPoints) }, { label: "Trick points", value: String(result.points) }
    ];
    const winningCard = formatCardLabel(result.winner.card);
    step.trick.playedExplanations[choice.id] = ownPoints
      ? `Your ${winningCard} wins. You take all 13 points. Playing the lower spade here would have kept you safe.`
      : choice.id === "QS" ? `${winningCard} wins. ${winner} takes 13 points and the queen is gone from your hand.`
      : safe ? `${winningCard} wins a clean trick, but you still hold Q♠. Playing the queen here would have removed it safely.`
      : `${winningCard} wins a clean trick. You keep Q♠ instead of taking its 13 points yourself.`;
  }
  return step;
}

export function heartsQueenExamples(): DrillStep[] {
  return [queenExample(true), queenExample(false)];
}
