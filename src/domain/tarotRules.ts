import { tarotSuitRanks, type TarotCard } from "./tarotDeck";
import type { Seat, Suit } from "./types";

export type TarotPlay = { seat: Seat; card: TarotCard };
type PlayDuty = "lead" | "follow-suit" | "trump" | "overtrump" | "undertrump" | "discard";

export function tarotPlayOptions(hand: readonly TarotCard[], trick: readonly TarotPlay[]) {
  const lead = trick.find(play => play.card.kind !== "excuse")?.card;
  const led = lead?.kind === "suited" ? lead.suit : lead?.kind === "trump" ? "trump" : undefined;
  const highestTrump = trick.reduce((high, { card }) => card.kind === "trump" ? Math.max(high, card.rank) : high, 0);
  const follows = (card: TarotCard) => card.kind === "suited" && card.suit === led;
  const isTrump = (card: TarotCard) => card.kind === "trump";
  const beatsTrump = (card: TarotCard) => card.kind === "trump" && card.rank > highestTrump;

  let duty: PlayDuty = "lead";
  let eligible: (card: TarotCard) => boolean = () => true;
  if (led && hand.some(follows)) {
    duty = "follow-suit";
    eligible = follows;
  } else if (led && hand.some(isTrump)) {
    if (!highestTrump) { duty = "trump"; eligible = isTrump; }
    else if (hand.some(beatsTrump)) { duty = "overtrump"; eligible = beatsTrump; }
    else { duty = "undertrump"; eligible = isTrump; }
  } else if (led) {
    duty = "discard";
  }
  return { led, duty, highestTrump, legalCardIds: hand.filter(card => card.kind === "excuse" || eligible(card)).map(card => card.id) };
}

// Ordinary trick only: the Excuse neither sets the suit nor competes to win.
export function tarotTrickWinner(trick: readonly TarotPlay[]): TarotPlay | undefined {
  let winner: TarotPlay | undefined;
  for (const play of trick) {
    const { card } = play;
    if (card.kind === "excuse") continue;
    const best = winner?.card;
    if (!best || (card.kind === "trump" && (best.kind !== "trump" || card.rank > best.rank))
      || (card.kind === "suited" && best.kind === "suited" && card.suit === best.suit
        && tarotSuitRanks.indexOf(card.rank) > tarotSuitRanks.indexOf(best.rank))) winner = play;
  }
  return winner;
}
