import type { MemoryQuestion, MemoryExercise, MemoryAnswer, VoidApplicationQuestion } from "../../domain/cardCountingQuestions";
import type { MemoryCheck, MemoryHandSession } from "../../domain/cardCountingSession";
import { memoryAnswerCorrect } from "../../domain/cardCountingQuestions";
import { cardRank } from "../../domain/trickTakingRules";
import type { MemorySkillAction } from "../../lessons/card-counting/skills";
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
  "heart-memory": { game: "Black Lady", target: "Target heart card", count: "Heart count answer options", specific: "Heart card answer options", seen: "Hearts seen so far" },
  "high-card-memory": { game: "Whist", target: "Question card", count: "Highest card options", specific: "Winner tracking options", seen: "Cards played in this suit" },
  "danger-count": { game: "No Queens", target: "Target queen", count: "Danger card count answers", specific: "Danger card specific answers", seen: "Queens seen so far" },
  "whist-memory": { game: "Whist", target: "Target whist card", count: "Whist count answer options", specific: "Whist card answer options", seen: "Trumps seen so far" }
} satisfies Record<MemoryExercise, { game: string; target: string; count: string; specific: string; seen: string }>;

export function memoryQuestionHeading(
  question: MemoryQuestion,
  isDanger = false
) {
  if (question.kind === "count") {
    return isDanger ? "How many queens appeared?" : "How many hearts appeared?";
  }
  if (question.kind === "specific") {
    return isDanger ? "Did this queen appear?" : "Did this heart appear?";
  }
  if (question.kind === "trump_count") {
    return "How many trumps appeared?";
  }
  if (question.kind === "void_spotter") {
    return "Who is void?";
  }
  if (question.kind === "void_application") return "Is the lead safe from a trump?";
  if (question.kind === "winner_notice") return "Notice a high card";
  if (question.kind === "winner_track") return "Find the highest card left";
  if (question.kind === "winner_apply") return "Could a higher card beat yours?";
  if (question.kind === "boss_card") {
    return "Find the highest unplayed card";
  }

  return "Did this trump appear?";
}


export function memoryAnswerText(
  question: MemoryQuestion,
  isDanger = false
) {
  if (question.kind === "count") {
    return isDanger
      ? `${question.answer} queens have been played so far.`
      : realisticTrumpQuestionAnswerText(question);
  }
  if (question.kind === "specific") {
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
  if (question.kind === "void_application") {
    const name = scoreSeatLabel(question.opponent);
    if (question.clue === "void-in-trump") return `Yes. ${name} has no trumps, so they cannot trump your lead.`;
    if (question.clue === "all-trumps-known") return "Yes. Every trump has been played or is in your hand.";
    return `No. ${name} can trump if they still hold a ${suitNames[question.trumpSuit].slice(0, -1)}. A void doesn't tell you which other cards they hold.`;
  }
  if (question.kind === "winner_track") {
    if (!question.highestCard) return `All thirteen ${suitNames[question.suit]} have been played.`;
    const high = formatCardLabel(question.highestCard);
    return `${high} is the highest still unplayed. ${question.held ? "It's in your hand." : "Every higher card in that suit has been played."}`;
  }
  if (question.kind === "winner_apply") {
    if (question.higherCard) return `Yes. ${formatCardLabel(question.higherCard)} is still unplayed and can beat your card in that suit.`;
    const high = `${formatCardLabel(question.targetCard)} is the highest card left in its suit.`;
    return `No. ${high}${question.trumpRisk ? " A player out of that suit could still trump it." : " It wins if you lead it."}`;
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

export function voidApplicationPrompt(question: VoidApplicationQuestion) {
  const name = scoreSeatLabel(question.opponent);
  const suit = suitNames[question.targetSuit];
  const trump = suitNames[question.trumpSuit];
  const clue = question.clue === "void-in-trump" ? `${name} is out of ${trump}, too.`
    : question.clue === "all-trumps-known" ? "Every trump has been played or is in your hand." : `Some trumps (${trump}) are still unaccounted for.`;
  return `${name} is out of ${suit}. ${clue} If the highest remaining ${suit.slice(0, -1)} is led, can you rule out ${name} trumping it?`;
}


function realisticTrumpQuestionAnswerText(question: Extract<MemoryQuestion, { kind: "count" | "specific" }>) {
  if (question.kind === "count") {
    return `${question.answer} hearts have been played so far.`;
  }

  return question.answer
    ? `Yes. ${formatCardLabel(question.targetCard)} was played.`
    : `No. ${formatCardLabel(question.targetCard)} was not played.`;
}


export function memoryEvidence(exercise: MemoryExercise, question: MemoryQuestion, tricks: TableCard[][]): DecisionReview["groups"][number] {
  const cards = tricks.flatMap(trick => trick.map(play => play.card));
  if (question.kind === "void_spotter") {
    const proof = tricks.filter(trick => trick[0]?.card.suit === question.targetSuit && trick.some(play => question.answers.includes(play.seat) && play.card.suit !== question.targetSuit));
    const examples = [...new Set(question.answers.map(seat => proof.find(trick => trick.some(play => play.seat === seat && play.card.suit !== question.targetSuit))!))].flat();
    return { label: `Evidence of voids in ${suitNames[question.targetSuit]}`, cards: examples.map(play => play.card),
      captions: Object.fromEntries(examples.map(play => [play.card.id, `${scoreSeatLabel(play.seat)}${play.card.suit !== question.targetSuit ? " · off suit" : ""}`])), preserveOrder: true };
  }
  if (question.kind === "void_application") {
    const suits = question.clue === "void-in-trump" ? [question.targetSuit, question.trumpSuit] : [question.targetSuit];
    const proof = suits.flatMap(suit => {
      const trick = tricks.find(candidate => candidate[0]?.card.suit === suit
        && candidate.some(play => play.seat === question.opponent && play.card.suit !== suit));
      return (trick ?? []).map((play, index) => ({ card: play.card,
        caption: `${scoreSeatLabel(play.seat)}${index === 0 ? " · led" : play.seat === question.opponent ? " · off suit" : ""}` }));
    });
    return { label: "The off-suit clue", cards: proof.map(play => play.card),
      captions: Object.fromEntries(proof.map(play => [play.card.id, play.caption])), preserveOrder: true };
  }
  if (question.kind === "boss_card") return { label: `Played ${suitNames[question.targetCard.suit]}`, cards: cards.filter(card => card.suit === question.targetCard.suit) };
  if (question.kind === "winner_notice" || question.kind === "winner_track" || question.kind === "winner_apply") {
    const suit = question.kind === "winner_track" ? question.suit : question.targetCard.suit;
    const threshold = question.kind === "winner_track" ? question.answer + 1
      : cardRank(question.targetCard) + Number(question.kind === "winner_apply");
    return { label: `Played ${suitNames[suit]}`, cards: cards.filter(card => card.suit === suit && cardRank(card) >= threshold).sort((a, b) => cardRank(b) - cardRank(a)), preserveOrder: true };
  }
  const tracked = exercise === "danger-count" ? cards.filter(card => card.rank === "Q")
    : cards.filter(card => card.suit === (question.kind === "trump_count" ? question.trumpSuit : question.kind === "trump_specific" ? question.targetCard.suit : "H"));
  return { label: memoryPresentation[exercise].seen, cards: tracked };
}

export function memoryAnswerLabel(answer: MemoryAnswer, question?: MemoryQuestion) {
  if (question?.kind === "winner_track" && typeof answer === "number") {
    if (!answer) return "None";
    const rank = ["J", "Q", "K", "A"][answer - 11] ?? String(answer);
    return formatCardLabel({ rank, suit: question.suit });
  }
  return typeof answer === "boolean" ? answer ? "Yes" : "No" : typeof answer === "number" ? String(answer) : scoreSeatLabel(answer);
}

export function memoryCheckReview(exercise: MemoryExercise, check: MemoryCheck): { result: DrillResult; review: DecisionReview } {
  const { question, answer, tricks } = check;
  const clean = memoryAnswerCorrect(question, answer);
  const danger = exercise === "danger-count";
  const explanation = memoryAnswerText(question, danger);
  const evidence = memoryEvidence(exercise, question, tricks);
  return { result: { contract: "Card Counting", cardLabel: memoryAnswerLabel(answer, question), outcome: clean ? "good" : "risky", clean, reason: "rules_check" },
    review: { title: memoryQuestionHeading(question, danger), prompt: question.kind === "void_application" ? voidApplicationPrompt(question) : question.prompt, explanation,
      groups: [...("targetCard" in question ? [{ label: "Question card", cards: [question.targetCard] }] : []),
        ...(evidence.cards.length || (question.kind !== "winner_track" && question.kind !== "winner_apply") ? [evidence] : [])] } };
}

export function memoryApplicationResult(reviews: readonly MemoryCheck[]): { label: string; message: string; revisit?: { action: MemorySkillAction; label: string } } | undefined {
  const missedWinnerCheck = reviews.some(({ question, answer }) => question.kind.startsWith("winner_") && !memoryAnswerCorrect(question, answer));
  if (missedWinnerCheck) return { label: "Tracking a winner", message: "Work down from the ace, ruling out cards that have already been played.",
    revisit: { action: "highest-remaining", label: "Revisit Highest card left" } };
  const index = reviews.findIndex(check => check.question.kind === "void_application");
  if (index < 1) return undefined;
  const recall = reviews[index - 1], application = reviews[index];
  if (!memoryAnswerCorrect(recall.question, recall.answer)) {
    return { label: "Using a void", message: "Revisit how an off-suit play shows a player is out of the led suit.",
      revisit: { action: "find-voids", label: "Revisit Spot a void" } };
  }
  if (!memoryAnswerCorrect(application.question, application.answer)) {
    return { label: "Using a void", message: "You spotted the void. Before calling a lead safe, check whether that opponent could still have a trump." };
  }
  return { label: "Using a void", message: "You spotted the void and used it to judge whether the lead was safe from a trump." };
}

export function memoryResult(session: MemoryHandSession) {
  const sharp = session.clean === session.attempts && session.attempts > 0;
  const partnership = session.fullHand.contract === "Whist";
  const danger = session.exercise === "danger-count";
  const penalties = seatPenaltiesForTricks(session.fullHand.completedTricks);
  const score = partnership ? partnershipTrickCounts(session.fullHand.completedTricks).playerSide
    : danger ? penalties.You : heartsScoredSeatPenalties(penalties).You;
  const titles = {
    "heart-memory": "Sharp heart memory",
    "high-card-memory": "Winner tracked",
    "danger-count": "Clean queen memory",
    "whist-memory": "Sharp Whist memory"
  };
  return { title: sharp ? titles[session.exercise] : "Hand complete",
    summary: sharp ? "You finished the hand and answered every memory check correctly."
      : "Hand complete. Review the cards you missed, then try another hand.",
    scoreLabel: partnership ? "Your side" : danger ? "Queen penalty" : "Hearts score",
    score: partnership ? `${score} ${score === 1 ? "trick" : "tricks"}` : formatPointCount(score)
  };
}
