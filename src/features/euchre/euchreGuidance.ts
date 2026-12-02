import { euchreCallLearning, euchreDiscardLearning, euchreLearningSelection, euchreLearningRecommendation } from "../../domain/euchreLearning";
import { euchreEffectiveSuit, euchrePartner, euchreSide, isLeftBower, scoreEuchreHand } from "../../domain/euchreRules";
import type { EuchrePosition } from "../../domain/euchreSession";
import type { Suit } from "../../domain/types";
import { formatCardLabel, suitSymbol } from "../../presentation/cardDisplay";
import { euchreSeatNames, euchreSuitNames } from "../../presentation/euchreDisplay";
import { euchreRecap, euchreTrickFeedback } from "./euchrePresentation";
import { euchreDecisionMoment, euchrePreferredDecision, type EuchreDecisionMoment } from "../../domain/euchreDecisionReview";
import { trickTakingSeats } from "../../domain/trickTakingScore";

function partnershipGoal(position: EuchrePosition) {
  const makerSide = euchreSide(position.contract!.maker);
  const makers = position.completedTricks.filter(trick => euchreSide(trick.winner) === makerSide).length;
  const defenders = position.completedTricks.length - makers;
  return makerSide === euchreSide(position.viewer)
    ? makers >= 3 ? `Your call is made with ${makers} tricks. ${defenders ? "Play out the remaining tricks." : "A five-trick sweep is still possible."}`
      : `Your side needs ${3 - makers} more ${3 - makers === 1 ? "trick" : "tricks"} to make its call.`
    : defenders >= 3 ? "Your side has euchred the makers and earned two points."
      : makers >= 3 ? "The makers have made their call. Further defensive tricks can prevent a sweep."
      : `Your side needs ${3 - defenders} more ${3 - defenders === 1 ? "trick" : "tricks"} to euchre the makers.`;
}

export function euchreGuidance(position: EuchrePosition, selectedId = "", selectedTrump: Suit = position.upcard.suit, alone = false) {
  if (position.phase === "calling") {
    const call = euchreCallLearning(position, selectedTrump, alone);
    const rule = position.round === 1 ? "Accept the face-up card's suit or pass. If accepted, the dealer takes that card and discards."
      : "The first suit was turned down. Call a different suit as trump or pass.";
    if (!call) return { rule, tip: "Choose an available suit or pass." };
    const estimate = call.recommended === null ? "The conservative estimate is Pass; calling is legal, not compulsory."
      : call.recommended !== selectedTrump ? `The estimate favours ${suitSymbol(call.recommended)} instead; this is advice, not a forced call.`
      : "This suit matches the conservative estimate; three tricks are not guaranteed.";
    const lone = alone ? `Going alone leaves ${euchreSeatNames[euchrePartner(position.viewer)]} out. A sweep earns ${scoreEuchreHand({ maker: position.viewer, trump: selectedTrump, alone }, 5).points}; three or four tricks still earn one.${call.recommendedAlone ? "" : " The estimate does not recommend going alone."}`
      : `${euchreSeatNames[euchrePartner(position.viewer)]} can help when you play with partner.`;
    return { rule, tip: `${suitSymbol(selectedTrump)}: ${call.trumps} trumps, ${Number(call.rightBower) + Number(call.leftBower)} bowers (the trump jack and the other jack of that colour), ${call.outsideAces} aces in other suits${call.picksUp ? " after one possible dealer discard" : ""}. ${estimate} ${lone}` };
  }
  if (position.phase === "discard") {
    const selected = euchreDiscardLearning(position, selectedId);
    return { rule: "As dealer, discard one card face down to return to five cards.",
      tip: selected ? `${formatCardLabel(selected.card)} ${selected.bower ? "gives up a bower" : selected.trump ? "gives up a trump" : selected.outsideAce ? "gives up an outside ace" : "removes a plain-suit card"}. You keep ${selected.keptTrumps} trumps.${selected.voided ? ` No ${euchreSuitNames[selected.suit].toLowerCase()} remain.${!selected.trump && selected.keptTrumps ? " That void may let you trump a later lead." : ""}` : " That effective suit remains in your hand."}`
        : "Keep bowers, trumps and outside aces. Discarding a singleton can leave a suit void so you can trump it later." };
  }
  const trump = position.contract!.trump, lead = position.currentTrick[0];
  const ledSuit = lead && euchreEffectiveSuit(lead.card, trump);
  const follows = ledSuit && position.hand.some(card => euchreEffectiveSuit(card, trump) === ledSuit);
  const rule = ledSuit ? follows ? `Follow ${euchreSuitNames[ledSuit].toLowerCase()}. The left bower belongs to trump, not its printed suit.`
    : `You have no ${euchreSuitNames[ledSuit].toLowerCase()} after counting the same-colour jack as trump. Any card is legal; you do not have to trump.`
    : "Lead any card. The highest trump wins; otherwise the highest card of the led suit wins.";
  const selection = euchreLearningSelection(position, selectedId);
  let tip = `${partnershipGoal(position)} Save a secure partner's winner.`;
  if (selection) {
    const bower = selection.leftBower ? `${formatCardLabel(selection.card)} is the left bower: it belongs to ${suitSymbol(trump)}. ` : "";
    const result = selection.playerLed ? `${formatCardLabel(selection.card)} starts a ${euchreSuitNames[selection.leadSuit].toLowerCase()} trick; later cards decide the winner.`
      : `${formatCardLabel(selection.card)} leaves ${euchreSeatNames[selection.winner]} ${selection.last ? "winning" : "ahead so far"}.${selection.last ? "" : " Players still to act may change the winner."}`;
    const name = euchreSeatNames[euchrePartner(position.viewer)];
    const partner = selection.partnerWinning ? ` ${name} ${selection.last ? "has secured this trick" : "is currently ahead"}; you do not have to win personally.`
      : selection.previousWinner === euchrePartner(position.viewer) && selection.winner === position.viewer ? ` You overtake ${name}; this is still one partnership trick, not two.` : "";
    const makers = position.completedTricks.filter(trick => euchreSide(trick.winner) === euchreSide(position.contract!.maker)).length;
    const moment = euchreDecisionMoment(position.hand, position.currentTrick, position.contract!, position.inactiveSeat, selectedId, position.completedTricks.length + 1, makers);
    tip = `${bower}${result}${partner} ${partnershipGoal(position)}${moment ? ` ${euchreDecisionCopy(moment).summary}` : ""}`;
  }
  return { rule, tip };
}

export function euchreGuidedReview(position: EuchrePosition, number = position.completedTricks.length) {
  const trick = position.completedTricks[number - 1];
  if (!trick || !position.contract) return null;
  const player = trick.cards.find(play => play.seat === position.viewer);
  const trump = position.contract.trump, led = euchreEffectiveSuit(trick.cards[0].card, trump);
  const choice = !player ? "Your hand sat out while North played alone."
    : `${formatCardLabel(player.card)} ${trick.cards[0].seat === position.viewer ? "was your lead" : euchreEffectiveSuit(player.card, trump) === led ? "followed the effective suit" : "was a legal off-suit play"}.${isLeftBower(player.card, trump) ? ` The left bower counts as ${suitSymbol(trump)}, not its printed suit.` : ""} ${euchreSide(trick.winner) === euchreSide(position.viewer)
      ? trick.winner === position.viewer ? "You won for your side." : "North won for your side; you did not need to win personally."
      : "The other side won; this alone does not prove a better legal card was available."}`;
  const prefix = { ...position, completedTricks: position.completedTricks.slice(0, number) };
  return { winning: euchreTrickFeedback(prefix), choice, goal: partnershipGoal(prefix),
    next: number === 5 ? "All five tricks are complete." : `${euchreSeatNames[trick.winner]} leads next.` };
}

export function euchreDecisionCopy(moment: EuchreDecisionMoment) {
  const actual = formatCardLabel(moment.actual.card), alternative = formatCardLabel(moment.alternative.card);
  const counts = (winner: number) => moment.makerTricksBefore + Number(winner % 2 === moment.makerSide);
  const detail = moment.kind === "score" ? `Makers would have ${counts(moment.actual.winner)} tricks with your play or ${counts(moment.alternative.winner)} with the alternative. Three makes the call; five is a sweep.`
    : moment.kind === "partner" ? "The alternative leaves North winning and keeps a trump."
    : euchreSide(moment.actual.winner) !== 0 ? "The alternative wins for your side." : "The lower winner keeps a stronger card for later.";
  return { action: moment.kind, title: moment.kind === "score" ? "Play to the contract" : moment.kind === "partner" ? "Save North's winner" : "Win with enough",
    summary: `${actual}: ${euchreSeatNames[moment.actual.winner]} wins. ${alternative}: ${euchreSeatNames[moment.alternative.winner]} would win. ${detail}` };
}

export function euchreGuidedRecap(position: EuchrePosition, decisions: EuchreDecisionMoment[] = []) {
  const factual = euchreRecap(position).map(moment => ({ ...moment,
    explanation: `${moment.explanation} ${euchreGuidedReview(position, moment.number)!.choice}` }));
  const preferred = euchrePreferredDecision(decisions);
  if (!preferred) return factual;
  const copy = euchreDecisionCopy(preferred), review = euchreGuidedReview(position, preferred.number)!;
  const actual = { number: preferred.number, title: copy.title, summary: copy.summary, explanation: `${review.winning} ${review.choice}`,
    cards: preferred.cards.map(play => ({ seat: trickTakingSeats[play.seat], card: play.card })) };
  return [actual, ...factual.filter(moment => moment.number !== actual.number).slice(-2)].sort((a,b) => a.number - b.number);
}

export function euchreGuidedRecommendation(position: EuchrePosition, decisions: EuchreDecisionMoment[] = []) {
  const preferred = euchrePreferredDecision(decisions);
  if (preferred) {
    const copy = euchreDecisionCopy(preferred);
    return { action: copy.action, summary: `Trick ${preferred.number}: ${copy.title}. Compare a fresh position.` };
  }
  const action = euchreLearningRecommendation(position);
  const summaries = {
    follow: "The left bower appeared in this hand. Revisit following its effective suit, not the suit printed on the card.",
    partner: "North was ahead when you chose a card. Practise preserving a partner's winner without assuming later cards are harmless.",
    bowers: "The right bower appeared in this hand. Revisit the order of the strongest trumps.",
    order: "Revisit ordering up, the dealer's pickup and choosing a discard. A made or missed call alone does not grade the decision.",
    second: "This hand reached the second calling round. Practise a different trump suit or pass.",
    alone: "This was a lone hand. Practise weighing a five-trick plan against keeping your partner's help.",
    score: "Connect makers' tricks, a sweep or a euchre to the partnership score."
  };
  return { action, summary: summaries[action] };
}
