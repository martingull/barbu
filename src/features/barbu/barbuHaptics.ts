import type { DominoHandState, FullHandState } from "../../domain/types";
import { barbuHandResult } from "../../domain/barbuSession";
import { barbuContractPerformance } from "../../domain/barbuAchievements";
import { contractScoreMeta } from "../../domain/contractScoring";
import { withHapticFeedback, type HapticFeedback } from "../hapticFeedback";

type Snapshot = { hand: DominoHandState | FullHandState | null; selectedCardId: string; reviewCount: number };
export function withBarbuHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => {
    const old = before.hand, hand = after.hand;
    if (!old || !hand || old.id !== hand.id) return;
    if (hand.cardsRemaining < old.cardsRemaining) {
      if (hand.status === "complete" && barbuContractPerformance(barbuHandResult(hand)).strong) return "success";
      if ("outOrder" in hand && "outOrder" in old) return !old.outOrder.includes("You") && hand.outOrder.includes("You") ? "success" : "play";
      if (hand.contract !== "Domino" && old.contract !== "Domino") {
        const trick = hand.completedTricks.at(-1);
        const success = trick && (contractScoreMeta(hand.contract).kind === "reward" ? trick.winner === "You" : trick.penalty > 0 && trick.winner !== "You");
        return success ? "success" : "play";
      }
    }
    if (!after.reviewCount && hand.status === "in_progress" && after.selectedCardId !== before.selectedCardId &&
      hand.legalCardIds.includes(after.selectedCardId)) return "selection";
  }, action);
}
