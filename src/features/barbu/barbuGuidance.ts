import { barbuTrickPoints, isBarbuTrickContract } from "../../domain/barbuRules";
import { trickWinner } from "../../domain/trickTakingRules";
import { barbuLearningSelection, dominoLearningSelection, type BarbuLearningPosition, type dominoLearningPosition,
  type DominoLearningMove } from "../../domain/barbuLearning";
import type { FullHandContract, Suit } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import { barbuDecisionMoment, barbuPreferredDecision, type BarbuDecisionMoment } from "../../domain/barbuDecisionReview";
import { guidedLessons } from "../../lessons/catalog";

export const barbuContractGoals: Partial<Record<FullHandContract, string>> = {
  "No Hearts": "Avoid hearts: each costs 2 points, except the ace, which costs 6.",
  "No Queens": "Avoid taking queens. Each queen costs 6 points.",
  "King of Hearts": "Avoid capturing the king of hearts: it costs 20 points.",
  "No Last Two": "Tricks 12 and 13 cost 10 and 20 points. Earlier tricks are free.",
  "No Tricks": "Avoid every trick. Each trick you win costs 2 points.",
  "Hearts Trumps": "Win tricks for 5 points each. Hearts are trumps, not penalties.",
  Domino: "Empty your hand by opening suits with sevens and building outwards. Finishing order scores +45, +20, +5, then -5."
};
const suitName = (suit: Suit) => ({ C: "clubs", D: "diamonds", H: "hearts", S: "spades" })[suit];

export function barbuGuidance(position: BarbuLearningPosition, selectedId = "") {
  const { contract, currentTrick: trick, playerHand: hand, trickNumber } = position;
  const led = trick[0]?.card.suit;
  const follows = led && hand.some(card => card.suit === led);
  const winner = trickWinner(trick, contract === "Hearts Trumps" ? "H" : null);
  const winningRule = contract === "Hearts Trumps" ? "The highest heart wins; if none is played, the highest card in the first suit wins."
    : "Only cards in the first suit can win; the highest one takes the trick.";
  const rule = !led ? "You lead. Choose any card; the winner leads the next trick."
    : follows ? `You must follow ${suitName(led)}.` : `You have no ${suitName(led)}. You may play any card.`;
  let tip = contract === "Hearts Trumps"
    ? follows ? "Try to win within the led suit. You may not trump while you can follow suit."
      : "A heart beats plain suits; if a heart is already winning, you need a higher heart. Save trumps when they cannot win."
    : contract === "No Last Two" && trickNumber < 12
      ? "These early tricks cost nothing. Look for chances to shed high cards and keep low exits for the last two tricks."
      : !led ? "Consider a low lead. High cards risk taking control before other players can discard penalties."
      : follows ? "Consider playing below the current winner. A forced winning card is legal even when it costs points."
      : "You cannot win off suit without trumps. Consider discarding a dangerous card while someone else wins.";
  const selected = barbuLearningSelection(position, selectedId);
  if (selected) {
    const { card, winner: next, last, playerLed, points, reward } = selected;
    const result = playerLed ? `${formatCardLabel(card)} starts a ${suitName(card.suit)} trick; later cards decide who wins.`
      : `${formatCardLabel(card)} leaves ${scoreSeatLabel(next.seat)} ${last ? "winning" : "ahead so far"} with ${formatCardLabel(next.card)}. ${last ? "" : "Players still to act can change the winner. "}`;
    const stake = points ? `${points} ${reward ? "reward" : "penalty"} points ${last ? "go to the trick winner." : "are currently at stake."}`
      : contract === "No Last Two" ? "This trick scores nothing; keep low exits for tricks 12 and 13."
      : last ? "This completed trick contains no penalty cards."
      : "No penalty card is showing yet; later players may add one.";
    const goal = reward ? "You want to win this reward."
      : points && !playerLed && next.seat === "You" ? `${last ? "Your card takes this penalty." : "Your card would take this penalty if it remains the winner."} A forced winner is not a mistake.`
      : points ? "Your aim is to leave the penalty with another player."
      : contract === "No Last Two" ? "" : "Consider who will lead next.";
    const comparison = isBarbuTrickContract(contract) ? barbuDecisionMoment(contract, hand, trick, selectedId, trickNumber) : undefined;
    tip = `${result} ${stake} ${goal}${comparison ? ` ${barbuDecisionCopy(comparison).summary}` : ""}`;
  }
  return { rule: `${barbuContractGoals[contract]} ${rule}${trickNumber === 1 ? ` ${winningRule}` : ""}`, tip: selected ? tip
    : `${tip}${winner ? ` ${scoreSeatLabel(winner.seat)} currently leads with ${formatCardLabel(winner.card)}${trick.length < 3 ? "; players still to act can change that" : ""}.` : ""}` };
}

export function barbuDecisionCopy(moment: BarbuDecisionMoment) {
  const actual = formatCardLabel(moment.actual.card), alternative = formatCardLabel(moment.alternative.card);
  const score = (choice: BarbuDecisionMoment["actual"]) => `${scoreSeatLabel(choice.winner)}: ${choice.points} ${moment.contract === "Hearts Trumps" ? "reward" : "penalty"} points`;
  const action = moment.contract === "Hearts Trumps" ? "barbu-win-enough"
    : moment.contract === "No Last Two" ? "barbu-late-exits"
    : moment.contract === "No Tricks" ? "barbu-lose-tricks"
    : moment.kind === "score" ? guidedLessons.find(lesson => lesson.contract === moment.contract)!.id : "barbu-shed-danger";
  const title = moment.kind === "score" ? "Compare the points" : moment.kind === "discard" ? "Shed the danger"
    : moment.kind === "economy" ? "Win with enough" : "Keep a low exit";
  return { action, title, summary: `${actual} (${score(moment.actual)}). ${alternative} would give ${score(moment.alternative)}. ${moment.kind === "score"
    ? "The alternative improves your score on this trick." : moment.kind === "discard" ? "The alternative safely removes more penalty points from your hand."
      : moment.kind === "economy" ? "The lower winner preserves the higher card." : "The higher card leaves a lower exit for later."}` };
}

export function barbuHandSuggestion(contract: FullHandContract, decisions: BarbuDecisionMoment[]) {
  const preferred = barbuPreferredDecision(decisions);
  if (preferred) {
    const copy = barbuDecisionCopy(preferred);
    return { action: copy.action, summary: `Trick ${preferred.number}: ${copy.title}. Practise a fresh position with the same goal.` };
  }
  const lesson = guidedLessons.find(lesson => lesson.contract === contract);
  return lesson ? { action: lesson.id, summary: contract === "Domino"
    ? "Revisit opening a lane and unblocking your own cards. Finishing place alone does not grade each placement."
    : `Revisit ${contract}. The hand score alone does not show whether a better legal play was available.` } : undefined;
}

export function barbuGuidedReview(position: BarbuLearningPosition, number: number) {
  const trick = position.completedTricks[number - 1];
  if (!trick || !isBarbuTrickContract(position.contract)) return null;
  const winner = trickWinner(trick.cards, position.contract === "Hearts Trumps" ? "H" : null)!;
  const points = barbuTrickPoints(position.contract, trick.cards, number);
  const trumped = position.contract === "Hearts Trumps" && winner.card.suit === "H";
  const player = trick.cards.find(play => play.seat === "You")!.card;
  const led = trick.cards[0];
  return { winning: `${scoreSeatLabel(winner.seat)} ${winner.seat === "You" ? "win" : "wins"} with ${formatCardLabel(winner.card)}, the highest ${trumped ? "trump" : `card of the led suit (${suitName(led.card.suit)})`}.`,
    scoring: `${points} ${position.contract === "Hearts Trumps" ? "reward" : "penalty"} points${points ? ` for ${scoreSeatLabel(winner.seat)}` : " in this trick"}.`,
    choice: `You ${led.seat === "You" ? "led" : player.suit === led.card.suit ? "followed suit with" : "were void and played"} ${formatCardLabel(player)}. ${position.contract === "Hearts Trumps"
      ? winner.seat === "You" ? "You collected a reward trick; winning is the object in this contract." : "The reward went to another player; losing alone does not prove a better legal card was available."
      : !points ? position.contract === "No Last Two" ? "This early trick costs nothing; the penalties are on tricks 12 and 13." : "No penalty card was captured in this trick."
      : winner.seat === "You" ? "You collected this penalty. A forced winner is not automatically a poor decision."
      : "You avoided this trick's penalty; it belongs to the winner, not the player who discarded it."}`,
    next: number === 13 ? "All 13 tricks are complete." : `${scoreSeatLabel(winner.seat)} ${winner.seat === "You" ? "lead" : "leads"} next.` };
}

export function dominoGuidance(position: ReturnType<typeof dominoLearningPosition>, selectedId = "") {
  const { playerHand, legalCardIds, startRank = "7" } = position;
  const selection = dominoLearningSelection(position, selectedId);
  return { rule: `Open suits with ${startRank}. Extend an end by one rank; no gaps. Pass only when no card fits.`,
    tip: selection ? `${formatCardLabel(selection.card)} ${selection.opensSuit ? `opens ${suitName(selection.card.suit)}` : `extends ${suitName(selection.card.suit)} by one rank`}. ${selection.finishes
      ? "This empties your hand and fixes your finishing place."
      : selection.newlyLegalCards.length ? `It opens ${selection.newlyLegalCards.map(formatCardLabel).join(" and ")} in your hand. You must wait for your next turn; opponents act first.`
      : "You shed one card, but no other held card opens immediately."}`
      : !playerHand.length ? "You are out. Pass to let the remaining players finish; your place is already fixed."
      : !legalCardIds.length ? "No card in your hand fits yet. Pass and watch which ends become available."
      : selectedId ? "That card does not fit the current layout. Choose a highlighted card; you cannot leave a gap or pass while a placement is available."
      : "Consider a placement that opens a route to other cards in your hand. You cannot see what the other players hold." };
}

export function dominoGuidedMove(move: DominoLearningMove) {
  return !move.card ? move.remaining ? "You passed because none of your cards fitted the layout." : "You were already out; passing left your finishing place unchanged."
    : `You placed ${formatCardLabel(move.card)}. ${move.openedCards.length ? `That opened ${move.openedCards.map(formatCardLabel).join(" and ")} in your own hand for a later turn. ` : "It did not immediately open another card in your hand. "}${move.remaining ? `${move.remaining} cards remained in your hand.` : "Your hand was empty, fixing your finishing place."}`;
}
