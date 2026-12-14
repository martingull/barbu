import { typescriptHandEngine } from "./handEngine";
import { transitionReviewedHand, type ReviewedHand } from "./reviewedHand";
import type { TableCard } from "./types";
import { buildTrumpMemoryQuestion, buildCourtMemoryQuestion, buildDangerMemoryQuestion,
  buildWhistMemoryQuestion, memoryAnswerCorrect, heartMemoryCheckpoints, whistMemoryCheckpoints,
  type MemoryAnswer, type MemoryExercise, type MemoryQuestion } from "./cardCountingQuestions";

export const memoryHandDefinitions = {
  "heart-memory": { contract: "Hearts", offset: 101, checkpoints: heartMemoryCheckpoints },
  "high-card-memory": { contract: "Whist", offset: 17, checkpoints: whistMemoryCheckpoints },
  "danger-count": { contract: "No Queens", offset: 151, checkpoints: heartMemoryCheckpoints },
  "whist-memory": { contract: "Whist", offset: 51, checkpoints: whistMemoryCheckpoints }
} as const;

export type MemoryHandSession = ReviewedHand & {
  exercise: MemoryExercise; seed: number; answer: MemoryAnswer | null; checked: boolean; attempts: number; clean: number;
  memoryHidden: boolean; reviews: MemoryCheck[];
};
export type MemoryCheck = { question: MemoryQuestion; answer: MemoryAnswer; tricks: TableCard[][] };
export type MemoryEvent = { type: "answer"; answer: MemoryAnswer } | { type: "check" } | { type: "next" } | { type: "replay" };
export type MemoryHandEvent = MemoryEvent | { type: "play-card"; cardId: string };

export function startMemoryHand(exercise: MemoryExercise, seed: number): MemoryHandSession {
  const definition = memoryHandDefinitions[exercise];
  const fullHand = typescriptHandEngine(definition.contract)!.start({ seed });
  return { exercise, seed, fullHand, fullHandReviewTrickCount: 0, answer: null, checked: false, attempts: 0, clean: 0, memoryHidden: false, reviews: [] };
}

export function memoryCheckpointQuestion(session: MemoryHandSession): MemoryQuestion | null {
  const { exercise, fullHand, fullHandReviewTrickCount } = session;
  const definition = memoryHandDefinitions[exercise];
  if (fullHand.status === "complete" || !definition.checkpoints.includes(fullHandReviewTrickCount)) return null;
  const tricks = fullHand.completedTricks.map(trick => trick.cards);
  const seed = session.seed + definition.offset + tricks.length;
  switch (exercise) {
    case "heart-memory": return buildTrumpMemoryQuestion(tricks, seed);
    case "high-card-memory": return buildCourtMemoryQuestion(tricks, seed);
    case "danger-count": return buildDangerMemoryQuestion(tricks, seed);
    case "whist-memory": return buildWhistMemoryQuestion(tricks, fullHand.whistTurnedTrump!.suit, seed);
  }
}

export function memoryHandQuestion(session: MemoryHandSession): MemoryQuestion | null {
  return session.memoryHidden ? memoryCheckpointQuestion(session) : null;
}

export function validMemoryAnswer(question: MemoryQuestion, answer: MemoryAnswer) {
  if (question.kind === "count" || question.kind === "trump_count") return typeof answer === "number" && question.options.includes(answer);
  if (question.kind === "void_spotter") return ["Tutor", "Left", "Right"].includes(String(answer));
  return typeof answer === "boolean";
}

export function transitionMemoryHand(session: MemoryHandSession, event: MemoryHandEvent): MemoryHandSession {
  if (event.type === "replay") return startMemoryHand(session.exercise, session.seed);
  if (session.fullHand.status === "complete") return session;
  const question = memoryHandQuestion(session);
  if (event.type === "next" && !session.memoryHidden && memoryCheckpointQuestion(session)) return { ...session, memoryHidden: true };
  if (event.type === "answer") return !question || session.checked || !validMemoryAnswer(question, event.answer)
    ? session : { ...session, answer: event.answer };
  if (event.type === "check") return !question || session.checked || session.answer === null ? session
    : { ...session, checked: true, attempts: session.attempts + 1, clean: session.clean + Number(memoryAnswerCorrect(question, session.answer)),
      reviews: [...session.reviews, { question, answer: session.answer, tricks: session.fullHand.completedTricks.map(trick => trick.cards) }] };
  if (event.type === "next" && (!session.fullHandReviewTrickCount || (question && !session.checked))) return session;
  const engine = typescriptHandEngine(session.fullHand.contract)!;
  const next = transitionReviewedHand(session, event.type === "next" ? { type: "next-trick" } : event, engine);
  return next === session ? session : { ...next, answer: null, checked: false, memoryHidden: false };
}
