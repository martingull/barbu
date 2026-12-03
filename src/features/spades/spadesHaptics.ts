import type { SpadesSession } from "../../domain/spadesSession";
import { spadesHandPerformance, spadesMatchPerformance } from "../../domain/spadesAchievements";
import { withHapticFeedback, type HapticFeedback } from "../hapticFeedback";
import { reviewedTrickHapticEvent } from "../reviewedTrickHaptics";

type Snapshot = { session: SpadesSession | null; selectedCardId: string };

export function withSpadesHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => {
    if (before.session && after.session && !before.session.playStarted) {
      if (after.session.playStarted) return "play";
      if (before.session.bids.You !== after.session.bids.You) return "selection";
      return;
    }
    return reviewedTrickHapticEvent(before, after, session => {
      const match = spadesMatchPerformance(session), hand = spadesHandPerformance(session);
      return match ? match.won : Boolean(hand && (hand.contractMade || hand.nil));
    });
  }, action);
}
