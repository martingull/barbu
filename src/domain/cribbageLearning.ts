import { advanceCribbageOpponent, createCribbageSession, transitionCribbageSession, cribbageComplete, cribbageDealer,
  cribbageCards, countCribbageHand, countCribbagePeg, cribbageValue, suggestCribbageDiscard,
  type CribbageAction, type CribbageSession, type CribbageScore, type CribbageReview } from "./cribbage";
import { standardDeck } from "./deck";

export type CribbageQuestion =
  | { kind: "value"; hand: string[] }
  | { kind: "count"; hand: string[]; starter: string; crib: boolean }
  | { kind: "peg"; run: string[]; card: string; last?: boolean }
  | { kind: "discard"; hand: string[]; ownCrib: boolean }
  | { kind: "peg-choice"; run: string[]; hand: string[] }
  | { kind: "keep-choice"; hand: string[]; ownCrib: boolean; pairs: [string, string][] };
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
    case "peg-choice": return pegChoices(pegQuestionPosition(question)).sort((a,b) => b.points - a.points)[0].card;
    case "keep-choice": return question.pairs.map(pair => cribbageDiscardLearning(keepQuestionPosition(question), pair)!)
      .sort((a,b) => b.mean - a.mean)[0].discarded.sort().join(",");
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
  if (question.kind === "peg-choice") return [...question.hand];
  if (question.kind === "keep-choice") return question.pairs.map(pair => [...pair].sort().join(","));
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
  return { discarded: [...selected], kept, ownCrib: position.ownCrib, minimum: Math.min(...totals), maximum: Math.max(...totals),
    mean: totals.reduce((sum, points) => sum + points, 0) / totals.length };
}

function pegChoices(position: CribbageLearningPosition) {
  return position.hand.flatMap(card => { const choice = cribbagePegLearning(position, card); return choice ? [choice] : []; });
}
export function pegQuestionPosition(question: Extract<CribbageQuestion, { kind: "peg-choice" }>): CribbageLearningPosition {
  return { phase: "pegging", hand: question.hand, run: question.run,
    count: question.run.reduce((sum,id) => sum + cribbageValue(id), 0), ownCrib: false, playerTurn: true };
}
export function keepQuestionPosition(question: Extract<CribbageQuestion, { kind: "keep-choice" }>): CribbageLearningPosition {
  return { phase: "crib", hand: question.hand, run: [], count: 0, ownCrib: question.ownCrib, playerTurn: true };
}
type PegChoice = NonNullable<ReturnType<typeof cribbagePegLearning>>;
type DiscardChoice = NonNullable<ReturnType<typeof cribbageDiscardLearning>>;
export function cribbagePegAlternative(position: CribbageLearningPosition, selected: string): PegChoice | undefined {
  const actual = cribbagePegLearning(position, selected);
  if (!actual) return;
  return pegChoices(position).sort((a,b) => b.points - a.points || a.card.localeCompare(b.card))
    .find(choice => choice.points > actual.points);
}

export function cribbageDiscardAlternative(position: CribbageLearningPosition, selected: readonly string[]): DiscardChoice | undefined {
  const actual = cribbageDiscardLearning(position, selected);
  if (!actual) return;
  const choices = position.hand.flatMap((first,index) => position.hand.slice(index + 1).map(second =>
    cribbageDiscardLearning(position, [first, second])!));
  return choices.sort((a,b) => b.mean - a.mean || a.discarded.join(",").localeCompare(b.discarded.join(",")))
    .find(choice => choice.mean > actual.mean);
}

export function cribbageQuestionCorrect(question: CribbageQuestion, answer: string) {
  if (!cribbageQuestionChoices(question).includes(answer)) return false;
  if (question.kind === "peg-choice") {
    const position = pegQuestionPosition(question), choice = cribbagePegLearning(position, answer);
    return Boolean(choice && choice.points === Math.max(...pegChoices(position).map(move => move.points)));
  }
  if (question.kind === "keep-choice") {
    const position = keepQuestionPosition(question), choice = cribbageDiscardLearning(position, answer.split(","));
    return Boolean(choice && choice.mean === Math.max(...question.pairs.map(pair => cribbageDiscardLearning(position, pair)!.mean)));
  }
  return answer === cribbageQuestionAnswer(question);
}

export function cribbagePegLearning(position: CribbageLearningPosition, selected: string) {
  if (position.phase !== "pegging" || !position.playerTurn || !position.hand.includes(selected)
    || position.count + cribbageValue(selected) > 31) return null;
  const score = countCribbagePeg(position.run, selected);
  return { card: selected, before: position.count, value: cribbageValue(selected), after: score.total,
    points: score.points, reasons: [...score.why] };
}

export type CribbageGuidedMoment =
  | { kind: "discard"; choice: DiscardChoice; alternative?: DiscardChoice }
  | { kind: "peg"; choice: PegChoice; alternative?: PegChoice; run: string[]; earned: number; reasons: string[] };
export type CribbageHandReview = { moments: CribbageGuidedMoment[]; counting: CribbageReview | null };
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

function cribbageLearningMoment(previous: CribbageSession, played: CribbageSession, action: CribbageAction): CribbageGuidedMoment | null {
  const position = cribbageLearningPosition(previous);
  if (action.type === "discard") {
    const choice = cribbageDiscardLearning(position, action.cards);
    return choice ? { kind: "discard", choice, alternative: cribbageDiscardAlternative(position, action.cards) } : null;
  }
  if (action.type !== "play") return null;
  const choice = cribbagePegLearning(position, action.card);
  if (!choice) return null;
  const earned = peggingScore(played) - peggingScore(previous);
  return { kind: "peg", choice, alternative: cribbagePegAlternative(position, action.card), run: position.run, earned,
    reasons: [...choice.reasons, ...(earned > choice.points ? [previous.game.pegged.length === 7 ? "last card" : "go"] : [])] };
}

export function cribbageReviewDeal(session: CribbageSession) {
  return session.review && session.game.phase !== "over" ? session.game.deal - 1 : session.game.deal;
}

// The engine already records accepted moves. Reconstruct only the final deal,
// with the actual counting rows (including a finish before all rows score).
export function cribbageCompletedReview(session: CribbageSession): CribbageHandReview {
  if (!session.review && !cribbageComplete(session)) return { moments: [], counting: null };
  if (session.review && session.review.index < session.review.rows.length - 1) return { moments: [], counting: null };
  const deal = cribbageReviewDeal(session);
  const moments: CribbageGuidedMoment[] = [];
  let counting: CribbageReview | null = null, replay = createCribbageSession(session.seed, session.opponentProfile);
  for (const action of session.events) {
    const next = transitionCribbageSession(replay, action);
    if (!replay.review && replay.game.deal === deal) {
      if (replay.game.toPlay === replay.player) {
        const moment = cribbageLearningMoment(replay, next, action);
        if (moment) moments.push(moment);
      }
      if (next.review) counting = next.review;
    }
    replay = next;
  }
  return { moments, counting: session.review ?? counting };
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
  const played = transitionCribbageSession(state.session, action);
  const moment = cribbageLearningMoment(state.session, played, action);
  const review = moment && !played.review && !cribbageComplete(played) ? moment : null;
  const session = review ? played : advanceCribbageOpponent(played);
  return { session, review, moments: moment ? [...state.moments, moment] : state.moments, finished: cribbageComplete(session) };
}
export const replayCribbageGuidedSession = (state: CribbageGuidedSession) => createCribbageGuidedSession(state.session.seed);

export function cribbageLearningRecommendation(state: Pick<CribbageGuidedSession, "moments">) {
  if (state.moments.some(moment => moment.kind === "peg" && moment.alternative)) return "peg-choice";
  if (state.moments.some(moment => moment.kind === "discard" && moment.alternative)) return "keep-choice";
  if (state.moments.some(moment => moment.kind === "peg" && moment.reasons.some(reason => reason === "go" || reason === "last card" || reason === "thirty-one"))) return "go";
  if (state.moments.some(moment => moment.kind === "peg" && moment.choice.points > 0)) return "pegging";
  return state.moments.some(moment => moment.kind === "discard" && !moment.choice.ownCrib) ? "discard" : "hand";
}
