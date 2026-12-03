import type { FullHandState } from "../domain/types";
import type { HapticEvent, HapticFeedback } from "./hapticFeedback";

type ReviewedSession = { fullHand: FullHandState; fullHandReviewTrickCount: number };
type Snapshot<S> = { session: S | null; selectedCardId: string };

export function reviewedTrickHapticEvent<S extends ReviewedSession>(before: Snapshot<S>, after: Snapshot<S>, success: (session: S) => boolean): HapticEvent | undefined {
  const previous = before.session, current = after.session;
  if (!previous || !current || previous.fullHand.id !== current.fullHand.id) return;
  if (current.fullHand.completedTricks.length > previous.fullHand.completedTricks.length) return success(current) ? "success" : "play";
  if (after.selectedCardId !== before.selectedCardId && current.fullHand.legalCardIds.includes(after.selectedCardId)
    && !current.fullHandReviewTrickCount && current.fullHand.status === "in_progress") return "selection";
}

export function withHapticFeedback<S, T>(feedback: HapticFeedback, snapshot: () => S, eventFor: (before: S, after: S) => HapticEvent | undefined, action: () => T): T {
  const before = snapshot();
  const result = action();
  const event = eventFor(before, snapshot());
  if (event) feedback.emit(event);
  return result;
}
