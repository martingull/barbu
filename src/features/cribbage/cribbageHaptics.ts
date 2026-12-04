import { cribbageComplete, cribbageScores, type CribbageSession } from "../../domain/cribbage";
import { withHapticFeedback, type HapticFeedback } from "../hapticFeedback";

type Snapshot = { session: CribbageSession | null; selectedCardId: string; discards: readonly string[] };
export function withCribbageHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => {
    if (!before.session || !after.session) return;
    const { session } = after;
    if (session.events.length > before.session.events.length) {
      if (cribbageComplete(session) && !cribbageComplete(before.session) && session.game.scores[session.player] >= 121) return "success";
      if (cribbageScores(session)[0] > cribbageScores(before.session)[0]) return "success";
      if (session.events[before.session.events.length].type !== "continue") return "play";
      return;
    }
    if (before.selectedCardId !== after.selectedCardId || before.discards.join(",") !== after.discards.join(",")) return "selection";
  }, action);
}
