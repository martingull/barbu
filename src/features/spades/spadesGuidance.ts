import { suggestedSpadesBidForCards } from "../../domain/spadesBidding";
import { spadesHaveBeenBroken } from "../../domain/trickTakingHand";
import { spadesBooksForSide, spadesTrickCounts, spadesPlayerSideSeats, type SpadesScoreState } from "../../domain/spadesScoring";
import { spadesLearningTrick, spadesLearningRecommendation, type SpadesLearningPosition } from "../../domain/spadesLearning";
import { trickLearningSelection } from "../../domain/trickTakingLearning";
import { trickWinner } from "../../domain/trickTakingRules";
import type { CompletedHandTrick } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import { spadesTrickFeedback } from "./spadesFeedback";
import type { SpadesBidState } from "../../domain/spadesBidding";
import { spadesDecisionMoment, spadesReviewMoments, type SpadesDecisionMoment, type SpadesHandReview } from "../../domain/spadesDecisionReview";

const suits = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };
export function spadesGuidance(position: SpadesLearningPosition, selectedId = "", carried: SpadesScoreState = { playerSide: 0, opponentSide: 0 }) {
  const { playerHand, currentTrick, completedTricks, bids } = position;
  if (!position.playStarted) {
    const estimate = suggestedSpadesBidForCards(playerHand);
    return { rule: "Use Adjust bid to set your own bid, then Start hand to lock it in. You and Barbu combine positive bids; nil is a separate promise to win no tricks.",
      tip: `Estimate: ${estimate === 0 ? "nil" : estimate}, from aces, kings with support in their suit, and strong or numerous spades. Your bid: ${bids.You === 0 ? "nil" : bids.You}. ${bids.You === 0 && estimate > 0 ? "Your likely winners make nil risky. " : bids.You > estimate ? "You have bid above that estimate; you will need extra tricks beyond the likely winners. " : bids.You > 0 && bids.You < estimate ? "You have bid below that estimate; extra tricks may become bags. " : ""}Bids need not total 13. Nil scores +100 if kept, -100 if broken.` };
  }
  const lead = currentTrick[0]?.card;
  const rule = lead ? playerHand.some(card => card.suit === lead.suit)
    ? `${formatCardLabel(lead)} was led. You must follow ${suits[lead.suit]}, even though spades are trump.`
    : `You have no ${suits[lead.suit]}. Any card is legal; a spade can trump, but you do not have to trump.`
    : spadesHaveBeenBroken(position) ? "You lead. Spades are broken, so any suit is legal."
    : playerHand.every(card => card.suit === "S") ? "Only spades remain. You may lead one even though spades are not broken."
    : "You lead. Spades are not broken: no spade has been played yet. Lead a different suit while you still have one.";
  const ownTricks = completedTricks.filter(trick => trick.winner === "You").length;
  const partnerTricks = completedTricks.filter(trick => trick.winner === "Tutor").length;
  const books = spadesBooksForSide(spadesTrickCounts(completedTricks), bids, spadesPlayerSideSeats);
  const target = books.bid;
  const needed = `${target - books.won} ${target - books.won === 1 ? "bid trick" : "bid tricks"}`;
  const winner = trickWinner(currentTrick, "S");
  let tip = bids.You === 0 && ownTricks === 0 ? "Your nil is intact. Follow suit, but look for a card that will not win. Later players may change the winner."
    : bids.Tutor === 0 && partnerTricks === 0 ? "Barbu's nil is intact. Cover partner's winning card when you legally can; protecting nil can be worth an extra bag."
    : books.won >= target ? `Your side has covered its bid of ${target}. Further tricks add bags; avoid unnecessary winners. Ten accumulated bags cost 100 points.`
    : bids.You === 0 && ownTricks > 0 ? `Barbu still needs ${needed}. Your winners cannot fulfil that bid; keep partner's winning card ahead when possible.`
    : winner?.seat === "Tutor" ? "Barbu is currently winning. Saving your high card may leave your side another winner later; cards still to come can change this trick."
    : `Your side still needs ${needed}. Consider a low winning card, keeping stronger cards for later. Winning is a tactic, not a requirement.`;
  const selection = trickLearningSelection(position, selectedId, "S");
  if (selection) {
    const { card, winner: next, last, playerLed, trumped } = selection;
    const label = formatCardLabel(card);
    const result = playerLed ? `${label} starts a ${suits[card.suit]} trick; the later cards decide who wins.`
      : `${label} leaves ${scoreSeatLabel(next.seat)} ${last ? "winning" : "ahead so far"} with ${formatCardLabel(next.card)}${trumped ? " (trump)" : " in the led suit"}.${last ? "" : " Later players may change the winner."}`;
    const ownWin = !playerLed && next.seat === "You";
    const partnerWin = !playerLed && next.seat === "Tutor";
    const goal = bids.You === 0 && ownTricks === 0
      ? ownWin ? "Taking this trick would break your nil, even if your side needs books." : "Your aim is still to avoid taking a trick yourself."
      : bids.Tutor === 0 && partnerTricks === 0 && partnerWin ? "Barbu's nil would be at risk; cover partner's card if a legal winning card is available."
      : ownWin && bids.You === 0 ? "Your nil has already failed: this winner would add a bag, not a book toward Barbu's bid."
      : books.won >= target ? "Your side has covered its bid; further tricks add bags, even when taking one protects nil."
      : partnerWin && bids.Tutor === 0 ? "Barbu's failed-nil tricks add bags, not books toward your bid."
      : `Your side still needs ${needed}; ${ownWin || partnerWin ? "a positive bidder's winner would help" : "preserve cards that can help fulfil the bid"}.`;
    const moment = spadesDecisionMoment(position, selectedId, carried);
    const comparison = moment?.alternative && moment.alternativeOutcome ? ` ${formatCardLabel(moment.alternative)} would leave ${scoreSeatLabel(moment.alternativeOutcome.winner)} winning instead.${moment.kind === "match-plan" ? " Compare the bag penalty or the remaining books available to the opponents." : ""}`
      : moment?.kind === "counting" ? ` ${moment.outsideTrumps} spades remain outside your hand.` : "";
    tip = `${goal} ${result}${comparison}`;
  }
  return { rule, tip: `${bids.You === 0 && ownTricks > 0 ? "Your nil has failed (-100); your tricks are bags, not books toward Barbu's bid. " : bids.Tutor === 0 && partnerTricks > 0 ? "Barbu's nil has failed; those tricks are bags, not books toward your bid. " : ""}${tip}` };
}
export function spadesGuidedReview(tricks: CompletedHandTrick[], bids: SpadesBidState) {
  const trick = tricks.at(-1);
  const facts = trick && spadesLearningTrick(trick);
  if (!facts) return null;
  const { winner, lead, player, trumped } = facts;
  const name = scoreSeatLabel(winner.seat);
  return { winning: `${name} ${winner.seat === "You" ? "win" : "wins"} with ${formatCardLabel(winner.card)}, ${trumped ? "the highest spade (trump)" : `the highest card in ${suits[lead.card.suit]}`}.`,
    scoring: spadesTrickFeedback(tricks, bids),
    choice: `${player.seat === lead.seat ? "You led" : player.card.suit === lead.card.suit ? "You followed suit with" : "You played off-suit with"} ${formatCardLabel(player.card)}. ${winner.seat === "You"
      ? bids.You === 0 ? "Your nil winner counts as a bag, not a book toward partner's bid." : "Your card won a book; whether it was needed depends on your side's bid."
      : winner.seat === "Tutor" ? bids.Tutor === 0 ? "Barbu won on nil; that trick adds a bag rather than covering your bid." : "Barbu won for your side, so you did not need to win personally."
      : "The opponents won; a losing trick is not automatically a poor decision when nil or bags matter."}`,
    next: tricks.length === 13 ? "All 13 tricks are played. The hand is scored below." : `${name} ${winner.seat === "You" ? "lead" : "leads"} next.` };
}

export function spadesGuidedRecommendation(tricks: CompletedHandTrick[], bids: SpadesBidState) {
  const action = spadesLearningRecommendation(tricks, bids);
  const summary = action === "nil" ? "You bid nil. Practise separating personal nil safety from the partnership's positive bid."
    : action === "cover-nil" ? "Barbu bid nil. Practise taking dangerous tricks away from partner and preserving cover when it is safe."
    : action === "attack-nil" ? "An opponent bid nil. Practise spotting when you can leave that player winning without risking your own bid."
    : action === "bid" ? "Your side fell short of its bid. Revisit estimating winners; missing a bid does not prove the original estimate was unreasonable."
    : action === "bags" ? "Your side collected extra books. Explore when avoiding a winner helps and when protecting nil is worth a bag."
    : "Your side covered its bid. Practise connecting bid points, bags and any nil bonus to the hand score.";
  return { action, summary };
}

export function spadesDecisionCopy(moment: SpadesDecisionMoment) {
  const played = formatCardLabel(moment.played), other = moment.alternative ? formatCardLabel(moment.alternative) : "";
  const actual = moment.actual, alternative = moment.alternativeOutcome;
  const comparison = actual && alternative ? `${played} left ${scoreSeatLabel(actual.winner)} winning; ${other} would have left ${scoreSeatLabel(alternative.winner)} winning instead.` : "";
  switch (moment.kind) {
    case "nil": return { action: "nil", title: "Protect your nil", summary: `${comparison} ${actual?.nilBroken === "You" ? "Your nil broke for -100, and the alternative would have kept it intact on this trick." : "You kept your nil intact on this trick; the alternative would have broken it."} ${actual?.nilBroken === "Tutor" || alternative?.nilBroken === "Tutor" ? "Barbu also bid nil, so the two nil targets compete here." : "Nil is scored separately from positive bids."}` };
    case "cover-nil": return { action: "cover-nil", title: "Cover Barbu's nil", summary: `${comparison} ${actual?.nilBroken === "Tutor" ? "Barbu's nil broke; the alternative would have covered it on this trick." : "You covered Barbu's nil on this trick."} Protecting nil can be worth a bag.` };
    case "attack-nil": return { action: "attack-nil", title: "Challenge an opposing nil", summary: `${comparison} ${actual?.nilBroken ? `${scoreSeatLabel(actual.nilBroken)} broke nil.` : `The alternative would have broken ${scoreSeatLabel(alternative!.nilBroken!)}'s nil.`} ${moment.before.won < moment.before.bid ? `Your side still needed ${moment.before.bid - moment.before.won} bid books, so there is a trade-off.` : "Your positive bid was already covered."}` };
    case "contract": return { action: "bid", title: "Work towards your bid", summary: `${comparison} Your side had ${moment.before.won}/${moment.before.bid} bid books. The actual choice took that to ${actual!.own.won}; the alternative would have taken it to ${alternative!.own.won}. ${actual!.own.nilTricks !== alternative!.own.nilTricks ? "Nil winners add bags, not bid books. " : ""}The rest of the hand still matters.` };
    case "bags": return { action: "bags", title: "Choose whether to take a bag", summary: `${comparison} Your positive bid was already covered. The actual choice left ${actual!.own.extra} hand bags, compared with ${alternative!.own.extra} for the alternative. Giving up a trick can also help the opponents, so avoiding a bag is not always best.` };
    case "match-plan": return { action: "match-plan", title: "Set or avoid bags", summary: `${comparison} ${actual!.bagPenalty !== alternative!.bagPenalty ? `Including carried bags, your side had incurred a ${actual!.bagPenalty}-point bag penalty by this trick, versus ${alternative!.bagPenalty} with the alternative. ` : ""}${actual!.opponentsSet !== alternative!.opponentsSet ? actual!.opponentsSet ? "The actual choice left too few tricks for the opponents to make their bid. " : "The opponents could still make their bid; the alternative would have made it impossible. " : ""}The hand still has to finish.` };
    case "save-trump": return { action: "save-trump", title: "Preserve a spade", summary: `${comparison} Both choices produce the same partnership books and bags on this trick. ${moment.played.suit === "S" ? `Playing ${other} instead keeps your spade for later.` : "You kept your spade for a later opportunity."}` };
    case "cheaper-win": return { action: "trump", title: "Win with enough", summary: `${played} took the trick. ${other} would also have won as the last card, leaving the higher card for later.` };
    case "counting": return { action: "counting", title: "Count the remaining spades", summary: `${played} led trump with ${moment.outsideTrumps} spades outside your hand. ${moment.outsideTrumps ? "Players holding spades must follow; consider whether you want to draw them." : "There were no other players' spades left to draw."}` };
  }
}

export function spadesHandRecommendation(tricks: CompletedHandTrick[], bids: SpadesBidState, review?: SpadesHandReview) {
  const preferred = review && spadesReviewMoments(review.moments).preferred;
  if (preferred) {
    const copy = spadesDecisionCopy(preferred);
    return { action: copy.action, summary: `Trick ${preferred.number}: ${copy.title}. Try this skill in a new position.` };
  }
  if (review && review.bid.chosen !== review.bid.estimate.bid) return { action: "bid-risk", summary: "Your locked bid differed from the hand estimate. Compare bidding risks using only your original cards." };
  if (review && review.bid.total !== 13) return { action: "bid-pressure", summary: "The four bids did not total thirteen. Explore how the available books affect the partnership targets." };
  return spadesGuidedRecommendation(tricks, bids);
}
