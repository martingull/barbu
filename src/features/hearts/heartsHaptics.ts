import type { HeartsSession } from "../../domain/heartsSession";
import { heartsHandPerformance, heartsMatchPerformance } from "../../domain/heartsAchievements";
import type { HapticEvent, HapticFeedback } from "../hapticFeedback";

type Snapshot = { session: HeartsSession | null; selectedCardId: string };

export function heartsHapticEvent(before: Snapshot, after: Snapshot): HapticEvent | undefined {
  const previous = before.session, current = after.session;
  if (!previous || !current) return;
  if (previous.phase === "passing") {
    if (current.phase === "playing") return "play";
    if (previous.selectedPassCardIds !== current.selectedPassCardIds) return "selection";
    return;
  }
  if (current.fullHand.completedTricks.length > previous.fullHand.completedTricks.length) {
    const match = heartsMatchPerformance(current);
    const hand = heartsHandPerformance(current);
    return match ? match.firstPlace ? "success" : "play"
      : hand && (hand.clean || hand.moon || hand.moonDefended) ? "success" : "play";
  }
  if (after.selectedCardId !== before.selectedCardId && current.fullHand.legalCardIds.includes(after.selectedCardId)
    && !current.fullHandReviewTrickCount && current.fullHand.status === "in_progress") return "selection";
}

// Observe accepted state changes, not taps or renders, to avoid duplicate pulses on resume or review.
export function withHeartsHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T): T {
  const before = snapshot();
  const result = action();
  const event = heartsHapticEvent(before, snapshot());
  if (event) feedback.emit(event);
  return result;
}
