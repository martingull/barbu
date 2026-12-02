import { isTarotOudler, tarotSuitRanks, type TarotCard } from "../../domain/tarotDeck";
import { tarotPlayOptions } from "../../domain/tarotRules";
import { tarotCaptureTotals, tarotSide } from "../../domain/tarotScoring";
import { tarotPendingHandful, type TarotHand } from "../../domain/tarotSession";
import { displaySuitOrder } from "../../presentation/cardOrdering";
import { compassSeatLabels, suitSymbol } from "../../presentation/cardDisplay";
import { tarotCardLabel } from "../../presentation/tarotCardArt";

export const sortTarotHand = (cards: readonly TarotCard[]) => [...cards].sort((a, b) => {
  const group = (card: TarotCard) => card.kind === "trump" ? 0 : card.kind === "excuse" ? 1 : 2 + displaySuitOrder[card.suit];
  return group(a) - group(b) || (a.kind === "trump" && b.kind === "trump" ? a.rank - b.rank
    : a.kind === "suited" && b.kind === "suited" ? tarotSuitRanks.indexOf(a.rank) - tarotSuitRanks.indexOf(b.rank) : 0);
});
export const signedTarotScore = (score: number) => score > 0 ? `+${score}` : String(score);
export const tarotHandStrength = (hand: readonly TarotCard[]) => ({
  trumps: hand.filter(card => card.kind === "trump").length, bouts: hand.filter(isTarotOudler).length
});

export function tarotTurnMessage(hand: TarotHand) {
  if (tarotPendingHandful(hand)) return "You can show a poignée (handful) before your first card. It earns bonus points for the winning side.";
  if (hand.phase === "review" && hand.contract) {
    const trick = hand.completedTricks.at(-1)!;
    const winner = trick.cards.find(play => play.seat === trick.winner)!;
    const excuse = trick.cards.find(play => play.card.kind === "excuse");
    const side = tarotSide(trick.winner, hand.contract.taker) === "taker" ? "Taker" : "Defense";
    const history = hand.completedTricks.slice(0, -1);
    const was = tarotCaptureTotals(history, hand.contract.taker), now = tarotCaptureTotals(hand.completedTricks, hand.contract.taker);
    const delta = (now.taker.halfPoints - was.taker.halfPoints) / 2;
    const excuseNote = excuse ? hand.completedTricks.length === 18
      ? winner.card.kind === "excuse" ? " The Excuse wins the sweep."
        : tarotSide(excuse.seat, hand.contract.taker) === tarotSide(trick.winner, hand.contract.taker) && history.every(prior => tarotSide(prior.winner, hand.contract!.taker) === tarotSide(excuse.seat, hand.contract!.taker))
          ? " The Excuse stays with the sweeping side." : " The last-trick Excuse changes sides."
      : tarotSide(excuse.seat, hand.contract.taker) !== tarotSide(trick.winner, hand.contract.taker)
        ? " The Excuse stays with its owner's side; half a point compensates the winners." : " The Excuse stays with its owner's side." : "";
    return `${compassSeatLabels[trick.winner]} wins with ${tarotCardLabel(winner.card)}. ${side} wins the trick; taker gains ${delta} card points.${excuseNote}`;
  }
  if (hand.phase !== "playing") return "";
  const rules = tarotPlayOptions(hand.hands.You, hand.currentTrick);
  const suit = rules.led && rules.led !== "trump" ? suitSymbol(rules.led) : "";
  return ({
    lead: "Choose a card to lead.",
    "follow-suit": `Follow ${suit} if you can.`,
    trump: `You have no ${suit}. You must trump.`,
    overtrump: `Play a trump higher than ${rules.highestTrump}, even over a fellow defender.`,
    undertrump: `You cannot beat trump ${rules.highestTrump}. Play any numbered trump.`,
    discard: "You cannot follow suit or trump. You may discard any card."
  })[rules.duty] + (hand.hands.You.some(card => card.kind === "excuse") ? " The Excuse is also legal." : "");
}
