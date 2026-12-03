import { whistHandPerformance, whistMatchPerformance } from "../../domain/whistAchievements";
import type { WhistSession } from "../../domain/whistSession";
import { withHapticFeedback, type HapticFeedback } from "../hapticFeedback";
import { reviewedTrickHapticEvent } from "../reviewedTrickHaptics";

type Snapshot = { session: WhistSession | null; selectedCardId: string };

export function withWhistHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => reviewedTrickHapticEvent(before, after, session =>
    whistMatchPerformance(session)?.won ?? whistHandPerformance(session)?.won ?? false), action);
}
