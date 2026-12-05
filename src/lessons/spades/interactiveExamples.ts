import { standardDeck } from "../../domain/deck";
import { legalSpadesCards } from "../../domain/spadesRules";
import type { TableCard } from "../../domain/types";
import type { DrillStep } from "../drillDecision";
import { spadesBagPositions, withSpadesBagSummary } from "./bagSummary";

const deck = standardDeck();
const card = (id: string) => deck.find(item => item.id === id)!;
const seats = ["Left", "Tutor", "Right"] as const;

function bagExample(bidCovered: boolean): DrillStep {
  const hand = ["2D", "AD", "7S"].map(card);
  const table: TableCard[] = ["8D", "4D", "KD"].map((id, index) => ({ seat: seats[index], card: card(id) }));
  const step: DrillStep = {
    scenarioId: bidCovered ? "spades-example-avoid-bag" : "spades-example-make-bid",
    contract: "Spades", title: "Avoid extra bags", teaching: { stage: "worked" },
    trick: { title: bidCovered ? "Avoid an extra bag" : "Make your bid", trickNumber: 11,
      hand, legalCardIds: legalSpadesCards(hand, "D", true).map(item => item.id),
      beforeResult: bidCovered ? "Same cards, but your side has already made its bid. Neither partner bid nil. Can you avoid taking an extra bag?"
        : "You play last. Neither partner bid nil. Your side bid five but has only four books. Can you win the needed trick?",
      afterResult: "", emptyExplanation: "", tableBeforeChoice: table, tableAfterChoice: [], pendingBySeat: { You: "Your turn" },
      playedExplanations: {
        AD: bidCovered ? "Your ace wins a sixth book. Your bid is already covered, so the extra trick adds a bag."
          : "Your ace wins the fifth book. Your bid of five is now covered, with no extra bag.",
        "2D": bidCovered ? "East's king wins. Your side stays on five books with no extra bag."
          : "East's king wins. Your side still needs one book to make its bid.",
        "7S": "Diamonds were led. You still hold diamonds, so you cannot play a spade."
      }, cardOutcomes: { AD: bidCovered ? "risky" : "good", "2D": bidCovered ? "good" : "risky" },
      cardReasons: { AD: "won_clean_trick", "2D": "followed_suit", "7S": "off_suit" }
    }
  };
  return withSpadesBagSummary(step, bidCovered ? spadesBagPositions.covered : spadesBagPositions.needBook);
}

export function spadesBagExamples(): DrillStep[] {
  return [bagExample(false), bagExample(true)];
}
