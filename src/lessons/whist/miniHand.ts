import { whistLearningPosition, whistLearningTrick } from "../../domain/whistLearning";
import type { CompletedHandTrick, FullHandState } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";

const suits = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };

export function whistMiniHandTrump(hand: FullHandState) {
  return `Trump: ${suits[whistLearningPosition(hand).trump]}`;
}

export function whistMiniHandPrompt(hand: FullHandState, number: number) {
  if (number === 1) return "Barbu led clubs. Follow suit, and decide how high to play with Left still to come.";
  const lead = hand.currentTrick[0];
  return lead ? `${scoreSeatLabel(lead.seat)} led ${suits[lead.card.suit]}. Choose a card.`
    : "You lead. You can play any card.";
}

export function whistMiniHandCorrection(hand: FullHandState) {
  const lead = hand.currentTrick[0]?.card.suit;
  return lead ? `You have ${suits[lead]}, so you must follow suit.` : hand.prompt;
}

export function whistMiniHandReview(hand: FullHandState, trick: CompletedHandTrick, number: number) {
  const facts = whistLearningTrick(trick, whistLearningPosition(hand).trump);
  if (!facts) return "";
  const { winner, lead } = facts;
  const you = winner.seat === "You";
  const who = scoreSeatLabel(winner.seat);
  const result = `${who} ${you ? "win" : "wins"} with ${formatCardLabel(winner.card)}.`;
  if (number === 1) return you ? `${result} Barbu opened clubs; now you lead.`
    : `${result} ${who} leads next, so you cannot choose the next suit.`;
  if (lead.seat !== "You") return result;
  return `You ${lead.card.suit === hand.completedTricks[0]?.cards[0]?.card.suit ? "returned" : "switched to"} ${suits[lead.card.suit]}. ${result}`;
}

export const whistMiniHandTakeaway = "The winner leads next. Returning your partner's suit can give their remaining cards a chance, but it doesn't guarantee a winner.";
