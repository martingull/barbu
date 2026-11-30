import { spadesLearningTrick } from "../../domain/spadesLearning";
import type { CompletedHandTrick, FullHandState } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";

export function spadesMiniHandPrompt(hand: FullHandState, number: number) {
  if (number === 1) return "Barbu is your partner and his K♦ is winning. You're out of diamonds. Do you need to spend a trump?";
  return hand.currentTrick.length ? "Choose a card." : "You're on lead. Choose a card.";
}

export function spadesMiniHandReview(trick: CompletedHandTrick, number: number) {
  const facts = spadesLearningTrick(trick);
  if (!facts) return "";
  const { winner } = facts;
  const card = formatCardLabel(winner.card);
  if (number === 1) return winner.seat === "You"
    ? `You spend ${card} to win a book your side already had. You lead next.`
    : `Barbu wins with ${card} for your side. You kept your spades, and Barbu leads next.`;
  if (winner.seat === "You") return `You win with ${card} and add a second book for your side.`;
  if (winner.seat === "Tutor") return `Barbu wins with ${card}. That's your side's second book.`;
  return `${scoreSeatLabel(winner.seat)} wins with ${card}. Your side stays at one book.`;
}

export const spadesMiniHandTakeaway = "When your partner is sure to win, you can keep a trump for later. Overtaking changes who leads next, not which side gets the book.";
