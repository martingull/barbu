import type { HeartsSession } from "../../domain/heartsSession";
import { heartsHandPerformance, heartsMatchPerformance } from "../../domain/heartsAchievements";
import { withHapticFeedback, type HapticEvent, type HapticFeedback } from "../hapticFeedback";
import { reviewedTrickHapticEvent } from "../reviewedTrickHaptics";

type Snapshot = { session: HeartsSession | null; selectedCardId: string };

export function heartsHapticEvent(before: Snapshot, after: Snapshot): HapticEvent | undefined {
  const previous = before.session, current = after.session;
  if (!previous || !current) return;
  if (previous.phase === "passing") {
    if (current.phase === "playing") return "play";
    if (previous.selectedPassCardIds !== current.selectedPassCardIds) return "selection";
    return;
  }
  return reviewedTrickHapticEvent(before, after, session => {
    const match = heartsMatchPerformance(session);
    const hand = heartsHandPerformance(session);
    return match ? match.firstPlace : Boolean(hand && (hand.clean || hand.moon || hand.moonDefended));
  });
}

// Observe accepted state changes, not taps or renders, to avoid duplicate pulses on resume or review.
export function withHeartsHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T): T {
  return withHapticFeedback(feedback, snapshot, heartsHapticEvent, action);
}
