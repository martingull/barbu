import { standardDeck } from "../../domain/deck";
import { legalCards, trickWinner } from "../../domain/trickTakingRules";
import type { TableCard } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import type { DrillStep } from "../drillDecision";
import { withWhistTrumpSummary } from "./trumpSummary";

const deck = standardDeck();
const card = (id: string) => deck.find(item => item.id === id)!;
const seats = ["Left", "Tutor", "Right"] as const;

function trumpExample(partnerWinning: boolean): DrillStep {
  const trump = "S";
  const hand = ["2S", "9S", "6D"].map(card);
  const table: TableCard[] = (partnerWinning ? ["8H", "AH", "4H"] : ["8H", "4H", "AH"])
    .map((id, index) => ({ seat: seats[index], card: card(id) }));
  const title = partnerWinning ? "Save your trump" : "Win for your side";
  const legal = legalCards(hand, table[0].card.suit);
  const step: DrillStep = {
    scenarioId: partnerWinning ? "whist-example-save-trump" : "whist-example-win-trump",
    contract: "Whist", title: "Trump wins", teaching: { stage: "worked" },
    trick: { title, trickNumber: 11, hand, legalCardIds: legal.map(choice => choice.id),
      beforeResult: partnerWinning
        ? "A new trick, same cards in your hand. North is your partner. Can your side win without spending a trump?"
        : "You and North are partners. Hearts were led, but you have none. You play last. Win for your side using as little trump as possible.",
      afterResult: "", emptyExplanation: "", tableBeforeChoice: table, tableAfterChoice: [],
      pendingBySeat: { You: "Your turn" }, playedExplanations: {}, cardOutcomes: {}, cardReasons: {} }
  };
  for (const choice of legal) {
    const winner = trickWinner([...table, { seat: "You", card: choice }], trump)!;
    const winningCard = formatCardLabel(winner.card);
    const chosenCard = formatCardLabel(choice);
    const preferred = partnerWinning ? choice.suit !== trump : choice.id === "2S";
    step.trick.cardOutcomes![choice.id] = preferred ? "good" : "risky";
    step.trick.cardReasons![choice.id] = winner.seat === "You" ? "won_clean_trick" : "void_discard";
    step.trick.playedExplanations[choice.id] = partnerWinning
      ? choice.suit === trump ? `${chosenCard} wins, but North's ace was already winning. Your side gains just one trick. Save trump by discarding instead.`
        : `North's ${winningCard} wins for your side. You keep both trumps for later.`
      : choice.suit === trump ? `${winningCard} wins for your side. ${preferred ? "Even the lowest spade beats the ace of hearts." : "The 2♠ would also win, keeping your stronger trump."}`
        : `${scoreSeatLabel(winner.seat)} wins with ${winningCard}. Discarding is legal, but trumping would win this trick for your side.`;
  }
  return withWhistTrumpSummary(step, trump);
}

export function whistTrumpExamples(): DrillStep[] {
  return [trumpExample(false), trumpExample(true)];
}
