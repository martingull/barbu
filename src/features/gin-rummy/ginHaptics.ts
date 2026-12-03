import type { GinSession } from "../../domain/ginRummySession";
import { ginMatchPerformance, ginHandPerformance } from "../../domain/ginAchievements";
import { withHapticFeedback, type HapticFeedback } from "../hapticFeedback";

type Snapshot = { session: GinSession | null; selectedCardId: string };

export function withGinHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => {
    const previous = before.session, current = after.session;
    if (!previous || !current || previous.handNumber !== current.handNumber) return;
    if (current.events.length > previous.events.length) {
      return (ginMatchPerformance(current)?.won ?? ginHandPerformance(current)?.won) ? "success" : "play";
    }
    if (after.selectedCardId !== before.selectedCardId && current.hand.phase !== "complete" && current.hand.turn === 0
      && current.hand.hands[0].some(card => card.id === after.selectedCardId) && after.selectedCardId !== current.hand.blockedDiscard) return "selection";
  }, action);
}
