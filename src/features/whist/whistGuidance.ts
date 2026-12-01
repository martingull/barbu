import { trickWinner } from "../../domain/trickTakingRules";
import { whistLearningScore, whistLearningTrick, whistLearningRecommendation, type WhistLearningPosition, type whistMissedLastSeatWin } from "../../domain/whistLearning";
import { trickLearningSelection } from "../../domain/trickTakingLearning";
import type { CompletedHandTrick, Suit } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import type { GuidedLessonSuggestion } from "../../presentation/guidedLearning";
import { whistGuidedFollowUpAction } from "../../lessons/whist/learning";

const suitName = (suit: Suit) => ({ C: "clubs", D: "diamonds", H: "hearts", S: "spades" })[suit];
const pointsLabel = (points: number) => `${points} ${points === 1 ? "point" : "points"}`;

export function whistGuidance(position: WhistLearningPosition, selectedId = "") {
  const { currentTrick: trick, playerHand: hand, completedTricks: history, trump } = position;
  const led = trick[0]?.card.suit;
  const winner = trickWinner(trick, trump);
  let rule = !led ? "You lead. Any card is legal, including trump; the trick winner leads next."
    : hand.some(card => card.suit === led) ? `You must follow ${suitName(led)}, the led suit.`
    : `You have no ${suitName(led)}. Any card is legal. You may play a trump, but you do not have to play or beat one.`;
  if (!history.length) {
    const turned = position.whistTurnedTrump;
    rule = `${rule} ${turned ? `The dealer's last card, ${formatCardLabel(turned)}, set` : "This hand uses"} ${suitName(trump)} as trump. The highest trump wins; without trump, the highest card in the first suit wins.`;
  }
  const partnerLead = [...history].reverse().find(trick => trick.cards[0]?.seat === "Tutor")?.cards[0].card.suit;
  let tip = !led ? partnerLead && hand.some(card => card.suit === partnerLead)
    ? `Barbu previously led ${suitName(partnerLead)}. Consider returning it, unless shown voids or exhausted winners suggest another plan.`
    : "Try a low card from a long non-trump suit, or the highest of consecutive high cards such as K-Q-J. Leading trump is legal, but should serve a plan."
    : winner?.seat === "Tutor" ? "Barbu is currently winning for your side. Consider saving strength; any player still to act could change the winner."
    : trick.length === 2 ? "As third to play, consider a high card to support your partner. One player still to act could beat the card you choose."
    : trick.length === 3 ? "You play last. Use the lowest winning card if you can take the trick for your side; otherwise preserve useful cards."
    : "Second hand often plays low, leaving partner a chance. This is a guideline, not a rule or a guaranteed winner.";
  const selection = trickLearningSelection(position, selectedId, trump);
  if (selection) {
    const { card, winner: next, previousWinner, last, playerLed, trumped } = selection;
    const label = formatCardLabel(card);
    tip = playerLed ? `${label} leads ${suitName(card.suit)}. Keep later winners in mind; this lead alone cannot guarantee a trick.`
      : previousWinner?.seat === "Tutor" && next.seat === "You"
      ? `${label} overtakes Barbu's ${formatCardLabel(previousWinner.card)}.${card.suit === trump && previousWinner.card.suit !== trump ? " It wins with trump." : ""} Your partnership ${last ? "would still take this trick" : "stays ahead so far"}; consider whether saving that strength would help later.`
      : next.seat === "Tutor" ? `${label} leaves Barbu's ${formatCardLabel(next.card)} ahead for your side, preserving the partnership's current winner.`
      : next.seat === "You" ? `${label} ${trumped ? "wins with trump" : "beats the led-suit cards"} shown. ${last ? "Your side would take this trick." : "Your side would be ahead so far."}`
      : `${label} does not beat ${scoreSeatLabel(next.seat)}'s ${formatCardLabel(next.card)}. ${last ? "The opponents would take this trick." : "The opponents would still be ahead."}`;
    if (!last && !playerLed) tip += " Players still to act may change the winner.";
  }
  const { tricks, points } = whistLearningScore(history);
  tip += points.playerSide > 0 ? ` Your ${tricks.playerSide} tricks currently mean ${pointsLabel(points.playerSide)} above six.`
    : ` Your side has ${tricks.playerSide} tricks; seven earns the first point.`;
  return { rule, tip };
}

export function whistGuidedReview(tricks: CompletedHandTrick[], trump: Suit) {
  const last = tricks.at(-1);
  const facts = last && whistLearningTrick(last, trump);
  if (!facts) return null;
  const { winner, lead, player, trumped } = facts;
  const score = whistLearningScore(tricks);
  return {
    winning: `${scoreSeatLabel(winner.seat)} wins with ${formatCardLabel(winner.card)}, the highest ${trumped ? `trump (${suitName(trump)})` : `card of the led suit (${suitName(lead.card.suit)})`}.`,
    scoring: `You + Barbu: ${score.tricks.playerSide} tricks, ${pointsLabel(score.points.playerSide)} above six. Left + Right: ${score.tricks.opponentSide} tricks, ${pointsLabel(score.points.opponentSide)}.`,
    choice: player ? `You ${lead.seat === "You" ? "led" : player.card.suit === lead.card.suit ? "followed suit with" : "were void and played"} ${formatCardLabel(player.card)}. ${winner.seat === "You"
      ? "Your card secured a trick for the partnership." : winner.seat === "Tutor"
      ? "Barbu kept the trick for your side; you did not need to win it personally."
      : "The opponents took this trick; that result alone does not show a better legal card was available."}` : "",
    next: tricks.length === 13 ? "All 13 tricks are complete. Only tricks above six score; honours are not scored here."
      : `${scoreSeatLabel(winner.seat)} ${winner.seat === "You" ? "lead" : "leads"} next.`
  };
}

export function whistGuidedRecommendation(tricks: CompletedHandTrick[], trump: Suit, example?: ReturnType<typeof whistMissedLastSeatWin>): GuidedLessonSuggestion {
  if (example) return {
    action: "follow",
    followUp: whistGuidedFollowUpAction,
    summary: `On trick ${example.trickNumber}, your ${formatCardLabel(example.played)} left ${scoreSeatLabel(example.winner.seat)} winning. ${formatCardLabel(example.alternative)} would have won this trick for your side.`
  };
  const action = whistLearningRecommendation(tricks, trump);
  const summary = action === "follow" ? "You overtook a card Barbu was winning with. Explore following suit while supporting partner; overtaking can be useful, so it is not automatically an error."
    : action === "trump" ? "Trump decided a trick in this hand. Compare following suit, trumping and discarding in a short exercise."
    : "Connect your partnership's tricks to points: the first six form the book, and each extra trick scores one point.";
  return { action, summary };
}
