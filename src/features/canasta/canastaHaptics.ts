import type { CanastaSession } from "../../domain/canastaSession";
import { completedCanastas } from "../../domain/canastaRules";
import { canastaHandPerformance, canastaMatchPerformance } from "../../domain/canastaAchievements";
import { withHapticFeedback, type HapticFeedback } from "../hapticFeedback";

export function withCanastaHaptics<T>(feedback: HapticFeedback, snapshot: () => CanastaSession | null, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => {
    if (!before || !after || before.handNumber !== after.handNumber || after.events.length <= before.events.length) return;
    const completed = completedCanastas(after.hand.sides[0]) > completedCanastas(before.hand.sides[0]);
    return completed || (canastaMatchPerformance(after)?.won ?? canastaHandPerformance(after)?.won) ? "success" : "play";
  }, action);
}
