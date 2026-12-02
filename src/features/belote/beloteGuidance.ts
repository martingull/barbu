import { beloteLearningSelection } from "../../domain/beloteLearning";
import { chooseBeloteAction } from "../../domain/belotePolicy";
import { beloteCardPoints, beloteSide, beloteTrickWinner } from "../../domain/beloteRules";
import type { BelotePosition } from "../../domain/beloteSession";
import { trickTakingSeats } from "../../domain/trickTakingScore";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { beloteSeatNames, beloteSuitNames } from "../../presentation/beloteDisplay";
import { beloteDecisionMoment, belotePreferredDecision, type BeloteDecisionMoment } from "../../domain/beloteDecisionReview";

export function beloteGuidance(position: BelotePosition, selectedId = "") {
  if (position.phase === "calling") {
    const suggestion = chooseBeloteAction({ ...position, turn: position.viewer });
    const suit = suggestion.type === "take" ? suggestion.trump : position.upcard.suit;
    const trumps = position.hand.filter(card => card.suit === suit).length;
    return { rule: `Round ${position.round}: ${position.round === 1 ? "take the face-up card's suit as trump or pass" : "choose a suit other than the turned-down suit, or pass"}. In trump, the jack and nine rank highest and are worth 20 and 14 points.`,
      tip: suggestion.type === "take"
        ? `Taking ${beloteSuitNames[suit].toLowerCase()} is the estimate: you hold ${trumps} trumps before receiving the upcard and two unknown cards. Your side must outscore the defenders; this is advice, not a guarantee.`
        : "Pass is the cautious estimate. Taking is still legal. The taker receives the upcard and two unknown cards; everyone else receives three. No one discards." };
  }
  if (!position.contract) return { rule: "Eight passes mean a new dealer and no score.", tip: "On the next deal, judge your five cards before deciding to take." };
  if (position.phase === "review" || position.phase === "complete") {
    const review = beloteGuidedReview(position);
    return { rule: review?.winning ?? "The deal is complete.", tip: review ? `${review.choice} ${review.next}` : "Count card points before settling the contract." };
  }
  const trump = position.contract.trump, trick = position.currentTrick;
  const follows = trick.length && position.hand.some(card => card.suit === trick[0].card.suit);
  const winner = beloteTrickWinner(trick, trump);
  const rule = !trick.length ? "You lead any card. Play runs anticlockwise. Highest trump wins; otherwise highest of the led suit wins."
    : follows ? trick[0].card.suit === trump ? "Follow trump and beat the highest trump if you can, even when North is winning." : `Follow ${beloteSuitNames[trick[0].card.suit].toLowerCase()}. You do not have to beat a non-trump card.`
    : winner !== undefined && beloteSide(winner) === beloteSide(position.viewer) ? "You have none of the led suit and North is winning: any card is legal, including a lower trump."
    : "You have none of the led suit and an opponent is winning. Play trump if you can, beating any trump already played if possible. With no trumps, discard.";
  const selected = beloteLearningSelection(position, selectedId);
  const action = chooseBeloteAction({ ...position, turn: position.viewer });
  const suggested = action.type === "play-card" && position.hand.find(card => card.id === action.cardId);
  if (!selected) return { rule, tip: `${suggested ? `Suggested card: ${formatCardLabel(suggested)}. ` : ""}Capture valuable cards together, not simply more tricks. A partner ahead now may still be beaten. This is advice, not a forced play.` };
  const result = selected.playerLed ? "Later cards decide the winner."
    : `${beloteSeatNames[selected.winner]} ${selected.last ? "wins" : "is ahead so far"}.${selected.last ? "" : " Later players can change that."}`;
  const partner = selected.partnerWinning && selected.last && selected.winner !== position.viewer
    ? ` North is secure: your ${selected.cardPoints} points go to your partnership.`
    : selected.partnerWinning && selected.winner === position.viewer ? " Overtaking North still earns only one partnership trick." : "";
  const comparison = beloteDecisionMoment(position.hand, trick, trump, selectedId, position.completedTricks.length + 1);
  return { rule, tip: `${formatCardLabel(selected.card)} adds ${selected.cardPoints} card points; ${selected.points} are on this trick. ${result}${partner}${comparison ? ` ${beloteDecisionCopy(comparison).summary}` : ""}` };
}

export function beloteDecisionCopy(moment: BeloteDecisionMoment) {
  const played = formatCardLabel(moment.actual.card), other = formatCardLabel(moment.alternative.card);
  const summary = `${played}: ${beloteSeatNames[moment.actual.winner]} wins ${moment.actual.points} card points. ${other}: ${beloteSeatNames[moment.alternative.winner]} would win ${moment.alternative.points}.`;
  return { action: moment.kind, title: moment.kind === "win-enough" ? "Win with enough" : moment.kind === "protect-points" ? "Protect valuable cards" : "Play with North",
    summary: `${summary} ${moment.kind === "protect-points" ? "The alternative gives away fewer points." : moment.kind === "partner" ? moment.actual.winner === 2 ? "The alternative preserves a trump while North wins." : "The alternative feeds more points to North." : beloteSide(moment.actual.winner) !== 0 ? "The alternative wins for your side." : "The lower card keeps the higher rank for later."}` };
}

export function beloteGuidedReview(position: BelotePosition, number = position.completedTricks.length) {
  const trick = position.completedTricks[number - 1];
  if (!trick || !position.contract) return null;
  const trump = position.contract.trump, player = trick.cards.find(play => play.seat === position.viewer)!;
  const lead = trick.cards[0], ownSide = beloteSide(trick.winner) === beloteSide(position.viewer);
  const bonus = number === 8 ? position.completedTricks.length === 8 && position.completedTricks.every(t => beloteSide(t.winner) === beloteSide(trick.winner)) ? 100 : 10 : 0;
  const prefix = trick.cards.slice(0, trick.cards.indexOf(player));
  const before = beloteTrickWinner(prefix, trump);
  const partner = before !== undefined && beloteSide(before) === beloteSide(position.viewer);
  const choice = `${formatCardLabel(player.card)} ${lead.seat === position.viewer ? "was your lead" : player.card.suit === lead.card.suit ? "followed suit" : player.card.suit === trump ? "was a trump" : "was a discard"} and added ${beloteCardPoints(player.card, trump)} points.${partner && lead.card.suit !== trump && player.card.suit !== lead.card.suit ? " North was ahead, so the partner exception allowed this off-suit choice." : ""}`;
  return { winning: `${beloteSeatNames[trick.winner]} wins with ${formatCardLabel(trick.cards.find(play => play.seat === trick.winner)!.card)}: ${trick.points} card points${bonus ? ` + ${bonus} last-trick bonus` : ""} for ${ownSide ? "your side" : "East + West"}.`,
    choice, next: number === 8 ? "All eight tricks are complete. Settle the contract using points, not trick count."
      : `${beloteSeatNames[trick.winner]} leads next. These are captured card points, not the final contract award.` };
}

export function beloteGuidedRecap(position: BelotePosition, decisions: BeloteDecisionMoment[] = []) {
  const valuable = position.completedTricks.reduce((best, trick, index, all) => trick.points > all[best].points ? index : best, 0);
  const preferred = belotePreferredDecision(decisions);
  return [...new Set([preferred ? preferred.number - 1 : 0, valuable, position.completedTricks.length - 1])].filter(index => index >= 0 && position.completedTricks[index]).sort((a,b) => a-b).map(index => {
    const trick = position.completedTricks[index], review = beloteGuidedReview(position, index + 1)!;
    if (preferred?.number === index + 1) {
      const copy = beloteDecisionCopy(preferred);
      return { number: index + 1, title: copy.title, summary: copy.summary, explanation: `${review.winning} ${review.choice} ${review.next}`,
        cards: trick.cards.map(play => ({ seat: trickTakingSeats[play.seat], card: play.card })) };
    }
    return { number: index + 1, title: index === 0 ? "Opening trick" : index === 7 ? "Last-trick bonus" : "Valuable cards",
      summary: review.winning, explanation: `${review.choice} ${review.next}`,
      cards: trick.cards.map(play => ({ seat: trickTakingSeats[play.seat], card: play.card })) };
  });
}

export function beloteGuidedRecommendation(position: BelotePosition, decisions: BeloteDecisionMoment[] = []) {
  const preferred = belotePreferredDecision(decisions);
  if (preferred) {
    const copy = beloteDecisionCopy(preferred);
    return { action: copy.action, summary: `Trick ${preferred.number}: ${copy.title}. Compare a fresh position.` };
  }
  if (!position.contract) return { action: "taking", summary: "Everyone passed. Practise judging trump strength from five known cards and an upcard." };
  const trump = position.contract.trump;
  if (position.completedTricks.some(trick => {
    const index = trick.cards.findIndex(play => play.seat === position.viewer);
    const before = beloteTrickWinner(trick.cards.slice(0, index), trump);
    return index > 0 && before !== undefined && beloteSide(before) === beloteSide(position.viewer) && trick.cards[index].card.suit !== trick.cards[0].card.suit;
  })) return { action: "partner", summary: "North was ahead when you played off suit. Practise when a partner's winner is secure enough to feed points." };
  if (position.completedTricks.some(trick => trick.cards.some(play => play.card.suit === trump) && trick.cards[0].seat !== position.viewer))
    return { action: "trumping", summary: "Trump appeared in a trick you followed. Practise compulsory trumping, overtrumping and the winning-partner exception." };
  if (position.announcements.length) return { action: "bonus", summary: "Belote was announced. Keep the protected bonus separate from the captured card points." };
  return { action: "scoring", summary: "Connect the points captured in tricks to the contract award. A lost deal alone does not prove a poor card choice." };
}
