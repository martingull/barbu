import { withHapticFeedback, type HapticFeedback } from "./hapticFeedback";

type Session = { handNumber: number; events: readonly unknown[]; hand: { phase: string } };
type Snapshot<S> = { session: S | null; selectedCardId: string };

export function withReviewedActionLogHaptics<S extends Session, T>(feedback: HapticFeedback, snapshot: () => Snapshot<S>,
  action: () => T, success: (session: S) => boolean, selectable: (session: S, id: string) => boolean) {
  return withHapticFeedback(feedback, snapshot, (before, after) => {
    const previous = before.session, current = after.session;
    if (!previous || !current || current.handNumber !== previous.handNumber || previous.hand.phase === "review") return;
    if (current.events.length > previous.events.length) return success(current) ? "success" : "play";
    if (before.selectedCardId !== after.selectedCardId && selectable(current, after.selectedCardId)) return "selection";
  }, action);
}
