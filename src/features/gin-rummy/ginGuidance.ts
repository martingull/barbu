import { bestMeldLayout } from "../../domain/rummyMelds";
import type { GinObservation } from "../../domain/ginRummyPolicy";
import { defaultGinSettings, ginRulesFor, ginStockExhausted, type GinSettings } from "../../domain/ginRummyRules";
import { ginLearningDiscard, ginLearningDraw, ginLearningRecommendation, ginUndercutThreat, type GinGuidedMoment, type GinGuidedSession, type GinReviewFocus } from "../../domain/ginRummyLearning";
import type { GinResult } from "../../domain/ginRummySession";
import { formatCardLabel, formatCardText } from "../../presentation/cardDisplay";
import { formatGinCardList, formatRummyMeld } from "../../presentation/rummyDisplay";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

export function ginGuidance(position: GinObservation & { stockCount?: number }, selected: string, settings: GinSettings = defaultGinSettings) {
  const ginRules = ginRulesFor(settings);
  const exhausted = position.stockCount !== undefined && ginStockExhausted(position.stockCount);
  const layout = bestMeldLayout(position.hand);
  const melds = layout.melds.length ? layout.melds.map(formatRummyMeld).join("; ") : "None yet";
  const facts = `Deadwood: ${layout.points} with ${position.hand.length} cards. Melds: ${melds}.`;
  if (position.phase === "discard") {
    const preview = ginLearningDiscard(position, selected);
    const rule = `Discard one card. ${position.blockedDiscard ? "You cannot discard the upcard you just took. " : ""}Knock at ${ginRules.knockLimit} deadwood or less; gin needs zero.`;
    const tip = preview ? `Discarding ${formatCardText(preview.card.label)} leaves ${preview.points} deadwood. ${ginDiscardExplanation(preview)} ${preview.points === 0
      ? `All ten cards fit in sets or runs. Go gin for ${ginRules.ginBonus} extra points; Barbu cannot add leftover cards to your groups.`
      : preview.points <= ginRules.knockLimit ? `Knock now to settle${exhausted ? "" : ", or wait for gin"}. Barbu undercuts with ${preview.points} or fewer points after layoffs.`
      : "Too much deadwood to knock."}${exhausted ? " Two stock cards remain: an ordinary discard draws the hand without points." : ""}`
      : selected === position.blockedDiscard && selected ? "Keep the upcard you just took and choose another card."
      : "Count only cards outside sets and runs: ace = 1, face cards = 10, other cards at face value. Select a discard to see your count with ten cards.";
    return { rule, tip, facts };
  }
  const rule = position.phase === "offer" ? "Take the face-up card (upcard) or pass. The face-down stock is not available until the opening offers end."
    : position.forcedStock ? "Both players passed the opening upcard. You must draw from stock."
    : "Draw one card from stock or take the face-up upcard, then discard.";
  const best = ginLearningDraw(position);
  const tip = best ? `${formatCardLabel(best.upcard)} can leave ${best.points} deadwood after another card is discarded, compared with ${layout.points} now. ${best.formsMeld
    ? "The upcard fits a completed meld in that arrangement. " : "That arrangement does not put the upcard in a completed meld. "}The stock card is unknown.`
    : "The stock card is unknown. After drawing, look for sets and runs before choosing a discard.";
  return { rule, tip, facts };
}

function ginDiscardExplanation(discard: NonNullable<ReturnType<typeof ginLearningDiscard>>) {
  const reasons: string[] = [];
  if (discard.meld) reasons.push(`${formatCardLabel(discard.card)} belongs to the ${formatRummyMeld(discard.meld)} ${discard.meld.kind}; discarding it changes that combination.`);
  else if (discard.connections.length) reasons.push(`It connects with ${formatGinCardList(discard.connections)}; discarding it gives up those possible combinations.`);
  else reasons.push("It has no matching rank or nearby same-suit card in your current hand.");
  if (discard.opponentConnections.length) reasons.push(`Barbu has publicly taken ${formatGinCardList(discard.opponentConnections)}; this related discard might help Barbu.`);
  if (discard.alternative) reasons.push(`${formatCardLabel(discard.alternative.card)} can leave ${discard.alternative.points} deadwood instead. Lower deadwood is one consideration, not a guarantee of the best long-term play.`);
  else if (discard.saferAlternative) reasons.push(`${formatCardLabel(discard.saferAlternative.card)} leaves the same deadwood with fewer links to known pickups. It is not guaranteed safe.`);
  else if (discard.keptMelds.length) reasons.push(`You keep ${discard.keptMelds.length} complete ${discard.keptMelds.length === 1 ? "meld" : "melds"} together.`);
  return reasons.join(" ");
}

export const ginReviewLabels: Record<GinReviewFocus, string> = {
  finish: "Finishing decision", stock: "End of stock", defence: "Defensive discard", deadwood: "Compare discards",
  "draw-opportunity": "Compare draw choices", "preserved-meld": "Melds kept together", "useful-draw": "Useful upcard",
  "match-pressure": "Score pressure", turn: "Turn decision"
};

function ginFinishExplanation(moment: GinGuidedMoment, finalResult?: GinResult, opponent = "Barbu") {
  if (moment.action.type !== "discard") return "";
  if (moment.action.knock) {
    if (finalResult?.kind === "undercut" && finalResult.knocker === 0)
      return `${opponent} had ${finalResult.layouts[1].points} deadwood after layoffs and undercut for ${finalResult.points}. A legal knock can lose.`;
    return finalResult?.knocker === 0 ? `You scored ${finalResult.points} hand points.` : "";
  }
  return ginStockExhausted(moment.stockCount) ? "Two stock cards remained; the hand was drawn without scoring." : "";
}

function ginPressureExplanation(moment: GinGuidedMoment, opponent = "Barbu") {
  return ginUndercutThreat(moment)
    ? `At ${moment.scores[0]}–${moment.scores[1]}, even a tied knock would have given ${opponent} the game.${moment.action.type === "discard" && !moment.action.knock && !ginStockExhausted(moment.stockCount) ? ` Waiting avoided that immediate risk, but ${opponent} could still finish first.` : ""}` : "";
}

export function ginGuidedReview(moment: GinGuidedMoment, finalResult?: GinResult) {
  const card = moment.card ? formatCardText(moment.card.label) : "the upcard";
  const drawNote = moment.draw ? ` Taking ${formatCardLabel(moment.draw.upcard)} could leave ${moment.draw.points} deadwood after a permitted discard, compared with ${moment.before} before drawing. The stock was unknown.` : "";
  if (moment.action.type === "pass") return {
    title: `You passed ${card}.`, explanation: "Your cards did not change. Passing declines only this opening offer; it does not discard a card." + drawNote
  };
  if (moment.action.type === "draw") return {
    title: `You ${moment.action.source === "stock" ? "drew" : "took"} ${card}.`,
    explanation: `Deadwood: ${moment.before} with 10 cards, now ${moment.after} with 11. This is not your final count: discard next.${moment.action.source === "discard" ? " You must keep the upcard this turn." : ""}${drawNote}`
  };
  const ending = ginFinishExplanation(moment, finalResult) || (!moment.action.knock ? "The hand continues unless Barbu knocks or the stock runs out." : "");
  const pressure = ginPressureExplanation(moment);
  return { title: `You discarded ${card}${moment.action.knock ? moment.after === 0 ? " and went gin" : " and knocked" : ""}.`,
    explanation: `Deadwood: ${moment.before} with 11 cards, ${moment.after} with 10 after your discard.${moment.discard ? ` ${ginDiscardExplanation(moment.discard)}` : ""}${ending ? ` ${ending}` : ""}${pressure ? ` ${pressure}` : ""}` };
}

export function ginRecapReview(moment: GinGuidedMoment, focus: GinReviewFocus, result?: GinResult, opponent = "Barbu") {
  const { title } = ginGuidedReview(moment);
  const count = `Deadwood: ${moment.after} after discard.`;
  const discard = moment.discard;
  let explanation: string;
  if (focus === "finish" || focus === "stock" || focus === "match-pressure") {
    explanation = [count, ginFinishExplanation(moment, result, opponent), ginPressureExplanation(moment, opponent)].filter(Boolean).join(" ");
  } else if (focus === "defence" && discard?.saferAlternative) {
    explanation = `${formatCardLabel(discard.card)} linked to ${opponent}'s known ${formatGinCardList(discard.opponentConnections)}. ${formatCardLabel(discard.saferAlternative.card)} leaves the same ${discard.points} deadwood with fewer links, not guaranteed safety.`;
  } else if (focus === "deadwood" && discard?.alternative) {
    explanation = `${count} ${formatCardLabel(discard.alternative.card)} could leave ${discard.alternative.points} instead. Fewer points are useful, but not the only consideration.`;
  } else if (focus === "preserved-meld" && discard?.keptMelds.length) {
    const [first, ...others] = discard.keptMelds;
    explanation = `${count} You kept ${formatRummyMeld(first)} intact${others.length ? ` and ${others.length} other ${others.length === 1 ? "meld" : "melds"}` : ""}.`;
  } else if (moment.draw) {
    explanation = `Taking ${formatCardLabel(moment.draw.upcard)} could leave ${moment.draw.points} deadwood after discard, compared with ${moment.before} before drawing. The stock was unknown.`;
  } else {
    explanation = moment.action.type === "discard" ? count : moment.action.type === "pass" ? "Your cards stayed unchanged."
      : `Deadwood: ${moment.after} with eleven cards, before discarding.`;
  }
  return { title, explanation };
}

export function ginGuidedRecommendation(state: GinGuidedSession) {
  const action = ginLearningRecommendation(state);
  const opponent = opponentProfilePresentation(state.session.opponentProfile).name;
  const summaries = {
    "match-pressure": "An undercut could have ended the game on one of your turns. Practise comparing the risks using the current score and scoring agreement.",
    "late-stock": "The stock reached its final two cards. Explore when a normal discard draws the hand and when a legal finish can still score.",
    "knock-timing": "You settled with a knock. Compare the certainty of ending the hand now with the chance of improving to gin.",
    settlement: "Your knock was undercut. Explore layoffs and ties; a legal knock is not a guaranteed win.",
    gin: "You went gin. Practise finding a final discard that leaves all ten cards in melds.",
    defence: `One discard had a link to a known pickup, while another left equal deadwood with fewer links. Practise comparing those choices without assuming ${opponent}'s hidden hand.`,
    melds: "You kept complete melds together. Practise recognising competing arrangements and choosing which cards to retain.",
    turn: "A different legal discard could have left fewer deadwood points on one turn. Compare the draw, discard and final count together.",
    draw: "Compare a visible upcard with the unknown stock, then check what your hand would look like after discarding."
  };
  return { action, summary: summaries[action] };
}
