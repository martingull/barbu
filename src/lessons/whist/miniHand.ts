import { whistLearningPosition, whistLearningTrick } from "../../domain/whistLearning";
import { whistReturnGoalMet } from "../../domain/whistMiniHand";
import type { CompletedHandTrick, FullHandState } from "../../domain/types";
import { formatCardLabel, partnershipSeatLabel } from "../../presentation/cardDisplay";


const suits = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };

export function whistMiniHandTrump(hand: FullHandState) {
  return `Trump: ${suits[whistLearningPosition(hand).trump]}`;
}

export function whistMiniHandPrompt(hand: FullHandState, number: number) {
  if (number === 1) return "Goal: win this trick and lead a club back to North. West still has to play.";
  const lead = hand.currentTrick[0];
  return lead ? `${partnershipSeatLabel(lead.seat)} led ${suits[lead.card.suit]}. Choose a card.`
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
  const who = partnershipSeatLabel(winner.seat);
  const result = `${who} ${you ? "win" : "wins"} with ${formatCardLabel(winner.card)}.`;
  if (number === 1) return you ? `${result} North opened clubs; now you lead.`
    : `${result} ${who} leads next, so you cannot choose the next suit.`;
  const tricks = hand.completedTricks;
  const won = tricks.filter(t => t.winner === "You" || t.winner === "Tutor").length;
  const score = `Your side: ${won} of ${tricks.length}.`;
  if (whistReturnGoalMet(tricks)) return `${score} You returned clubs. ${result}`;
  if (lead.seat === "You") return `${score} You won the lead but switched to ${suits[lead.card.suit]}. Try leading a club back.`;
  const duck = tricks[0].cards.find(play => play.seat === "You")!;
  return `${score} Your ${formatCardLabel(duck.card)} lost the first trick. Try winning with A♣ so you can return clubs.`;
}

export const whistMiniHandTakeaway = "The winner leads next. Returning your partner's suit can give their remaining cards a chance, but it doesn't guarantee a winner.";
