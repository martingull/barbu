import { euchreDrawGoalMet } from "../../domain/euchreMiniHand";
import { euchreEffectiveSuit } from "../../domain/euchreRules";
import type { EuchreHand } from "../../domain/euchreSession";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { euchreSeatNames, euchreSuitNames } from "../../presentation/euchreDisplay";

export const euchreDrawTakeaway = "A side ace can lose to trump. With the strongest trump and the lead, you can draw defenders' trumps before playing your ace.";

export function euchreDrawMessage(hand: EuchreHand) {
  const [first, second] = hand.completedTricks;
  if (hand.phase !== "review") {
    if (!first) return "You called hearts. Win the lead with trump, then win with A♣. J♥ is the highest trump.";
    if (!hand.currentTrick.length) return "You lead again. Which card did drawing trump protect?";
    return `${euchreSeatNames[hand.currentTrick[0].seat]} led ${formatCardLabel(hand.currentTrick[0].card)}. Follow suit if you can.`;
  }
  const trick = second ?? first;
  const won = trick.cards.find(p => p.seat === trick.winner)!;
  const result = `${euchreSeatNames[won.seat]} won with ${formatCardLabel(won.card)}.`;
  if (second) return euchreDrawGoalMet(hand) ? `${result} Both defenders spent a heart on your first lead. Neither could trump A♣ on this deal.`
    : `${result} Try leading J♥ first. Then use the lead to play A♣.`;
  if (first.cards[0].card.id === "AC") return `${result} East had no clubs and could trump your ace. Now East leads.`;
  if (first.winner === 2) return `${result} Both defenders followed with hearts. You kept A♣ and the lead.`;
  return `${result} You lost the lead before you could lead A♣. J♥ would beat every other trump.`;
}

export function euchreDrawCorrection(hand: EuchreHand) {
  const led = hand.currentTrick[0];
  return led ? `You must follow ${euchreSuitNames[euchreEffectiveSuit(led.card, hand.contract!.trump)].toLowerCase()} when you can.` : "Choose a card from your hand.";
}
