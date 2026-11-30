import { spadesLearningTrick } from "../../domain/spadesLearning";
import type { CompletedHandTrick, FullHandState } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { savedTrumpGoalMet } from "../../domain/spadesMiniHand";

export function spadesMiniHandPrompt(hand: FullHandState, number: number) {
  if (number === 1) return "Barbu is your partner. His K♦ is winning. Let him take this book, then use a saved spade to win the next.";
  return hand.currentTrick.length ? "Choose a card." : "You're on lead. Choose a card.";
}

export function spadesMiniHandReview(hand: FullHandState, trick: CompletedHandTrick, number: number) {
  const facts = spadesLearningTrick(trick);
  if (!facts) return "";
  const { winner } = facts;
  const card = formatCardLabel(winner.card);
  if (number === 1) return winner.seat === "You"
    ? `You spend ${card} to win a book your side already had. You lead next.`
    : `Barbu wins with ${card} for your side. You kept your spades, and Barbu leads next.`;
  if (savedTrumpGoalMet(hand.completedTricks)) return `Two books: Barbu took the first, and your saved ${card} beat their trump on the second.`;
  const books = winner.seat === "You" || winner.seat === "Tutor" ? "Two books" : "One book";
  return hand.completedTricks[0].winner === "You"
    ? `${books}, but your first spade overtook Barbu's winner. Try discarding on his K♦.`
    : `One book. You saved your spades, but their ${card} beat Barbu's ace. Try a higher spade on the second trick.`;
}

export const spadesMiniHandTakeaway = "When your partner is sure to win, you can keep a trump for later. Overtaking changes who leads next, not which side gets the book.";
