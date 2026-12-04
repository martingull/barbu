import type { BridgeSession } from "../../domain/bridgeSession";
import { bridgeBoardPerformance } from "../../domain/bridgeAchievements";
import { withHapticFeedback, type HapticFeedback } from "../hapticFeedback";
import { reviewedTrickHapticEvent } from "../reviewedTrickHaptics";
import { bridgeActivePlay } from "../../domain/bridgeControl";

type Snapshot = { session: BridgeSession | null; selectedCardId: string };
export function withBridgeHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => {
    const previous = before.session, current = after.session;
    if (!previous || !current) return;
    if (previous.view === "bridgeAuction") {
      if (current.view === "fullHand" || current.auctionCalls.length > previous.auctionCalls.length) return "play";
      if (previous.selectedCall !== current.selectedCall) return "selection";
      return;
    }
    const event = reviewedTrickHapticEvent(before, after, session => Boolean(bridgeBoardPerformance(session)?.success));
    // Bridge may accept a card from the dummy without completing the trick.
    if (event) return event;
    if (current.fullHand.cardsRemaining < previous.fullHand.cardsRemaining) return "play";
    if (after.selectedCardId !== before.selectedCardId && bridgeActivePlay(current.fullHand).legalCardIds.includes(after.selectedCardId)) return "selection";
  }, action);
}
