import { bridgeLearningCounts, bridgeLearningTrick, bridgeLearningSelection, bridgeLearningRecommendation,
  bridgeLearningAuction, type BridgeLearningPosition, type BridgeAuctionLearningPosition } from "../../domain/bridgeLearning";
import { bridgeCallLongLabel, bridgeSideForSeat } from "../../domain/bridgeAuction";
import { trickWinner } from "../../domain/trickTakingRules";
import type { BridgeContractState, CompletedHandTrick, Suit } from "../../domain/types";
import { formatCardLabel, suitSymbol } from "../../presentation/cardDisplay";
import { bridgeSeatLabel } from "./bridgePresentation";
import { explainBridgeCall } from "./bridgeBidExplanation";
import { bridgeBiddingSystems } from "../../domain/bridgeSystems";
import { bridgeCardDecision, bridgeReviewMoments, type BridgeBoardReview, type BridgeCardMoment } from "../../domain/bridgeDecisionReview";
import type { BridgeSession } from "../../domain/bridgeSession";
import { bridgeDefinitionFor } from "../../games/bridge";

const suitName = (suit: Suit) => ({ C: "clubs", D: "diamonds", H: "hearts", S: "spades" })[suit];
export function bridgeAuctionGuidance(position: BridgeAuctionLearningPosition, selectedCall: string, includeSuggestion = true) {
  const facts = bridgeLearningAuction(position, selectedCall);
  const shape = (["S", "H", "D", "C"] as Suit[]).map(suit => `${facts.shape[suit]}${suitSymbol(suit)}`).join(" · ");
  const meaning = explainBridgeCall(selectedCall, position.calls, "You", position.system);
  let explanation = `Selected ${bridgeCallLongLabel(selectedCall)}: ${meaning}`;
  if (facts.notrump) explanation += ` Your ${facts.points} high-card points ${facts.notrump.pointsFit ? "fit" : "do not fit"} the ${facts.notrump.low}-${facts.notrump.high} opening range. Your hand is ${facts.balanced ? "balanced" : "not balanced"}: the balanced patterns are 4-3-3-3, 4-4-3-2 and 5-3-3-2 in any suit order.`;
  if (position.system === "standard-american" && facts.opening && selectedCall === "1NT" && facts.notrump?.pointsFit && facts.balanced && Math.max(facts.shape.H, facts.shape.S) >= 5)
    explanation += " Opening the major is our beginner agreement for finding a fit early. Opening 1NT is legal but another partnership may give it priority.";
  if (facts.major) explanation += ` You hold ${facts.major.length} cards in that major; this system's normal opening length is ${facts.major.minimum}+.`;
  if (includeSuggestion && facts.suggested && selectedCall !== facts.suggested) explanation += ` The teaching policy suggests ${bridgeCallLongLabel(facts.suggested)} from your visible cards. A different legal call is not automatically a rules error.`;
  return { result: `Your hand: ${facts.points} high-card points (A=4, K=3, Q=2, J=1). Suit lengths: ${shape} (${facts.balanced ? "balanced" : "unbalanced"}).`, explanation,
    rule: "A bid promises six plus its level in tricks, with a trump suit or no trump. A new bid must outrank the last; a pass leaves it unchanged.",
    lastCall: facts.lastCall ? `Your last call was ${bridgeCallLongLabel(facts.lastCall.call)}. ${explainBridgeCall(facts.lastCall.call, facts.lastCall.before, "You", position.system)}` : undefined,
    agreement: bridgeBiddingSystems[position.system].name };
}

export function bridgeControlSummary(contract: BridgeContractState) {
  if (contract.declarer === "You") return "You are South declarer. Choose from South and, on its turn, North's exposed dummy. Declarer directs both hands.";
  if (contract.dummy === "You") return "You are South dummy. North declares automatically at this practice table; you choose South's exposed cards. At a club table, North would direct dummy.";
  return `You defend as South with North as partner. ${bridgeSeatLabel(contract.declarer)} declares; ${bridgeSeatLabel(contract.dummy)} is the exposed dummy after the opening lead. Choose only South's cards.`;
}

function bridgeTurnGuidance(position: BridgeLearningPosition) {
  const { contract, currentTrick, activeHand, currentPlayer } = position;
  const led = currentTrick[0]?.card.suit;
  const role = currentPlayer === contract.dummy ? "dummy" : currentPlayer === contract.declarer ? "declarer" : "defender";
  const rule = `${bridgeSeatLabel(currentPlayer)} (${role}) plays. ${!led ? "Lead any card."
    : activeHand.some(card => card.suit === led) ? `Follow ${suitName(led)} from this hand.`
    : `This hand has no ${suitName(led)}; any card is legal. You do not have to trump.`}`;
  const counts = bridgeLearningCounts(position.completedTricks, contract);
  const trump = contract.strain === "NT" ? null : contract.strain;
  const winning = trickWinner(currentTrick, trump);
  const partnerWinning = winning && currentPlayer !== "Unknown" && bridgeSideForSeat(winning.seat) === bridgeSideForSeat(currentPlayer);
  let tip = partnerWinning ? "Your partnership is ahead in this trick. Consider saving strength; players still to act may change the winner."
    : currentTrick.length === 3 ? "You play last. Look for the cheapest winner; if none can win, preserve useful cards."
    : role === "defender" ? position.dummyHand ? "Support partner's lead and use dummy's exposed cards to judge which honours are still missing."
      : "Dummy is still hidden. Consider the auction and your own suit lengths when choosing the opening lead."
    : "Count likely winners in your hand and dummy, and preserve entries between them. A finesse offers a chance, not a guaranteed trick.";
  if (contract.dummy === "You") tip = "North declares and plays automatically at this table; you choose South dummy's cards. In club play, declarer directs dummy. Follow suit from South; North's hand remains hidden.";
  else if (role === "dummy") tip = "As declarer, choose from dummy's hand now, not your own. " + tip;
  tip += ` ${contract.strain === "NT" ? "No suit is trump." : `${suitName(contract.strain)} are trump.`} Declarer has ${counts.declarer}/${contract.target} tricks; defense needs ${14 - contract.target} to defeat the contract.`;
  return { rule, tip };
}

export function bridgeGuidance(position: BridgeLearningPosition, selectedId = "") {
  const guidance = bridgeTurnGuidance(position);
  const selection = bridgeLearningSelection(position, selectedId);
  if (!selection || position.currentPlayer === "Unknown") return guidance;
  const { contract, currentPlayer } = position;
  const { card, winner, previousWinner, last, playerLed, trumped } = selection;
  const ours = bridgeSideForSeat(winner.seat) === bridgeSideForSeat(currentPlayer);
  const counts = bridgeLearningCounts(position.completedTricks, contract);
  const label = formatCardLabel(card), name = bridgeSeatLabel(winner.seat);
  const declaring = bridgeSideForSeat(currentPlayer) === bridgeSideForSeat(contract.declarer);
  const target = counts.defenders > 13 - contract.target ? "The defense has defeated the contract; further tricks still affect the score."
    : declaring ? counts.needed ? `Declarer needs ${counts.needed} more tricks for the contract.` : "The contract target is met; overtricks still count."
    : `Defense needs ${14 - contract.target - counts.defenders} more tricks to defeat the contract.`;
  let choice = playerLed ? `${label} leads ${suitName(card.suit)}. A lead alone cannot guarantee who wins.`
    : winner.seat === currentPlayer ? `${label} ${trumped ? previousWinner?.card.suit === contract.strain ? "overtrumps" : "wins with trump" : "beats the led-suit cards shown"}.`
    : `${label} leaves ${name}'s ${formatCardLabel(winner.card)} ahead${trumped ? " with trump" : " in the led suit"}.`;
  if (!playerLed) choice += `${last ? "" : " Players still to act may change the winner."} ${ours ? "Your partnership" : "The other partnership"} would take ${last ? "this trick." : "the trick if this winner holds."}`;
  const moment = bridgeCardDecision(position, selectedId);
  if (moment?.alternative) choice += ` ${formatCardLabel(moment.alternative)} would ${moment.kind === "partner-ahead" ? "leave your partnership ahead" : "win this trick for your side"} instead.`;
  else if (moment?.kind === "entry") choice += ` ${formatCardLabel(moment.entry!)} in the other hand offers a possible entry.`;
  else if (moment?.kind === "trump-lead") choice += ` ${moment.outsideTrumps} trumps remain outside the visible hands.`;
  const control = contract.dummy === "You" ? "North directs dummy at a club; here you choose South's cards. "
    : currentPlayer === contract.dummy ? "Choose from North dummy, not your South hand. " : "";
  return { rule: guidance.rule, tip: `${control}${choice} ${target}` };
}

export function bridgeGuidedReview(tricks: CompletedHandTrick[], contract: BridgeContractState) {
  const last = tricks.at(-1);
  const facts = last && bridgeLearningTrick(last, contract);
  if (!facts) return null;
  const counts = bridgeLearningCounts(tricks, contract);
  const controlled = contract.declarer === "You" ? ["You", contract.dummy] : ["You"];
  const choices = last!.cards.filter(play => controlled.includes(play.seat)).map(play =>
    `${bridgeSeatLabel(play.seat)}${play.seat === contract.dummy ? " dummy" : ""} ${play === last!.cards[0] ? "led" : play.card.suit === last!.cards[0].card.suit ? "followed suit with" : "played off-suit with"} ${formatCardLabel(play.card)}`);
  return {
    winning: `${bridgeSeatLabel(facts.winner.seat)} wins with ${formatCardLabel(facts.winner.card)}, the highest ${facts.trumped ? "trump" : "card of the led suit"}.`,
    scoring: `${facts.declaring ? "Declarer" : "Defense"} takes the trick. Declarer: ${counts.declarer}/${contract.target}; defense: ${counts.defenders}. ${counts.defenders > 13 - contract.target ? "The defense has defeated the contract." : counts.needed ? `${counts.needed} more needed by declarer.` : "The contract target is reached."}`,
    choice: `${choices.join("; ")}. ${bridgeSideForSeat(facts.winner.seat) === "NS"
      ? "The trick stayed with your partnership; you need not win it with South personally."
      : "East-West took this trick. The outcome alone does not show whether a better legal play was available."}`,
    next: tricks.length === 13 ? "All 13 tricks are complete. The final score also depends on the contract, doubles and vulnerability."
      : `${bridgeSeatLabel(facts.winner.seat)} leads next.`
  };
}

export function bridgeGuidedRecommendation(tricks: CompletedHandTrick[], contract?: BridgeContractState) {
  const action = bridgeLearningRecommendation(tricks, contract);
  const summary = action === "bidding" ? "Passing out is a legitimate result, not a failed lesson. Revisit how strength and shape guide an opening bid."
    : action === "dummy" ? "Dummy's role mattered in this board. Practise choosing from the correct hand while keeping declarer and dummy separate."
    : action === "defense" ? "You defended as South with North as partner. Explore supporting partner's winners and using dummy's exposed cards."
    : "You played the declaring side. Practise preserving entries between declarer and dummy while building the tricks needed for the contract.";
  return { action, summary };
}

export function bridgeCardReviewCopy(moment: BridgeCardMoment) {
  const played = `${bridgeSeatLabel(moment.seat)}'s ${formatCardLabel(moment.played)}`;
  const alternative = moment.alternative ? formatCardLabel(moment.alternative) : "";
  switch (moment.kind) {
    case "target": return { title: "Contract pressure", summary: moment.alternative
      ? `${played} lost the trick. ${alternative} would have won it for your side, at a point where one more trick could make or defeat the contract. Later tricks still affect the score.`
      : `${played} left your side with the trick needed to ${moment.targetSide === "declarer" ? "make" : "defeat"} the contract. Further tricks still affect the score.` };
    case "missed-win": return { title: "A winning alternative", summary: `${played} left East-West winning. As last to play, ${alternative} would have won this trick for North-South. Keeping it for later may still be a reasonable plan.` };
    case "cheaper-win": return { title: "Win with enough", summary: `${played} won. ${alternative} would also have won as the last card, leaving the higher card for another trick.` };
    case "partner-ahead": return { title: "Keep the other hand ahead", summary: `${played} overtook the other North-South hand. ${alternative} would have left your side winning, with the other hand on lead. Taking control yourself might still be useful.` };
    case "trump-lead": return { title: "Trump management", summary: `${played} led trump with ${moment.outsideTrumps} trumps outside the visible hands. ${moment.outsideTrumps ? "Trump holders must follow; consider whether drawing trumps helps your plan." : "There were no unseen trumps left to draw."}` };
    case "entry": return { title: "Reach the other hand", summary: `${played} led towards ${formatCardLabel(moment.entry!)} in the other visible hand, which also held a high card in another suit. This offers a possible entry; the actual trick and remaining trumps matter.` };
  }
}

export function bridgeBoardRecommendation(session: BridgeSession, review: BridgeBoardReview) {
  const { auction, preferred } = bridgeReviewMoments(review);
  const fallback = bridgeGuidedRecommendation(session.fullHand.completedTricks,
    session.view === "fullHand" ? session.fullHand.bridgeContract : undefined);
  const useAuction = auction && (auction.call !== auction.suggested || !preferred && session.view === "fullHand");
  const recommendation = useAuction ? { action: auction.action, summary: `Auction call ${auction.number}: compare your ${bridgeCallLongLabel(auction.call)} with the teaching policy under the selected agreement.` }
    : preferred ? { action: preferred.action, summary: `Trick ${preferred.number}: ${bridgeCardReviewCopy(preferred).title}. Practise this skill in a new position.` } : fallback;
  const available = bridgeDefinitionFor(session.biddingSystem).learnSteps;
  const legacy = useAuction ? auction.action === "notrump-choice" ? "responding" : "bidding"
    : preferred?.action === "suit-declarer" ? "declarer" : preferred?.action === "suit-defense" ? "defense" : fallback.action;
  return { ...recommendation, action: available.some(step => step.action === recommendation.action) ? recommendation.action : legacy };
}
