import type { CompletedHandTrick, FullHandState, Suit } from "../../domain/types";
import { voidDiscard, type HeartsMiniHand, type HeartsMiniHandId } from "../../domain/heartsMiniHand";
import { heartsLearningTrick } from "../../domain/heartsLearning";
import { heartsPoints } from "../../domain/heartsRules";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { formatPointCount, scoreSeatLabel } from "../../presentation/scorePresentation";

const suits: Record<Suit, string> = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };

export function heartsMiniHandPrompt(id: HeartsMiniHandId, hand: FullHandState, number: number) {
  if (id === "first-tricks") {
    if (number === 1) return "The cards are already dealt. Clubs were led, so play one of the highlighted clubs.";
    if (number === 2) return "The Q♠ is on the table. Can you stay under the highest diamond?";
  } else {
    if (number === 1) return "You have no clubs left. Any discard is legal. Your goal: get rid of the 13-point queen while she can't win.";
    if (number === 2) return hand.playerHand.some(card => card.id === "QS")
      ? "Spades were led. If you play Q♠ now, could it win?"
      : "Spades were led. Now that Q♠ is gone, a spade winner can't take its 13 points.";
  }
  return hand.currentTrick.length ? "Choose a card." : "You're on lead. Choose a card.";
}

export function heartsMiniHandCorrection(hand: FullHandState) {
  const lead = hand.currentTrick[0]?.card.suit;
  return lead && hand.playerHand.some(card => card.suit === lead) ? `You have ${suits[lead]}, so you must follow suit.`
    : "Hearts haven't been broken. Lead another suit.";
}

export function heartsVoidRecap(session: HeartsMiniHand) {
  const discard = voidDiscard(session);
  if (!discard) return "";
  const tricks = session.fullHand.completedTricks.slice(session.priorTricks);
  const points = tricks.reduce((sum, trick) => sum + (trick.winner === "You" ? trick.penalty : 0), 0);
  const score = `You took ${formatPointCount(points)} in three tricks.`;
  return discard.id === "QS" ? `${score} You discarded Q♠ on clubs, so it couldn't win.`
    : `${score} Your ${formatCardLabel(discard)} was legal but left Q♠ in hand. Try discarding Q♠ on clubs.`;
}

export function heartsMiniHandReview(id: HeartsMiniHandId, trick: CompletedHandTrick, number: number) {
  const facts = heartsLearningTrick(trick);
  if (!facts) return "";
  const { winner, player, points, queen, lead } = facts;
  const who = winner.seat === "You" ? "You win" : `${scoreSeatLabel(winner.seat)} wins`;
  const card = formatCardLabel(winner.card);
  if (id === "use-void" && number === 1) {
    if (player.card.id === "QS") return `Your Q♠ couldn't win off-suit, so ${scoreSeatLabel(winner.seat)} takes its 13 points.`;
    if (heartsPoints(player.card)) return `Your ${formatCardLabel(player.card)} gives ${scoreSeatLabel(winner.seat)} 1 penalty point, but you still hold Q♠.`;
    return `${formatCardLabel(player.card)} couldn't win off-suit, but you still hold Q♠.`;
  }
  if (id === "first-tricks" && number === 1) return `${who} with ${card}, the highest club; the opening trick carries no penalty points.`;
  if (queen && points === 13) return `${who} with ${card} and take${winner.seat === "You" ? "" : "s"} the Q♠'s 13 penalty points.`;
  const penalty = points ? formatPointCount(points) + (queen ? " from hearts and Q♠" : " from hearts") : "no penalty points";
  return `${who} with ${card}, the highest card in ${suits[lead.card.suit]}, and take${winner.seat === "You" ? "" : "s"} ${penalty}.`;
}
