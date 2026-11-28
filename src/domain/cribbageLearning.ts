import { advanceCribbageOpponent, createCribbageSession, transitionCribbageSession, cribbageComplete, cribbageDealer,
  cribbageCards, countCribbageHand, countCribbagePeg, cribbageValue, suggestCribbageDiscard,
  type CribbageAction, type CribbageSession, type CribbageScore } from "./cribbage";
import { standardDeck } from "./deck";

export type CribbageQuestion =
  | { kind: "value"; hand: string[] }
  | { kind: "count"; hand: string[]; starter: string; crib: boolean }
  | { kind: "peg"; run: string[]; card: string; last?: boolean }
  | { kind: "discard"; hand: string[]; ownCrib: boolean };
export function cribbageQuestionAnswer(question: CribbageQuestion): string {
  switch (question.kind) {
    case "value": return String(cribbageValue(question.hand[0]));
    case "count": return String(countCribbageHand(question.hand, question.starter, question.crib).total);
    case "peg": {
      const score = countCribbagePeg(question.run, question.card);
      return String(score.points + (question.last && score.total !== 31 ? 1 : 0));
    }
    case "discard": {
      return suggestCribbageDiscard(question.hand, question.ownCrib).sort().join(",");
    }
  }
}
export function cribbageQuestionCount(question: CribbageQuestion): CribbageScore | null {
  return question.kind === "count" ? countCribbageHand(question.hand, question.starter, question.crib) : null;
}
export function cribbageQuestionChoices(question: CribbageQuestion): string[] {
  const answer = cribbageQuestionAnswer(question);
  if (question.kind === "discard") {
    const pairs = [answer, question.hand.slice(0, 2).sort().join(","), question.hand.slice(-2).sort().join(","), question.hand.slice(1, 3).sort().join(",")];
    return [...new Set(pairs)].slice(0, 3).sort();
  }
  return [...new Set([Math.max(0, Number(answer) - 2), Number(answer), Number(answer) + 2, Number(answer) + 1])].slice(0, 3).map(String);
}

export type CribbageLearningPosition = {
  phase: "crib" | "pegging" | "counting" | "over";
  hand: string[]; run: string[]; count: number; ownCrib: boolean; playerTurn: boolean;
};
export function cribbageLearningPosition(session: CribbageSession): CribbageLearningPosition {
  return { phase: session.review ? "counting" : session.game.phase,
    hand: session.review ? [] : cribbageCards(session.game.hands[session.player]).map(card => card.id),
    run: session.review ? [] : cribbageCards(session.game.run.map(play => play.card)).map(card => card.id),
    count: session.review ? 0 : session.game.count, ownCrib: (session.review ? 1 - session.review.rows[0].seat : cribbageDealer(session)) === session.player,
    playerTurn: !session.review && session.game.toPlay === session.player };
}

export function cribbageDiscardLearning(position: CribbageLearningPosition, selected: readonly string[]) {
  if (position.phase !== "crib" || !position.playerTurn || selected.length !== 2 || new Set(selected).size !== 2
    || !selected.every(id => position.hand.includes(id))) return null;
  const kept = position.hand.filter(id => !selected.includes(id));
  if (kept.length !== 4) return null;
  // The estimate excludes only the six known cards, never the concealed starter or opponent hand.
  const totals = standardDeck().filter(card => !position.hand.includes(card.id)).map(card => countCribbageHand(kept, card.id).total);
  return { discarded: [...selected], kept, ownCrib: position.ownCrib, minimum: Math.min(...totals), maximum: Math.max(...totals) };
}

export function cribbagePegLearning(position: CribbageLearningPosition, selected: string) {
  if (position.phase !== "pegging" || !position.playerTurn || !position.hand.includes(selected)
    || position.count + cribbageValue(selected) > 31) return null;
  const score = countCribbagePeg(position.run, selected);
  return { card: selected, before: position.count, value: cribbageValue(selected), after: score.total,
    points: score.points, reasons: [...score.why] };
}

export type CribbageGuidedMoment =
  | { kind: "discard"; choice: NonNullable<ReturnType<typeof cribbageDiscardLearning>> }
  | { kind: "peg"; choice: NonNullable<ReturnType<typeof cribbagePegLearning>>; earned: number; reasons: string[] };
export type CribbageGuidedSession = { session: CribbageSession; review: CribbageGuidedMoment | null; moments: CribbageGuidedMoment[]; finished: boolean };

export const cribbageGuidedComplete = (state: CribbageGuidedSession) => state.finished;
export function createCribbageGuidedSession(seed: number): CribbageGuidedSession {
  return { session: advanceCribbageOpponent(createCribbageSession(seed)), review: null, moments: [], finished: false };
}

function peggingScore(session: CribbageSession): number {
  if (!session.review) return session.game.scores[session.player];
  const first = session.review.rows[0];
  return first.scores[session.player] - (first.seat === session.player ? first.count.total : 0);
}

export function transitionCribbageGuidedSession(state: CribbageGuidedSession, action: CribbageAction): CribbageGuidedSession {
  if (state.finished) throw Error("This guided deal is complete.");
  if (state.review) {
    if (action.type !== "continue") throw Error("Read the move review before continuing.");
    const session = advanceCribbageOpponent(state.session);
    return { ...state, session, review: null, finished: cribbageComplete(session) };
  }
  const counting = state.session.review;
  if (counting && counting.index === counting.rows.length - 1) {
    if (action.type !== "continue") throw Error("Finish reading the final count.");
    return { ...state, finished: true };
  }
  if (action.type !== "continue" && state.session.game.toPlay !== state.session.player) throw Error("Wait for your turn.");
  const position = cribbageLearningPosition(state.session);
  const discard = action.type === "discard" ? cribbageDiscardLearning(position, action.cards) : null;
  const peg = action.type === "play" ? cribbagePegLearning(position, action.card) : null;
  const played = transitionCribbageSession(state.session, action);
  const earned = peg ? peggingScore(played) - peggingScore(state.session) : 0;
  const moment: CribbageGuidedMoment | null = discard ? { kind: "discard", choice: discard }
    : peg ? { kind: "peg", choice: peg, earned,
      reasons: [...peg.reasons, ...(earned > peg.points ? [state.session.game.pegged.length === 7 ? "last card" : "go"] : [])] } : null;
  const review = moment && !played.review && !cribbageComplete(played) ? moment : null;
  const session = review ? played : advanceCribbageOpponent(played);
  return { session, review, moments: moment ? [...state.moments, moment] : state.moments, finished: cribbageComplete(session) };
}
export const replayCribbageGuidedSession = (state: CribbageGuidedSession) => createCribbageGuidedSession(state.session.seed);

export function cribbageLearningRecommendation(state: CribbageGuidedSession) {
  if (state.moments.some(moment => moment.kind === "peg" && moment.reasons.some(reason => reason === "go" || reason === "last card" || reason === "thirty-one"))) return "go";
  if (state.moments.some(moment => moment.kind === "peg" && moment.choice.points > 0)) return "pegging";
  return state.moments.some(moment => moment.kind === "discard" && !moment.choice.ownCrib) ? "discard" : "hand";
}
