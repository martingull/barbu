import { whistHandPerformance, whistMatchPerformance } from "../../domain/whistAchievements";
import type { WhistSession } from "../../domain/whistSession";
import type { HapticFeedback } from "../hapticFeedback";
import { reviewedTrickHapticEvent, withHapticFeedback } from "../reviewedTrickHaptics";

type Snapshot = { session: WhistSession | null; selectedCardId: string };

export function withWhistHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => reviewedTrickHapticEvent(before, after, session =>
    whistMatchPerformance(session)?.won ?? whistHandPerformance(session)?.won ?? false), action);
}
