import type { MemoryQuestion, MemoryExercise, CountingExercise, MemoryAnswer } from "../../domain/cardCountingQuestions";
import type { MemoryCheck, MemoryHandSession } from "../../domain/cardCountingSession";
import { isCourtCard, memoryAnswerCorrect } from "../../domain/cardCountingQuestions";
import type { Card, TableCard } from "../../domain/types";
import type { DecisionReview } from "../../lessons/decisionReview";
import type { DrillResult } from "../../lessons/drillDecision";
import { partnershipTrickCounts } from "../../domain/trickTakingScore";
import { heartsScoredSeatPenalties } from "../../domain/heartsSession";
import { seatPenaltiesForTricks } from "../../domain/trickTakingScore";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel, formatPointCount } from "../../presentation/scorePresentation";
export const suitNames = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };
export const memoryPresentation = {
  "heart-memory": { title: "Heart memory hand", game: "Black Lady", target: "Target heart card", count: "Heart count answer options", specific: "Heart card answer options", seen: "Hearts seen so far" },
  "high-card-memory": { title: "Three amigos memory", game: "Whist", target: "Target high card", count: "High card count answers", specific: "High card answer options", seen: "High cards seen so far" },
  "danger-count": { title: "Danger cards", game: "No Queens", target: "Target queen", count: "Danger card count answers", specific: "Danger card specific answers", seen: "Queens seen so far" },
  "whist-memory": { title: "Whist memory hand", game: "Whist", target: "Target whist card", count: "Whist count answer options", specific: "Whist card answer options", seen: "Trumps seen so far" }
} satisfies Record<MemoryExercise, { title: string; game: string; target: string; count: string; specific: string; seen: string }>;

export function memoryQuestionHeading(
  question: MemoryQuestion,
  isDanger = false,
  isHighCard = false
) {
  if (question.kind === "count") {
    return isDanger ? "How many queens appeared?" : isHighCard ? "How many high cards appeared?" : "How many hearts appeared?";
  }
  if (question.kind === "specific") {
    return isDanger ? "Did this queen appear?" : isHighCard ? "Did this high card appear?" : "Did this heart appear?";
  }
  if (question.kind === "trump_count") {
    return "How many trumps appeared?";
  }
  if (question.kind === "void_spotter") {
    return "Who is void?";
  }
  if (question.kind === "boss_card") {
    return "Find the highest unplayed card";
  }

  return "Did this trump appear?";
}


export function memoryAnswerText(
  question: MemoryQuestion,
  isDanger = false,
  isHighCard = false
) {
  if (question.kind === "count") {
    return isDanger
      ? `${question.answer} queens have been played so far.`
      : isHighCard
        ? `${question.answer} high cards have been played so far.`
        : realisticTrumpQuestionAnswerText(question);
  }
  if (question.kind === "specific") {
    if (isHighCard) {
      return question.answer
        ? `Yes. ${formatCardLabel(question.targetCard)} was played.`
        : `No. ${formatCardLabel(question.targetCard)} was not played.`;
    }

    return isDanger
      ? question.answer
        ? `Yes. ${formatCardLabel(question.targetCard)} was played.`
        : `No. ${formatCardLabel(question.targetCard)} was not played.`
      : realisticTrumpQuestionAnswerText(question);
  }
  if (question.kind === "trump_count") {
    return `${question.answer} ${suitNames[question.trumpSuit].toLowerCase()} trumps have been played so far.`;
  }
  if (question.kind === "void_spotter") {
    const names = question.answers.map(scoreSeatLabel).join(" and ");
    return `${names} ${question.answers.length === 1 ? "is" : "are"} void in ${suitNames[question.targetSuit]}. Any of these players is a correct answer.`;
  }
  if (question.kind === "boss_card") {
    return question.answer
      ? `Yes. ${formatCardLabel(question.targetCard)} is the highest unplayed card in that suit.`
      : `No. ${formatCardLabel(question.highestCard)} is the highest unplayed card in that suit.`;
  }

  return question.answer
    ? `Yes. ${formatCardLabel(question.targetCard)} was played.`
    : `No. ${formatCardLabel(question.targetCard)} was not played.`;
}


function realisticTrumpQuestionAnswerText(question: Extract<MemoryQuestion, { kind: "count" | "specific" }>) {
  if (question.kind === "count") {
    return `${question.answer} hearts have been played so far.`;
  }

  return question.answer
    ? `Yes. ${formatCardLabel(question.targetCard)} was played.`
    : `No. ${formatCardLabel(question.targetCard)} was not played.`;
}


export function memoryEvidence(exercise: CountingExercise, question: MemoryQuestion, tricks: TableCard[][]): DecisionReview["groups"][number] {
  const cards = tricks.flatMap(trick => trick.map(play => play.card));
  if (question.kind === "void_spotter") {
    const proof = tricks.filter(trick => trick[0]?.card.suit === question.targetSuit && trick.some(play => question.answers.includes(play.seat) && play.card.suit !== question.targetSuit));
    const examples = [...new Set(question.answers.map(seat => proof.find(trick => trick.some(play => play.seat === seat && play.card.suit !== question.targetSuit))!))].flat();
    return { label: `Evidence of voids in ${suitNames[question.targetSuit]}`, cards: examples.map(play => play.card),
      captions: Object.fromEntries(examples.map(play => [play.card.id, `${scoreSeatLabel(play.seat)}${play.card.suit !== question.targetSuit ? " · off suit" : ""}`])), preserveOrder: true };
  }
  if (question.kind === "boss_card") return { label: `Played ${suitNames[question.targetCard.suit]}`, cards: cards.filter(card => card.suit === question.targetCard.suit) };
  const tracked = exercise === "high-card-memory" ? cards.filter(isCourtCard) : exercise === "danger-count" ? cards.filter(card => card.rank === "Q")
    : cards.filter(card => card.suit === (question.kind === "trump_count" ? question.trumpSuit : question.kind === "trump_specific" ? question.targetCard.suit : "H"));
  return { label: exercise === "trump-count" ? "Hearts in this segment" : memoryPresentation[exercise].seen, cards: tracked };
}

export function memoryAnswerLabel(answer: MemoryAnswer) {
  return typeof answer === "boolean" ? answer ? "Yes" : "No" : typeof answer === "number" ? String(answer) : scoreSeatLabel(answer);
}

export function memoryCheckReview(exercise: CountingExercise, check: MemoryCheck): { result: DrillResult; review: DecisionReview } {
  const { question, answer, tricks } = check;
  const clean = memoryAnswerCorrect(question, answer);
  const danger = exercise === "danger-count", high = exercise === "high-card-memory";
  const explanation = exercise === "trump-count" && question.kind === "count" ? `${question.answer} hearts appeared in this segment.` : memoryAnswerText(question, danger, high);
  return { result: { contract: "Card Counting", cardLabel: memoryAnswerLabel(answer), outcome: clean ? "good" : "risky", clean, reason: "rules_check" },
    review: { title: memoryQuestionHeading(question, danger, high), prompt: question.prompt, explanation,
      groups: [...("targetCard" in question ? [{ label: "Question card", cards: [question.targetCard] }] : []), memoryEvidence(exercise, question, tricks)] } };
}

export function memoryResult(session: MemoryHandSession) {
  const sharp = session.clean === session.attempts && session.attempts > 0;
  const partnership = session.fullHand.contract === "Whist";
  const danger = session.exercise === "danger-count";
  const penalties = seatPenaltiesForTricks(session.fullHand.completedTricks);
  const score = partnership ? partnershipTrickCounts(session.fullHand.completedTricks).playerSide
    : danger ? penalties.You : heartsScoredSeatPenalties(penalties).You;
  const titles = {
    "heart-memory": sharp ? "Sharp heart memory" : "Heart memory hand complete",
    "high-card-memory": sharp ? "High cards remembered" : "High card hand complete",
    "danger-count": sharp ? "Clean queen memory" : "Danger cards hand complete",
    "whist-memory": sharp ? "Sharp Whist memory" : "Whist memory hand complete"
  };
  return { title: titles[session.exercise],
    summary: sharp ? "You finished the hand and answered every memory check correctly."
      : "Hand complete. Review the cards you missed, then try another hand.",
    scoreLabel: partnership ? "Your side" : danger ? "Queen penalty" : "Hearts score",
    score: partnership ? `${score} ${score === 1 ? "trick" : "tricks"}` : formatPointCount(score)
  };
}
