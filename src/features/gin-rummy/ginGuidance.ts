import { bestMeldLayout } from "../../domain/rummyMelds";
import { ginDiscardChoices, type GinObservation } from "../../domain/ginRummyPolicy";
import { defaultGinSettings, ginRulesFor, type GinSettings } from "../../domain/ginRummyRules";
import { ginLearningDiscard, ginLearningRecommendation, type GinGuidedMoment, type GinGuidedSession } from "../../domain/ginRummyLearning";
import { formatCardLabel, formatCardText } from "../../presentation/cardDisplay";
import { formatGinCardList, formatRummyMeld } from "../../presentation/rummyDisplay";

export function ginGuidance(position: GinObservation, selected: string, settings: GinSettings = defaultGinSettings) {
  const ginRules = ginRulesFor(settings);
  const layout = bestMeldLayout(position.hand);
  const melds = layout.melds.length ? layout.melds.map(formatRummyMeld).join("; ") : "None yet";
  const facts = `Deadwood: ${layout.points} with ${position.hand.length} cards. Melds: ${melds}.`;
  if (position.phase === "discard") {
    const preview = ginLearningDiscard(position, selected);
    const rule = `Discard one card. ${position.blockedDiscard ? "You cannot discard the upcard you just took. " : ""}Knock at ${ginRules.knockLimit} deadwood or less; gin needs zero.`;
    const tip = preview ? `Discarding ${formatCardText(preview.card.label)} leaves ${preview.points} deadwood. ${ginDiscardExplanation(preview)} ${preview.points === 0
      ? `All ten cards fit in sets or runs. Go gin for ${ginRules.ginBonus} extra points; Barbu cannot add leftover cards to your groups.`
      : preview.points <= ginRules.knockLimit ? "Knocking ends the hand. Barbu can add leftover cards to your groups (lay off) and wins instead if their remaining points tie or beat yours."
      : "Keep playing; this is too much deadwood to knock."}`
      : selected === position.blockedDiscard && selected ? "Keep the upcard you just took and choose another card."
      : "Count only cards outside sets and runs: ace = 1, face cards = 10, other cards at face value. Select a discard to see your count with ten cards.";
    return { rule, tip, facts };
  }
  const rule = position.phase === "offer" ? "Take the face-up card (upcard) or pass. The face-down stock is not available until the opening offers end."
    : position.forcedStock ? "Both players passed the opening upcard. You must draw from stock."
    : "Draw one card from stock or take the face-up upcard, then discard.";
  const best = position.upcard && !position.forcedStock
    ? ginDiscardChoices([...position.hand, position.upcard], position.upcard.id)[0] : undefined;
  const tip = best ? `${formatCardText(position.upcard!.label)} can leave ${best.layout.points} deadwood after another card is discarded, compared with ${layout.points} now. ${best.layout.melds.some(meld => meld.cards.some(card => card.id === position.upcard!.id))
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
  return reasons.join(" ");
}

export function ginGuidedReview(moment: GinGuidedMoment) {
  const card = moment.card ? formatCardText(moment.card.label) : "the upcard";
  if (moment.action.type === "pass") return {
    title: `You passed ${card}.`, explanation: "Your cards did not change. Passing declines only this opening offer; it does not discard a card."
  };
  if (moment.action.type === "draw") return {
    title: `You ${moment.action.source === "stock" ? "drew" : "took"} ${card}.`,
    explanation: `Deadwood: ${moment.before} with 10 cards, now ${moment.after} with 11. This is not your final count: discard next.${moment.action.source === "discard" ? " You must keep the upcard this turn." : ""}`
  };
  return { title: `You discarded ${card}${moment.action.knock ? moment.after === 0 ? " and went gin" : " and knocked" : ""}.`,
    explanation: `Deadwood: ${moment.before} with 11 cards, ${moment.after} with 10 after your discard.${moment.discard ? ` ${ginDiscardExplanation(moment.discard)}` : ""}${!moment.action.knock ? " The hand continues unless Barbu knocks or the stock runs out." : ""}` };
}

export function ginGuidedRecommendation(state: GinGuidedSession) {
  const action = ginLearningRecommendation(state);
  const summaries = {
    settlement: "Your knock was undercut. Explore layoffs and ties; a legal knock is not a guaranteed win.",
    gin: "You went gin. Practise finding a final discard that leaves all ten cards in melds.",
    knock: "You knocked in this hand. Revisit the difference between being allowed to knock and deciding whether to keep playing.",
    melds: "You discarded a card from a current meld arrangement. Explore competing sets and runs; changing a meld can sometimes help.",
    turn: "A different legal discard could have left fewer deadwood points on one turn. Compare the draw, discard and final count together.",
    draw: "Compare a visible upcard with the unknown stock, then check what your hand would look like after discarding."
  };
  return { action, summary: summaries[action] };
}
