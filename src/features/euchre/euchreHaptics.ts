import type { EuchreSession } from "../../domain/euchreSession";
import { legalEuchreCards } from "../../domain/euchreRules";
import { euchreHandPerformance, euchreMatchPerformance } from "../../domain/euchreAchievements";
import { withHapticFeedback, type HapticFeedback } from "../hapticFeedback";

type Snapshot = { session: EuchreSession | null; selectedCardId: string };
export function withEuchreHaptics<T>(feedback: HapticFeedback, snapshot: () => Snapshot, action: () => T) {
  return withHapticFeedback(feedback, snapshot, (before, after) => {
    const previous = before.session, current = after.session;
    if (!previous || !current || current.handNumber !== previous.handNumber || previous.hand.phase === "review") return;
    if (current.events.length > previous.events.length) {
      return (euchreMatchPerformance(current)?.won ?? euchreHandPerformance(current)?.won) ? "success" : "play";
    }
    const { hand } = current;
    const selectable = hand.phase === "discard" ? hand.hands[2] : hand.phase === "playing" && hand.contract
      ? legalEuchreCards(hand.hands[2], hand.currentTrick, hand.contract.trump) : [];
    if (hand.turn === 2 && after.selectedCardId !== before.selectedCardId && selectable.some(card => card.id === after.selectedCardId)) return "selection";
  }, action);
}
