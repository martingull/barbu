import { canastaDiscardLearning, canastaDiscardComparison, canastaLearningRecommendation, type CanastaGuidedMoment, type CanastaDiscardComparison } from "../../domain/canastaLearning";
import { formatCardList, formatCardLabel } from "../../presentation/cardDisplay";
import { completedCanastas, initialCanastaMinimum, canastaValue, isCanastaWild, canastaSpecial } from "../../domain/canastaRules";
import { canastaMeldChanges, type CanastaMeldChange } from "../../domain/canastaMeldPreview";
import { canastaNeedsThrees, canastaPickupBlockReason, legalCanastaDiscards, transitionCanastaSession } from "../../domain/canastaSession";
import { canastaPickupAction, suggestedCanastaMelds, type CanastaObservation } from "../../domain/canastaPolicy";
import { canastaMeldChangeText } from "./canastaScorePresentation";

export function canastaDiscardAdvice(facts: NonNullable<ReturnType<typeof canastaDiscardLearning>>) {
  const connection = facts.meldChanges.length ? `You could legally add this card to your team's meld instead. ${canastaMeldChangeText(facts.meldChanges)}`
    : facts.closedRank ? "This rank is closed to further melds."
    : isCanastaWild(facts.card) ? "Discarding a wild card gives up its flexibility in future melds."
    : facts.matchingLeft === 1 ? "This gives up a natural pair; one matching card stays in your hand."
    : facts.matchingLeft > 1 ? `You keep ${facts.matchingLeft} matching cards for a possible meld or pile pickup.`
    : "No matching rank remains in your hand.";
  const penalty = facts.heldPenaltyAfter < facts.heldPenaltyBefore
    ? ` This removes ${facts.heldPenaltyBefore - facts.heldPenaltyAfter} points of held-card penalty exposure if the hand ends before you change these cards.` : "";
  const pile = isCanastaWild(facts.card) ? "A wild card on top blocks pile pickup."
    : facts.closedRank ? "A completed canasta closes this rank, so the next player cannot pick up this top discard."
    : "Opponents still need a natural pair and a legal pickup; their held cards are unknown.";
  return `${facts.points} card points leave your hand. ${connection}${penalty} ${pile}`;
}

export function canastaDiscardComparisonText(comparison: CanastaDiscardComparison) {
  const actual = formatCardLabel(comparison.actual.card), other = formatCardLabel(comparison.alternative.card);
  const tradeOff = comparison.kind === "held-danger" ? `would reduce your held-card penalty exposure from ${comparison.actual.heldPenaltyAfter} to ${comparison.alternative.heldPenaltyAfter} points if the hand ended now.`
    : comparison.kind === "closed-rank" ? "belongs to a completed rank and prevents a pile pickup on that discard."
    : "would retain more matching or meldable cards in your hand.";
  return `Compared with ${actual}, ${other} is also legal: it ${tradeOff} This compares the known position, not the final score.`;
}

// This projection contains the learner's hand and public information, never the deal.
export function canastaGuidance(observation: CanastaObservation, selectedId = ""): {
  facts: string; title: string; rule: string; tip: string; meldChanges?: CanastaMeldChange[];
} {
  const hand = observation.hand, cards = hand.hands[0], side = hand.sides[0];
  const selected = cards.find(card => card.id === selectedId);
  const minimum = initialCanastaMinimum(observation.scores[0]);
  const facts = `North + South: ${completedCanastas(side)} canastas (2 needed to go out). ${side.opened ? "Your team has made its first melds." : `Your team's first melds normally need ${minimum} card points.`}`;
  const three = cards.find(card => card.rank === "3");
  if (three && (canastaNeedsThrees(hand) || selected?.rank === "3")) return { facts, title: "Expose a three",
    rule: hand.stock.length ? "Choose Expose three to replace it with a stock card." : "No replacement card remains. Expose three ends the hand.",
    tip: "Threes cannot be discarded or used in ordinary melds. Before opening, you may keep one only for a special straight." };
  if (hand.phase === "draw") {
    const pickup = canastaPickupAction(observation), top = hand.discards.at(-1);
    const blocked = canastaPickupBlockReason(hand);
    if (!hand.stock.length) return { facts, title: "The stock is empty",
      rule: blocked || (pickup ? "Take pile can continue the hand; End hand finishes it." : "Choose End hand to score the cards already played and held."),
      tip: blocked ? "Choose End hand to score the cards already played and held."
        : pickup ? "A legal pile pickup is available. Its buried cards join your hand and may help or cost points later."
        : "No pickup was suggested. You may check Take pile for your own qualifying opening; otherwise end the hand without a going-out bonus." };
    return { facts, title: "1. Draw or take the pile",
      rule: blocked || (pickup ? "Choose Draw stock, or Take pile to use your matching pair." : "Choose Draw stock to take one face-down card."),
      tip: blocked ? "Choose Draw stock instead. After drawing, meld if you wish, then discard."
        : pickup ? `Your natural pair can meld ${top!.label}. The other pile cards join your hand and cost points if left there.`
        : !side.opened ? `Taking ${top!.label} also requires a qualifying opening: the minimum is ${minimum} points from your hand unless you complete a natural or wild canasta. No pickup is suggested.`
          : `Taking ${top!.label} needs a legal meld and a legal discard to finish the turn. No pickup is suggested.` };
  }
  const special = hand.drewStock && !side.opened ? canastaSpecial(cards) : null;
  if (special) return { facts, title: "A special hand is available",
    rule: `Declare ${special.name} ends the hand for ${special.points} points.`,
    tip: "This award replaces your team's ordinary score. You may declare now or keep playing; melding first gives up this option." };
  if (cards.length === 1 && completedCanastas(side) >= 2 && legalCanastaDiscards(hand).length) return { facts, title: "3. Go out",
    rule: selected ? "Choose Go out to discard your last card and finish the hand." : "Select your last card, then choose Go out.",
    tip: "Two canastas are the minimum, not a guarantee of profit. Going out adds 100 points; unfinished penalty melds and cards left with North still count against your team." };
  if (selected) {
    const discard = canastaDiscardLearning(observation, selected.id)!;
    const comparison = canastaDiscardComparison(observation, selected.id);
    return { facts, title: "3. Choose a discard",
      rule: discard.legal ? `Discard ${selected.label} to end your turn.`
        : isCanastaWild(selected) ? "Keep this wild card. It cannot be discarded in this position."
        : cards.length === 1 ? "You cannot discard your last card before your team can go out."
        : "This card cannot start the empty pile while a permitted alternative remains.",
      tip: discard.legal ? `${canastaDiscardAdvice(discard)}${comparison ? ` ${canastaDiscardComparisonText(comparison)}` : ""}`
        : "Choose a highlighted legal discard instead, or build on your team's melds. Going out normally needs two canastas and a final discard." };
  }
  const groups = suggestedCanastaMelds(observation);
  if (groups.length) {
    const ids = new Set(groups.flatMap(group => group.cardIds));
    const points = cards.filter(card => ids.has(card.id)).reduce((sum, card) => sum + canastaValue(card), 0);
    return { facts, title: "2. Build your partnership's melds",
      rule: "Choose Meld cards to group matching ranks, or select a discard.",
      meldChanges: canastaMeldChanges(side, transitionCanastaSession(observation, { type: "meld", groups }).hand.sides[0]),
      tip: side.opened ? `One legal option adds ${ids.size} cards (${points} points) to your team's melds. Seven cards of a rank complete a canasta.`
        : points < minimum ? `A complete natural or wild canasta waives the ${minimum}-point minimum. Suggest groups shows a legal opening.`
        : `One legal opening totals ${points} card points (minimum ${minimum}). Suggest groups shows it; review the groups before confirming.` };
  }
  return { facts, title: "2. Meld, then discard",
    rule: three ? "Expose the retained three before melding, or select a legal discard."
      : "Meld cards if you can, or select a card and choose Discard.",
    tip: side.opened ? "A meld groups cards of one rank, not a run. Add to your shared melds; seven cards complete a canasta."
      : `Your team's first melds normally need ${minimum} card points. Keep useful pairs until groups qualify; you may discard without opening.` };
}

export function canastaGuidedRecommendation(moments: readonly CanastaGuidedMoment[]) {
  const action = canastaLearningRecommendation(moments);
  const summaries = {
    special: "You declared a special hand. Revisit the exact patterns and when they may be declared.",
    "discard-plan": "Compare a fresh position where more than one discard is legal. Preserve useful cards, use closed ranks and reduce held-card penalty exposure.",
    risk: "This hand involved penalty exposure. Compare holding cards, starting a risky meld and completing one; legal does not always mean low-risk.",
    discard: "A discarded card had matching support in your hand or a legal place in a shared meld. Revisit that trade-off; it is not automatically a mistake.",
    pile: "You took a discard pile. Revisit the natural pair, opening requirement and extra cards you must manage.",
    finish: "Your team completed a canasta. Practise the two-canasta requirement and the costs that still count when going out.",
    opening: "Your partnership opened. Practise combining card points and keeping a legal discard.",
    score: "Connect this hand's melds, threes, bonuses and held cards to the score breakdown."
  };
  return { action, summary: summaries[action] };
}

export function canastaGuidedReview(moment: CanastaGuidedMoment) {
  const facts = `Your move: ${moment.before} to ${moment.after} cards. Team canastas: ${moment.canastasAfter}.`;
  const cards = formatCardList(moment.cards);
  const melds = canastaMeldChangeText(moment.meldChanges);
  const next = moment.nextPhase === "complete" ? "The hand is over. Compare the score breakdown below."
    : moment.needsThrees ? "Next: Continue, then Expose three before another move."
    : moment.nextPhase === "draw" ? "Next: Continue, then draw or take a legal pile."
    : "Next: Continue, then meld or choose a discard.";
  switch (moment.action.type) {
    case "draw": return { title: cards ? `You drew ${cards}.` : "The stock was empty.", explanation: cards
      ? moment.endedHand ? "The last stock card was a three, so the hand ended immediately."
        : moment.cards.some(card => card.rank === "3") ? "This is a three, not an ordinary meld card. Expose three replaces it. Drawing does not end your turn."
        : `That card counts ${moment.cards.reduce((sum, card) => sum + canastaValue(card), 0)} card points. Drawing does not end your turn.`
      : "No card was drawn, so the hand ended without a going-out bonus.", facts, next };
    case "expose": return { title: moment.exposedThree ? `You exposed a three${cards ? ` and received ${cards}` : ""}.` : "No replacement card remained.",
      explanation: moment.exposedThree ? "The replacement keeps your hand size unchanged. This is separate from your normal draw; exposed threes score at the end of the hand."
        : "The three stayed in your hand and the hand ended. It was not added to your exposed threes.", facts, next };
    case "pickup": return { title: `You took a ${moment.pileCount}-card pile.`, explanation: `Your matching pair and the top discard went into a shared meld. ${melds} The buried cards joined your hand; finish with a legal discard.`, facts, next };
    case "meld": return { title: moment.opened ? "Your partnership opened." : "You added to your partnership's melds.", explanation:
      `${moment.cards.reduce((sum, card) => sum + canastaValue(card), 0)} card points moved from your hand to the table. ${melds || "Your partner can add to these same groups."} You still need to discard.`, facts, next };
    case "discard": return { title: `You discarded ${cards}.`, explanation: moment.endedHand
      ? "Your final discard went out: your partnership had at least two canastas."
      : `${moment.nextPhase === "complete" ? "Your discard ended your turn. Another player then ended the hand."
        : "That ended your turn. The other players have now played; look again at the pile and both teams' melds."} ${moment.discard ? `At decision time: ${canastaDiscardAdvice(moment.discard)}` : ""}${moment.comparison ? ` ${canastaDiscardComparisonText(moment.comparison)}` : ""}`, facts, next };
    case "special": return { title: "You declared a special hand.", explanation: "Your special-hand award replaces your team's ordinary hand score.", facts, next };
  }
}
