import type { GinMiniHand } from "../../domain/ginMiniHand";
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
    if (hand.phase === "draw") return { message: "Q♠ and the upcard K♠ are neighbours. Two cards aren't a run yet." };
    return { message: keptPair
      ? "Q♠ and K♠ could become a run. Can you keep both and discard another high card?"
      : "Look for cards that fit together before choosing a discard." };
  }
  const message = `You discarded ${formatCardLabel(review.discard)}. Deadwood: ${startingDeadwood} to ${review.layout.points}.`;
  if (turnsPlayed === 1) {
    const inRun = review.layout.melds.some(meld => meld.kind === "run" && runPair.every(id => meld.cards.some(card => card.id === id)));
    return { message, detail: inRun ? "Q♠ and K♠ are already in a run."
      : keptPair ? "You kept Q♠ and K♠. They still count as deadwood until a third card joins them."
      : "You didn't keep both Q♠ and K♠. Check what you can build with the next upcard." };
  }
  const spadeRun = review.layout.melds.find(meld => meld.kind === "run" && runPair.every(id => meld.cards.some(card => card.id === id)));
  return { message, detail: spadeRun
    ? `Run: ${formatRummyMeld(spadeRun)}. Those cards don't count as deadwood.`
    : "Q♠ and K♠ aren't part of a completed run together in the hand you kept." };
}
