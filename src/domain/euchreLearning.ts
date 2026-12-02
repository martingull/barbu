import { euchreCardRank, euchreEffectiveSuit, euchreSide, euchrePartner, euchreTrickWinner, isLeftBower, legalEuchreCards, scoreEuchreHand,
  type EuchreContract, type EuchrePlay } from "./euchreRules";
import { advanceEuchreOpponents, chooseEuchreAction, euchreCallChoices, euchreCardCost, euchreDiscardOrder } from "./euchrePolicy";
import { createEuchreSession, euchrePosition, transitionEuchreSession, type EuchreAction, type EuchrePosition, type EuchreSession } from "./euchreSession";
import type { Card, Suit } from "./types";

export type EuchreQuestion = {
  kind: "winner" | "pickup" | "alone" | "bower" | "follow" | "call" | "discard" | "partner" | "score" | "win-enough";
  hand: Card[]; trump: Suit; upcard?: Card; round?: 1 | 2; dealer?: 0 | 1 | 2 | 3;
  trick?: EuchrePlay[]; contract?: EuchreContract; makerTricks?: number;
};
export type EuchreAnswer = { good: boolean; illegal: boolean; reason: "followed_suit" | "off_suit" | "trick_winner" | "bid_selection" | "contract_target"; recommended: string };
export function euchreQuestionPosition(question: EuchreQuestion): EuchrePosition {
  return { viewer: 2, dealer: question.dealer ?? 1, turn: 2, phase: question.kind === "call" ? "calling" : question.kind === "discard" ? "discard" : "playing",
    round: question.round ?? 1, hand: question.hand, upcard: question.upcard ?? question.hand[0],
    contract: question.contract ?? { maker: 2, trump: question.trump, alone: false }, inactiveSeat: null,
    calls: [], currentTrick: question.trick ?? [], completedTricks: [], cardsRemaining: [5, 5, question.hand.length, 5] };
}
export function euchreRecommendedChoice(question: EuchreQuestion): string {
  if (question.kind === "winner") {
    const winner = euchreTrickWinner(question.trick ?? [], question.trump);
    if (winner === undefined) throw Error("A winner question needs a trick.");
    return String(winner);
  }
  if (question.kind === "pickup") return String(question.dealer ?? 1);
  if (question.kind === "alone") {
    const choice = chooseEuchreAction(euchreQuestionPosition({ ...question, kind: "call" }));
    return choice.type === "call" && choice.alone ? "alone" : "partner";
  }
  if (question.kind === "bower") {
    const trumps = question.hand.filter(card => euchreEffectiveSuit(card, question.trump) === question.trump);
    if (!trumps.length) throw Error("A bower question needs at least one trump.");
    return [...trumps].sort((a, b) => euchreCardRank(b, question.trump) - euchreCardRank(a, question.trump))[0].id;
  }
  if (question.kind === "follow") return legalEuchreCards(question.hand, question.trick ?? [], question.trump)[0].id;
  if (question.kind === "win-enough") return [...legalEuchreCards(question.hand, question.trick!, question.trump)]
    .filter(card => euchreTrickWinner([...question.trick!, { seat: 2, card }], question.trump) === 2)
    .sort((a,b) => euchreCardRank(a, question.trump) - euchreCardRank(b, question.trump))[0].id;
  if (question.kind === "discard") return euchreDiscardOrder(question.hand, question.trump)[0].id;
  if (question.kind === "score") {
    if (!question.contract || question.makerTricks === undefined) throw Error("A score question needs the full contract and trick total.");
    const result = scoreEuchreHand(question.contract, question.makerTricks);
    return `${result.winner}:${result.points}`;
  }
  const action = chooseEuchreAction(euchreQuestionPosition(question));
  return action.type === "pass" ? "pass" : action.type === "call" ? action.trump : action.type === "play-card" ? action.cardId : "";
}
export function evaluateEuchreAnswer(question: EuchreQuestion, selected: string): EuchreAnswer {
  const recommended = euchreRecommendedChoice(question);
  const legal = question.kind === "call" ? selected === "pass" || euchreCallChoices(euchreQuestionPosition(question)).some(choice => choice.trump === selected)
    : question.kind === "winner" || question.kind === "pickup" ? ["0", "1", "2", "3"].includes(selected)
    : question.kind === "alone" ? ["partner", "alone"].includes(selected)
    : question.kind === "follow" || question.kind === "partner" || question.kind === "win-enough" ? legalEuchreCards(question.hand, question.trick ?? [], question.trump).some(card => card.id === selected)
    : question.kind === "score" ? /^[01]:[124]$/.test(selected) : question.hand.some(card => card.id === selected);
  const reason = question.kind === "call" || question.kind === "discard" || question.kind === "alone" || question.kind === "pickup" ? "bid_selection"
    : question.kind === "score" ? "contract_target" : question.kind === "bower" || question.kind === "winner" ? "trick_winner" : legal ? "followed_suit" : "off_suit";
  let good = legal && selected === recommended;
  if (question.kind === "follow") good = legal;
  if (question.kind === "partner" && legal) {
    const position = euchreQuestionPosition(question);
    const bestCost = euchreCardCost(question.hand.find(card => card.id === recommended)!, question.trump);
    good = euchreCardCost(question.hand.find(card => card.id === selected)!, question.trump) === bestCost;
    // Keep the position public; never grade by inventing the remaining hands.
    if (position.currentTrick.length !== 3) throw Error("Partnership exercises require South to act last.");
  }
  return { good, illegal: !legal, reason, recommended };
}

export type EuchreGuidedEvent = Exclude<EuchreAction, { type: "next-hand" }>;
export type EuchreGuidedSession = { session: EuchreSession };
export function createEuchreGuidedSession(seed: number): EuchreGuidedSession {
  return { session: advanceEuchreOpponents(createEuchreSession(seed)) };
}
export function transitionEuchreGuidedSession(state: EuchreGuidedSession, action: EuchreGuidedEvent): EuchreGuidedSession {
  if (["complete", "passed_out"].includes(state.session.hand.phase)) return state;
  if (action.type !== "next-trick" && state.session.hand.turn !== 2) throw Error("Wait for your turn.");
  return { session: advanceEuchreOpponents(transitionEuchreSession(state.session, action)) };
}
export const replayEuchreGuidedSession = (state: EuchreGuidedSession) => createEuchreGuidedSession(state.session.initialSeed);

export function euchreCallLearning(position: EuchrePosition, trump: Suit, alone: boolean) {
  if (position.phase !== "calling" || position.turn !== position.viewer) return null;
  if (!euchreCallChoices(position).some(choice => choice.trump === trump)) return null;
  const picksUp = position.round === 1 && position.dealer === position.viewer;
  const six = [...position.hand, position.upcard];
  const cards = picksUp ? six.filter(card => card.id !== euchreDiscardOrder(six, trump)[0].id) : position.hand;
  const estimate = chooseEuchreAction(position);
  return { trump, alone, picksUp, trumps: cards.filter(card => euchreEffectiveSuit(card, trump) === trump).length,
    rightBower: cards.some(card => card.rank === "J" && card.suit === trump), leftBower: cards.some(card => isLeftBower(card, trump)),
    outsideAces: cards.filter(card => card.rank === "A" && euchreEffectiveSuit(card, trump) !== trump).length,
    recommended: estimate.type === "call" ? estimate.trump : null,
    recommendedAlone: estimate.type === "call" && Boolean(estimate.alone) };
}

export function euchreDiscardLearning(position: EuchrePosition, id: string) {
  if (position.phase !== "discard" || position.turn !== position.viewer || !position.contract) return null;
  const card = position.hand.find(card => card.id === id);
  if (!card) return null;
  const trump = position.contract.trump, suit = euchreEffectiveSuit(card, trump), kept = position.hand.filter(card => card.id !== id);
  return { card, suit, trump: suit === trump, bower: card.rank === "J" && suit === trump,
    outsideAce: card.rank === "A" && suit !== trump, voided: !kept.some(card => euchreEffectiveSuit(card, trump) === suit),
    keptTrumps: kept.filter(card => euchreEffectiveSuit(card, trump) === trump).length };
}

export function euchreLearningSelection(position: EuchrePosition, id: string) {
  if (position.phase !== "playing" || position.turn !== position.viewer || position.inactiveSeat === position.viewer || !position.contract) return null;
  const trump = position.contract.trump;
  const card = legalEuchreCards(position.hand, position.currentTrick, trump).find(card => card.id === id);
  if (!card) return null;
  const cards = [...position.currentTrick, { seat: position.viewer, card }];
  const winner = euchreTrickWinner(cards, trump)!;
  return { card, winner, previousWinner: euchreTrickWinner(position.currentTrick, trump),
    leadSuit: euchreEffectiveSuit(cards[0].card, trump), effectiveSuit: euchreEffectiveSuit(card, trump),
    leftBower: isLeftBower(card, trump), playerLed: !position.currentTrick.length,
    partnerWinning: winner === euchrePartner(position.viewer), last: cards.length === (position.inactiveSeat === null ? 4 : 3) };
}

export function euchreLearningRecommendation(position: EuchrePosition) {
  if (!position.contract) return position.round === 2 ? "second" : "order";
  const trump = position.contract.trump;
  if (position.contract.alone) return "alone";
  if (position.completedTricks.some(trick => trick.cards.some(play => isLeftBower(play.card, trump)))) return "follow";
  if (position.completedTricks.some(trick => {
    const index = trick.cards.findIndex(play => play.seat === position.viewer);
    return index > 0 && euchreTrickWinner(trick.cards.slice(0, index), trump) === euchrePartner(position.viewer);
  })) return "partner";
  if (position.completedTricks.some(trick => trick.cards.some(play => play.card.rank === "J" && play.card.suit === trump))) return "bowers";
  return position.round === 2 ? "second" : position.contract.maker === position.viewer ? "order" : "score";
}
