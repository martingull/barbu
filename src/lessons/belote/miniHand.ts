import { beloteCardPoints } from "../../domain/beloteRules";
import type { BeloteHand } from "../../domain/beloteSession";
import { formatCardLabel } from "../../presentation/cardDisplay";

export const beloteTensTakeaway = "Before you play a ten, check who will collect its ten points.";

export function beloteTensMessage(hand: BeloteHand) {
  const [first, second] = hand.completedTricks;
  if (hand.phase !== "review") return first
    ? "North led A♣, but West trumped it. You must follow clubs. Which club gives away fewer points?"
    : "You play last. North's A♠ is winning. Which spade gives your partnership more points?";
  const trick = second ?? first;
  const card = trick.cards.find(play => play.seat === 2)!.card;
  const points = beloteCardPoints(card, hand.contract!.trump);
  if (!second) return points === 10
    ? `North won ${trick.points} points, including ten from your 10♠.`
    : `North won with the ace, but your 7♠ added no points. The 10♠ was safe here.`;
  if (points) return "West's trump beat North's ace and took your ten too. Follow with 8♣ to give away no extra points.";
  return first.cards.some(p => p.card.id === "10S")
    ? `West won, but ${formatCardLabel(card)} added no points. Your 10♣ stays in hand.`
    : "You saved the club ten. Try again and bank the spade ten when North is sure to win.";
}
