import { ginMiniTargetRun, type GinMiniHand } from "../../domain/ginMiniHand";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { formatRummyMeld } from "../../presentation/rummyDisplay";

const runPair = ["QS", "KS"];

export function ginMiniHandFeedback({ session: { hand }, review, turnsPlayed, startingDeadwood }: GinMiniHand) {
  const keptPair = runPair.every(id => hand.hands[0].some(card => card.id === id));
  if (!review) {
    if (turnsPlayed > 0) {
      const upcard = hand.discards.at(-1);
      return { message: hand.phase === "discard" ? "Choose a discard."
        : upcard ? `Barbu discarded ${formatCardLabel(upcard)}. Choose a draw.` : "Choose a draw." };
    }
    if (hand.phase === "draw") return { message: "Goal: build a spade run with Q♠ and the upcard K♠. Two cards aren't a run yet." };
    return { message: keptPair
      ? "Q♠ and K♠ could become a run. Can you keep both and discard another high card?"
      : "Look for cards that fit together before choosing a discard." };
  }
  const message = `You discarded ${formatCardLabel(review.discard)}. Deadwood: ${startingDeadwood} to ${review.layout.points}.`;
  if (turnsPlayed === 1) {
    const inRun = ginMiniTargetRun(hand.hands[0]);
    return { message, detail: inRun ? "Q♠ and K♠ are already in a run."
      : keptPair ? "You kept Q♠ and K♠. They still count as deadwood until a third card joins them."
      : "You didn't keep both Q♠ and K♠. Check what you can build with the next upcard." };
  }
  const spadeRun = ginMiniTargetRun(hand.hands[0]);
  return { message, detail: spadeRun
    ? `Run: ${formatRummyMeld(spadeRun)}. You kept three consecutive spades.`
    : keptPair ? "Q♠ and K♠ still need J♠. Try keeping the pair and watching Barbu's next discard."
    : "The run broke up. Try keeping Q♠ and K♠ together, even if another discard leaves the same deadwood." };
}
