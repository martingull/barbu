import type { BeloteSession } from "../../domain/beloteSession";
import { legalBeloteCards } from "../../domain/beloteRules";
import { beloteHandPerformance, beloteMatchPerformance } from "../../domain/beloteAchievements";
import type { HapticFeedback } from "../hapticFeedback";
import { withReviewedActionLogHaptics } from "../reviewedActionLogHaptics";

type Snapshot = { session: BeloteSession | null; selectedCardId: string };
export function withBeloteHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withReviewedActionLogHaptics(feedback, snapshot, action,
    current => Boolean(beloteMatchPerformance(current)?.won ?? beloteHandPerformance(current)?.won), (current, id) => {
      const { hand } = current;
      return hand.turn === 2 && hand.phase === "playing" && !!hand.contract
        && legalBeloteCards(hand.hands[2], hand.currentTrick, hand.contract.trump, 2).some(card => card.id === id);
    });
}
