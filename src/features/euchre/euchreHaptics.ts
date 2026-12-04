import type { EuchreSession } from "../../domain/euchreSession";
import { legalEuchreCards } from "../../domain/euchreRules";
import { euchreHandPerformance, euchreMatchPerformance } from "../../domain/euchreAchievements";
import type { HapticFeedback } from "../hapticFeedback";
import { withReviewedActionLogHaptics } from "../reviewedActionLogHaptics";

type Snapshot = { session: EuchreSession | null; selectedCardId: string };
export function withEuchreHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withReviewedActionLogHaptics(feedback, snapshot, action,
    current => Boolean(euchreMatchPerformance(current)?.won ?? euchreHandPerformance(current)?.won), (current, id) => {
    const { hand } = current;
    const selectable = hand.phase === "discard" ? hand.hands[2] : hand.phase === "playing" && hand.contract
      ? legalEuchreCards(hand.hands[2], hand.currentTrick, hand.contract.trump) : [];
    return hand.turn === 2 && selectable.some(card => card.id === id);
  });
}
