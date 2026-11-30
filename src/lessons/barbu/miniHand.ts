import type { CompletedHandTrick, FullHandState } from "../../domain/types";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import { formatCardLabel } from "../../presentation/cardDisplay";

export const barbuMiniTakeaway = "In No Last Two, trick 11 is still free. Use it to shed a winner while keeping a low exit for trick 12.";

export function barbuMiniPrompt(hand: FullHandState, number: number) {
  if (number === 1) return "Trick 11 costs nothing. Your goal: lose trick 12. Which ace can you shed while keeping both diamonds?";
  const lead = hand.currentTrick[0];
  return lead ? `Trick 12: ${scoreSeatLabel(lead.seat)} led ${formatCardLabel(lead.card)}. Choose your card.`
    : "Trick 12: you lead. The winner loses 10 points.";
}

export function barbuMiniReview(trick: CompletedHandTrick, number: number) {
  if (trick.winner === "Unknown") return "";
  const winner = scoreSeatLabel(trick.winner);
  const you = trick.winner === "You";
  if (number === 1) return `${winner} ${you ? "win" : "wins"} trick 11 for no penalty. ${winner} ${you ? "lead" : "leads"} next.`;
  return you ? "You took trick 12 and lost 10 points. Try shedding A♥ on trick 11, then leading your low diamond."
    : `${winner} took trick 12 and lost 10 points. Your low diamond kept you out of the penalty.`;
}
