import { typescriptHandEngine } from "./handEngine";
import { transitionReviewedHand, type ReviewedHand } from "./reviewedHand";
import type { Suit, TableCard } from "./types";
import { buildTrumpMemoryQuestion, buildWhistWinnerQuestion, whistWinnerFocus, buildDangerMemoryQuestion,
  buildWhistMemoryQuestion, buildWhistVoidApplication, memoryAnswerCorrect, heartMemoryCheckpoints, whistMemoryCheckpoints,
  type MemoryAnswer, type MemoryExercise, type MemoryQuestion, type VoidApplicationQuestion } from "./cardCountingQuestions";

export const memoryHandDefinitions = {
  "heart-memory": { contract: "Hearts", offset: 101, checkpoints: heartMemoryCheckpoints },
  "high-card-memory": { contract: "Whist", offset: 17, checkpoints: whistMemoryCheckpoints },
  "danger-count": { contract: "No Queens", offset: 151, checkpoints: heartMemoryCheckpoints },
  "whist-memory": { contract: "Whist", offset: 51, checkpoints: whistMemoryCheckpoints }
} as const;

export type MemoryHandSession = ReviewedHand & {
  exercise: MemoryExercise; seed: number; answer: MemoryAnswer | null; checked: boolean; attempts: number; clean: number;
  memoryHidden: boolean; reviews: MemoryCheck[]; winnerFocus?: Suit; application?: VoidApplicationQuestion; applying?: boolean;
};
export type MemoryCheck = { question: MemoryQuestion; answer: MemoryAnswer; tricks: TableCard[][] };
export type MemoryEvent = { type: "answer"; answer: MemoryAnswer } | { type: "check" } | { type: "next" } | { type: "replay" };
export type MemoryHandEvent = MemoryEvent | { type: "play-card"; cardId: string };

export function startMemoryHand(exercise: MemoryExercise, seed: number): MemoryHandSession {
  const definition = memoryHandDefinitions[exercise];
  const fullHand = typescriptHandEngine(definition.contract)!.start({ seed });
  const winnerFocus = exercise === "high-card-memory" ? whistWinnerFocus(fullHand.playerHand, fullHand.whistTurnedTrump!.suit) : undefined;
  return { exercise, seed, fullHand, winnerFocus, fullHandReviewTrickCount: 0, answer: null, checked: false, attempts: 0, clean: 0, memoryHidden: false, reviews: [] };
}

function memoryCheckpoint(session: MemoryHandSession): { question: MemoryQuestion; application?: VoidApplicationQuestion } | null {
  const { exercise, fullHand, fullHandReviewTrickCount } = session;
  const definition = memoryHandDefinitions[exercise];
  if (fullHand.status === "complete" || !definition.checkpoints.includes(fullHandReviewTrickCount)) return null;
  const tricks = fullHand.completedTricks.map(trick => trick.cards);
  const seed = session.seed + definition.offset + tricks.length;
  switch (exercise) {
    case "heart-memory": return { question: buildTrumpMemoryQuestion(tricks, seed) };
    case "high-card-memory": {
      const stage = (["notice", "track", "apply"] as const)[whistMemoryCheckpoints.indexOf(fullHandReviewTrickCount)];
      return { question: buildWhistWinnerQuestion(stage, tricks, fullHand.playerHand, session.winnerFocus!, fullHand.whistTurnedTrump!.suit, seed) };
    }
    case "danger-count": return { question: buildDangerMemoryQuestion(tricks, seed) };
    case "whist-memory": {
      const trump = fullHand.whistTurnedTrump!.suit;
      const paired = !session.reviews.some(check => check.question.kind === "void_application")
        && buildWhistVoidApplication(tricks, trump, fullHand.playerHand);
      return paired ? { question: paired.recall, application: paired.question } : { question: buildWhistMemoryQuestion(tricks, trump, seed) };
    }
  }
}

export function memoryCheckpointQuestion(session: MemoryHandSession): MemoryQuestion | null {
  return memoryCheckpoint(session)?.question ?? null;
}

export function memoryHandQuestion(session: MemoryHandSession): MemoryQuestion | null {
  return session.memoryHidden ? session.applying ? session.application ?? null : memoryCheckpointQuestion(session) : null;
}

export function validMemoryAnswer(question: MemoryQuestion, answer: MemoryAnswer) {
  if ("options" in question) return typeof answer === "number" && question.options.includes(answer);
  if (question.kind === "void_spotter") return ["Tutor", "Left", "Right"].includes(String(answer));
  return typeof answer === "boolean";
}

export function transitionMemoryHand(session: MemoryHandSession, event: MemoryHandEvent): MemoryHandSession {
  if (event.type === "replay") return startMemoryHand(session.exercise, session.seed);
  if (session.fullHand.status === "complete") return session;
  const question = memoryHandQuestion(session);
  if (event.type === "next" && !session.memoryHidden) {
    const checkpoint = memoryCheckpoint(session);
    if (checkpoint) return { ...session, memoryHidden: true, application: checkpoint.application };
  }
  if (event.type === "answer") return !question || session.checked || !validMemoryAnswer(question, event.answer)
    ? session : { ...session, answer: event.answer };
  if (event.type === "check") return !question || session.checked || session.answer === null ? session
    : { ...session, checked: true, attempts: session.attempts + Number(question.kind !== "void_application"),
      clean: session.clean + Number(question.kind !== "void_application" && memoryAnswerCorrect(question, session.answer)),
      reviews: [...session.reviews, { question, answer: session.answer, tricks: session.fullHand.completedTricks.map(trick => trick.cards) }] };
  if (event.type === "next" && session.application && !session.applying && session.checked) {
    return { ...session, applying: true, answer: null, checked: false };
  }
  if (event.type === "next" && (!session.fullHandReviewTrickCount || (question && !session.checked))) return session;
  const engine = typescriptHandEngine(session.fullHand.contract)!;
  const next = transitionReviewedHand(session, event.type === "next" ? { type: "next-trick" } : event, engine);
  return next === session ? session : { ...next, answer: null, checked: false, memoryHidden: false, application: undefined, applying: false };
}
