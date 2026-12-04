import { bridgeEntryGoalMet } from "../../domain/bridgeMiniHand";
import type { FullHandState, CompletedHandTrick } from "../../domain/types";
import { compassSeatLabels, formatCardLabel } from "../../presentation/cardDisplay";

export const bridgeEntryTakeaway = "An entry is a way to get on lead in the other hand. Keep it until that hand has a winner to cash.";
export const bridgeBothHandsTakeaway = "Declarer directs two hands. Each contributes exactly one card per trick and the winning hand leads next.";

export function bridgeBothHandsPrompt(hand: FullHandState, n: number) {
  const active = hand.currentPlayer === "Tutor" ? "North declarer" : "South dummy";
  return `${n === 1 && hand.currentTrick.length === 1 ? "East led; South dummy is now exposed. You direct both hands. " : ""}${active} plays. ${hand.currentTrick.length ? "Follow suit from this hand." : "Lead from this hand."} Win all three tricks together.`;
}

export function bridgeBothHandsReview(trick: CompletedHandTrick, n: number) {
  const winner = trick.cards.find(play => play.seat === trick.winner)!;
  return `${compassSeatLabels[winner.seat]} wins with ${formatCardLabel(winner.card)}. ${n === 3 ? "You directed both hands for all three tricks." : `${compassSeatLabels[winner.seat]} leads next. Both declaring hands still contribute one card per trick.`}`;
}

export function bridgeEntryPrompt(hand: FullHandState, n: number) {
  const seat = hand.currentPlayer === "Tutor" ? "North (dummy)" : "South";
  if (n === 1 && hand.currentPlayer === "Tutor")
    return "Play from North. Your goal is to force out A♣, then reach North to win a club. Which hand should win this diamond?";
  if (n === 1) return hand.currentTrick.some(p => p.card.id === "AD")
    ? "South plays. Dummy's A♦ is already winning." : "South plays. Can you win here and keep dummy's A♦ for later?";
  return hand.currentTrick.length ? `${seat} plays. Follow suit if you can.` : `${seat} leads. How will you reach the club winner?`;
}

export function bridgeEntryReview(hand: FullHandState, trick: CompletedHandTrick, n: number) {
  const won = trick.cards.find(p => p.seat === trick.winner)!;
  const result = `${compassSeatLabels[won.seat]} wins with ${formatCardLabel(won.card)}.`;
  const clubsReady = hand.completedTricks.some(t => t.cards.some(p => p.card.id === "AC"));
  if (n === 4) return bridgeEntryGoalMet(hand.completedTricks)
    ? `${result} You kept A♦ until the club ace was gone, then cashed dummy's club.`
    : `${result} Try winning the opening diamond in South, then lead a club before crossing to dummy.`;
  if (won.card.id === "AD") return `${result} ${clubsReady ? "Dummy is on lead with a winning club." : "The club ace is still out. Your way back to dummy is gone."}`;
  if (won.card.id === "AC") return `${result} Dummy's other club is high. ${hand.dummyHand?.some(c => c.id === "AD") ? "The diamond ace is still your entry." : "Dummy no longer has the diamond entry."}`;
  if (n === 1 && won.card.id === "KD") return `${result} South can attack clubs without spending dummy's entry.`;
  return result;
}
