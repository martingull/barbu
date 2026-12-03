import type { Card, CompletedHandTrick, FullHandState } from "../../domain/types";
import { formatCardLabel, formatCardList } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import { heartsHaveBeenBroken, heartsPoints } from "../../domain/heartsRules";
import { heartsLearningPass, heartsLearningSelection, heartsLearningTrick, heartsLearningRecommendation, heartsMasterCard, type heartsAvoidanceExample, type HeartsLearningPosition } from "../../domain/heartsLearning";
import type { HeartsGuidedFollowUpAction } from "../../domain/heartsPractice";
import type { GuidedLessonSuggestion } from "../../presentation/guidedLearning";
import { heartsDecisionMoment, heartsOwnPenalty, heartsPreferredDecision, type HeartsDecisionMoment } from "../../domain/heartsDecisionReview";
import type { Seat } from "../../domain/types";

const suits = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };
export type HeartsGuidedSuggestion = GuidedLessonSuggestion & { followUp?: HeartsGuidedFollowUpAction };

function heartsTurnGuidance(hand: HeartsLearningPosition) {
  const lead = hand.currentTrick[0]?.card;
  if (hand.trickNumber === 1) return {
    rule: !lead ? "You hold 2♣, so you must lead it."
      : hand.playerHand.some(card => card.suit === "C") ? "Clubs were led. You must follow clubs."
        : hand.playerHand.some(card => heartsPoints(card) === 0)
          ? "You have no clubs. Discard a card that is neither a heart nor Q♠ on this first trick."
          : "You have no clubs and only penalty cards. You may discard one on this first trick.",
    tip: "The highest club wins and leads next. A low club can leave the lead to someone else."
  };
  if (!lead) return {
    rule: heartsHaveBeenBroken(hand) ? "You lead next. Hearts are broken, so any suit is allowed."
      : hand.playerHand.every(card => card.suit === "H") ? "Only hearts remain. You may lead one; this breaks hearts."
        : "You lead next. No heart has been played yet, so lead another suit if you can.",
    tip: "A low lead can help you avoid winning; it does not guarantee a safe trick."
  };
  return hand.playerHand.some(card => card.suit === lead.suit) ? {
    rule: `${formatCardLabel(lead)} was led. You must follow ${suits[lead.suit]}.`,
    tip: "Playing below the highest card can leave points with someone else. Later cards may change the winner."
  } : {
    rule: `${formatCardLabel(lead)} was led. You have no ${suits[lead.suit]}, so any card is legal.`,
    tip: "You cannot win off-suit in Hearts. Discarding a heart or Q♠ sends its points to the winner."
  };
}

export function heartsGuidance(hand: FullHandState, selectedId = "") {
  const guidance = heartsTurnGuidance(hand);
  const selected = heartsLearningSelection(hand, selectedId);
  if (!selected) return guidance;
  const { card, winner, points, contributedPoints, last, playerLed, followedSuit } = selected;
  const name = scoreSeatLabel(winner.seat), label = formatCardLabel(card);
  const pending = last ? "" : " Later players can change the winner and add points.";
  const pointsLabel = `${points} point${points === 1 ? "" : "s"}`;
  let tip: string;
  if (playerLed) {
    tip = `${label} sets ${suits[card.suit]} as the suit to follow. ${contributedPoints
      ? `It puts ${contributedPoints} penalty point${contributedPoints === 1 ? "" : "s"} into the trick.` : "It adds no points, but later discards may."}`;
    const master = heartsMasterCard(card, hand.completedTricks.flatMap(trick => trick.cards.map(play => play.card)));
    const promoted = card.rank !== "A" && master;
    tip += master ? ` ${promoted ? "Higher cards have already gone. " : ""}This is the highest remaining card of its suit, so it wins the trick.` : " The lead alone cannot guarantee who wins.";
  } else if (!followedSuit) {
    tip = `${label} cannot win this ${suits[selected.lead.card.suit]} trick. ${contributedPoints
      ? `Its ${contributedPoints} point${contributedPoints === 1 ? "" : "s"} ${last ? contributedPoints === 1 ? "goes" : "go" : "would go"} to ${name}`
      : `It sheds a card without adding points`}.${pending}`;
  } else if (winner.seat === "You") {
    tip = `${label} ${last ? "wins" : "would be winning"} this trick${points ? ` with ${pointsLabel}` : last ? " with no points" : " with no points yet"}.${last
      ? " You will lead next." : pending}${points ? " Taking points can be unavoidable." : ""}`;
  } else {
    tip = `${label} stays below ${formatCardLabel(winner.card)}. ${name} ${last ? "takes" : "would take"} the ${pointsLabel} currently in this trick.${pending}`;
  }
  const moment = heartsDecisionMoment(hand, selectedId);
  if (moment?.kind === "moon") tip += ` ${scoreSeatLabel(moment.moonThreat!)} has all penalty points taken so far. ${formatCardLabel(moment.alternative.card)} changes whether the moon is still possible on this trick.`;
  else if (moment && heartsOwnPenalty(moment.actual) > heartsOwnPenalty(moment.alternative)) tip += ` ${formatCardLabel(moment.alternative.card)} would avoid those points.`;
  else if (moment?.kind === "discard") tip += ` ${formatCardLabel(moment.alternative.card)} would also leave the same player winning, but sends a different number of points.`;
  return { ...guidance, tip };
}

export function heartsPassGuidance(hand: readonly Card[], selectedIds: readonly string[]) {
  const facts = heartsLearningPass(hand, selectedIds);
  const selection = facts.selected.length ? `Passing: ${formatCardList(facts.selected)}.` : "Choose three cards to give away. You receive three replacements before the first trick.";
  const details: string[] = [];
  if (facts.highSpades.length) details.push(`Keeping ${formatCardList(facts.highSpades)} ${facts.lowerSpades.length
    ? `with ${facts.lowerSpades.length} lower spade${facts.lowerSpades.length === 1 ? "" : "s"} gives you cards to play below a winning spade.`
    : "without lower spades can force a high play when spades are led."}`);
  details.push(facts.lowExits.length ? `You keep ${facts.lowExits.length} low non-heart card${facts.lowExits.length === 1 ? "" : "s"} that may help you lose tricks.`
    : "You keep no low non-heart cards (2–7); losing the lead may be harder.");
  if (facts.emptiedSuits.length) details.push(`This removes your ${facts.emptiedSuits.map(suit => suits[suit]).join(" and ")}; received cards may fill the gap again.`);
  return { selection, explanation: details.join(" "), reminder: "Incoming cards can change this plan. There is no single forced pass." };
}

export function heartsGuidedRecommendation(tricks: readonly CompletedHandTrick[], example?: ReturnType<typeof heartsAvoidanceExample>): HeartsGuidedSuggestion | undefined {
  if (example) return {
    action: example.action,
    followUp: example.action === "avoid" ? "guided-avoid" : example.played.id === "QS" ? "guided-own-queen" : "guided-queen",
    summary: `On trick ${example.trickNumber}, ${formatCardLabel(example.played)} took ${example.points} ${example.points === 1 ? "point" : "points"}. Playing ${formatCardLabel(example.alternative)} instead would have lost the trick.`
  };
  const action = heartsLearningRecommendation(tricks);
  if (!action) return undefined;
  const summaries = {
    queen: "You collected Q♠ in this hand. Try a short queen-danger exercise to explore who must take it; collecting it does not by itself mean you played badly.",
    moon: "One player collected all 26 points. Explore when taking a penalty trick can prevent a shoot-the-moon result.",
    avoid: "You collected heart points in this hand. Try comparing a winning card with a lower legal card, when one is available."
  };
  return { action, summary: summaries[action] };
}

export function heartsDecisionCopy(moment: HeartsDecisionMoment, opponent = "Barbu") {
  const seatLabel = (seat: Seat) => seat === "Tutor" ? opponent : scoreSeatLabel(seat);
  const played = formatCardLabel(moment.played), other = formatCardLabel(moment.alternative.card);
  const comparison = `${played} left ${seatLabel(moment.actual.winner.seat)} winning; ${other} would have left ${seatLabel(moment.alternative.winner.seat)} winning.`;
  switch (moment.kind) {
    case "queen":
    case "avoid": {
      const actual = heartsOwnPenalty(moment.actual), alternative = heartsOwnPenalty(moment.alternative);
      return { action: moment.kind === "queen" ? "spade-safety" : "low-exits", title: moment.kind === "queen" ? "Queen danger" : "Avoid heart points", summary: `${comparison} Your penalty on this trick was ${actual}, versus ${alternative} with the alternative. A moon was already impossible.` };
    }
    case "moon": {
      const stops = moment.actual.points > 0 && moment.actual.winner.seat !== moment.moonThreat;
      return { action: "moon-plan", title: "Break a possible moon", summary: `${comparison} ${seatLabel(moment.moonThreat!)} had collected every penalty point so far. ${stops ? "Your choice made a moon impossible on this hand." : "The alternative would have made a moon impossible."} Taking points may be worthwhile to prevent the other player collecting all 26.` };
    }
    case "discard": return { action: moment.played.id === "QS" || moment.alternative.card.id === "QS" ? "spade-safety" : "low-exits", title: "Use a safe discard", summary: `${comparison} Both cards are off-suit and cannot win. ${played} sends ${heartsPoints(moment.played)} points to the winner, compared with ${heartsPoints(moment.alternative.card)} for ${other}. A moon was already impossible; consider what danger remains in your hand.` };
    case "exit": return { action: "low-exits", title: "Choose who leads next", summary: `${comparison} Neither choice takes penalty points. Losing the lead can help you avoid later danger, but winning a clean trick is not a mistake.` };
    case "match-pressure": {
      const totals = (scores: Record<Seat, number>) => Object.entries(scores).map(([seat, score]) => `${seatLabel(seat as Seat)} ${score}`).join(", ");
      return { action: "match-pressure", title: "Play to the match score", summary: `${comparison} All 26 points were allocated with either choice. Settled match totals: ${totals(moment.matchComparison!.actual)}. With ${other}: ${totals(moment.matchComparison!.alternative)}. The match ends only after the hand finishes.` };
    }
  }
}

export function heartsHandRecommendation(tricks: readonly CompletedHandTrick[], moments: HeartsDecisionMoment[], example?: ReturnType<typeof heartsAvoidanceExample>): HeartsGuidedSuggestion | undefined {
  if (example) return heartsGuidedRecommendation(tricks, example);
  const fallback = heartsGuidedRecommendation(tricks);
  // A successful zero-penalty hand should not be sent back to basic lessons.
  if (!fallback) return undefined;
  const preferred = heartsPreferredDecision(moments);
  if (fallback.action === "moon" && preferred?.kind !== "match-pressure") return { ...fallback, action: "moon-plan" };
  if (!preferred) return { ...fallback, action: fallback.action === "queen" ? "spade-safety" : "low-exits" };
  const copy = heartsDecisionCopy(preferred);
  return { action: copy.action, summary: `Trick ${preferred.number}: ${copy.title}. Practise this skill in a new position.` };
}

export function heartsGuidedReview(trick: CompletedHandTrick, final = false, opponent = "Barbu") {
  const facts = heartsLearningTrick(trick);
  if (!facts) return null;
  const { winner, player, lead, hearts, queen, points, playerLed, followedSuit } = facts;
  const name = winner.seat === "Tutor" ? opponent : scoreSeatLabel(winner.seat);
  const winning = `${name} ${winner.seat === "You" ? "win" : "wins"} with ${formatCardLabel(winner.card)}, the highest card in ${suits[lead.card.suit]}.`;
  const source = [hearts ? `${hearts} heart${hearts === 1 ? "" : "s"}` : "", queen ? "Q♠ (13)" : ""].filter(Boolean).join(" + ");
  const scoring = points ? `${source} = ${points} point${points === 1 ? "" : "s"} for ${name}.`
    : "No hearts or Q♠: nobody takes points.";
  const choice = playerLed ? `You led ${formatCardLabel(player.card)}, setting the suit. ${winner.seat === "You"
    ? points ? "Winning the trick brought its points to you." : "Winning a point-free trick gives you the next lead without a penalty."
    : `The lead passed to ${name}.`}`
    : followedSuit ? `Your ${formatCardLabel(player.card)} followed suit${winner.seat === "You" ? " and won" : " without winning"}. ${winner.seat === "You"
      ? points ? "Winning the led suit also meant collecting the penalty cards." : "You took the lead without taking penalty points."
      : `It finished below ${formatCardLabel(winner.card)}, leaving ${points ? "the points and " : ""}the next lead with ${name}.`}`
      : `Your ${formatCardLabel(player.card)} was off-suit, so it could not win. ${heartsPoints(player.card)
        ? `Its ${heartsPoints(player.card)} point${heartsPoints(player.card) === 1 ? "" : "s"} went to ${name}, not you.`
        : "You shed a card without adding any penalty points."}`;
  return { winning, scoring, choice, next: final ? "That was the last trick. The hand is scored below."
    : `${name} ${winner.seat === "You" ? "lead" : "leads"} next.` };
}
