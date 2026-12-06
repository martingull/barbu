import { standardDeck } from "../../domain/deck";
import { countOptions, demonstratedVoids, memoryAnswerCorrect, unplayedSuitCards, type MemoryAnswer, type MemoryQuestion } from "../../domain/cardCountingQuestions";
import type { Card, Suit, TableCard } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import type { DrillResult } from "../drillDecision";
import type { DecisionReview } from "../decisionReview";
import { teachingStages, type Teaching } from "../learningPresentation";

export const memorySkills = [
  { action: "count-suit", title: "Count one suit", screenTitle: "Count a suit", summary: "Add to your running count each time a heart appears." },
  { action: "count-remaining", title: "Count cards outside your hand", screenTitle: "Count remaining", summary: "Subtract played cards and your own cards from thirteen." },
  { action: "remember-danger", title: "Remember a danger card", screenTitle: "Danger card", summary: "Track the queen of spades in Hearts." },
  { action: "highest-remaining", title: "Find the highest remaining card", screenTitle: "Highest card", summary: "Start at the ace and work down past cards already played." },
  { action: "find-voids", title: "Identify voids", screenTitle: "Find voids", summary: "Remember who could not follow the led suit." },
  { action: "apply-memory", title: "Use your memory", screenTitle: "Use memory", summary: "Decide whether leading a card would guarantee a trick without trump." }
] as const;
export type MemorySkillAction = typeof memorySkills[number]["action"];
export type MemorySkillPosition = { question: MemoryQuestion; tricks: TableCard[][]; ownCards: Card[]; explanation: string; teaching: Teaching; followUp?: MemorySkillPosition };
type Position = Omit<MemorySkillPosition, "teaching" | "followUp">;
const deck = standardDeck();
const card = (id: string) => deck.find(card => card.id === id)!;
const seats = ["Left", "Tutor", "Right", "You"] as const;
const table = (...ids: string[]): TableCard[] => ids.map((id, index) => ({ seat: seats[index], card: card(id) }));
const suitName: Record<Suit, string> = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };

function count(tricks: TableCard[][], suit: Suit, ownCards: Card[] = []): Position {
  const seen = tricks.flat().filter(play => play.card.suit === suit).length;
  const own = ownCards.filter(card => card.suit === suit).length;
  const outside = ownCards.length > 0;
  const answer = outside ? unplayedSuitCards(tricks, suit, ownCards).length : seen;
  return { tricks, ownCards, question: { kind: "count", prompt: outside ? `How many ${suitName[suit]} remain in other players' hands?` : `How many ${suitName[suit]} appeared?`, answer, options: countOptions(answer, seen, 13) },
    explanation: outside ? `13 − ${seen} played − ${own} in your hand = ${answer} outside your hand.` : `${seen} ${suitName[suit]} appeared. Keep a running total, adding only cards of that suit.` };
}

function danger(tricks: TableCard[][]): Position {
  const targetCard = card("QS");
  const answer = tricks.flat().some(play => play.card.id === targetCard.id);
  return { tricks, ownCards: [], question: { kind: "specific", targetCard, answer, prompt: "Has the queen of spades already been played?" },
    explanation: answer ? "Q♠ has gone. It cannot add 13 penalty points to a later trick." : "Q♠ has not appeared. Keep track of it before taking a spade trick." };
}

function highest(tricks: TableCard[][], id: string, tactical = false): Position {
  const targetCard = card(id);
  const highestCard = unplayedSuitCards(tricks, targetCard.suit).at(-1)!;
  const answer = targetCard.id === highestCard.id;
  return { tricks, ownCards: tactical ? [targetCard] : [], question: { kind: "boss_card", targetCard, highestCard, answer,
    prompt: tactical ? `In a no-trump game, would leading ${formatCardLabel(targetCard)} guarantee this trick?` : `Is ${formatCardLabel(targetCard)} the highest unplayed ${suitName[targetCard.suit]} card?` },
    explanation: `${formatCardLabel(highestCard)} is the highest ${suitName[targetCard.suit]} card still unplayed. ${tactical ? answer ? "Lead your card to win in no trump: no higher card can beat it." : "A higher card remains, so this lead is not a guaranteed winner." : "Start at the ace and eliminate cards you have seen."}` };
}

function voidPosition(trick: TableCard[]): Position {
  const suit = trick[0].card.suit;
  const answers = demonstratedVoids([trick]).filter(play => play.seat !== "You").map(play => play.seat);
  return { tricks: [trick], ownCards: [], question: { kind: "void_spotter", targetSuit: suit, answer: answers[0], answers,
    prompt: `Who showed they had no ${suitName[suit]} left?` }, explanation: `${answers.map(scoreSeatLabel).join(" and ")} played another suit when ${suitName[suit]} were led. In Whist you must follow suit if you can, so this proves they were void.` };
}

const positions: Record<MemorySkillAction, [Position, Position, Position, Position]> = {
  "count-suit": [
    count([table("2H", "5H", "AC", "9H")], "H"),
    count([table("7H", "4H", "2C", "QH"), table("3C", "AH", "KC", "6C")], "H"),
    count([table("4D", "8D", "2D", "3H"), table("5H", "9H", "6H", "JH")], "H"),
    count([table("2S", "3S", "5H", "7S"), table("8H", "2H", "10H", "KH")], "H")
  ],
  "count-remaining": [
    count([table("2H", "3H", "4H", "5H")], "H", [card("KH"), card("AH")]),
    count([table("AC", "3C", "4C", "5C"), table("KD", "2D", "6D", "3D")], "C", [card("KC"), card("JC"), card("9C")]),
    count([table("AS", "2S", "4S", "5S"), table("6S", "7S", "8S", "9S")], "S", [card("KS")]),
    count([table("AD", "2D", "3D", "4D")], "D", [card("KD"), card("QD"), card("JD")])
  ],
  "remember-danger": [danger([table("2S", "QS", "AS", "4S")]), danger([table("2S", "KS", "AS", "4S"), table("3D", "4D", "5D", "6D")]), danger([table("2D", "QS", "AD", "3D")]), danger([table("JS", "KS", "3S", "2S")])],
  "highest-remaining": [highest([table("AS", "2S", "3S", "4S")], "KS"), highest([table("AH", "KH", "3H", "4H")], "JH"), highest([table("AC", "KC", "QC", "2C")], "JC"), highest([table("AD", "KD", "2D", "3D")], "QD")],
  "find-voids": [voidPosition(table("2C", "3C", "5H", "AC")), voidPosition(table("2D", "5H", "4D", "AD")), voidPosition(table("2S", "4C", "3D", "AS")), voidPosition(table("2H", "3H", "5C", "AH"))],
  "apply-memory": [highest([table("AS", "2S", "3S", "4S")], "KS", true), highest([table("AH", "2H", "3H", "4H")], "QH", true), highest([table("AC", "KC", "2C", "3C")], "QC", true), highest([table("AD", "KD", "2D", "3D")], "JD", true)]
};

export function memorySkillSteps(action: MemorySkillAction): MemorySkillPosition[] {
  const [worked, supported, independent, companion] = positions[action];
  const skill = memorySkills.find(skill => skill.action === action)!;
  return [worked, supported, independent].map((position, index) => ({ ...position, teaching: { stage: teachingStages[index], guidance: index < 2 ? skill.summary : undefined },
    followUp: index === 2 ? { ...companion, teaching: { stage: "reinforcement", guidance: skill.summary } } : undefined }));
}

export function evaluateMemorySkill(action: MemorySkillAction, position: MemorySkillPosition, answer: MemoryAnswer): { result: DrillResult; review: DecisionReview } {
  const clean = memoryAnswerCorrect(position.question, answer);
  const label = typeof answer === "boolean" ? answer ? "Yes" : "No" : typeof answer === "number" ? String(answer) : scoreSeatLabel(answer);
  return { result: { contract: "Card Counting", cardLabel: label, outcome: clean ? "good" : "risky", clean, reason: "rules_check" },
    review: { title: memorySkills.find(skill => skill.action === action)!.title, prompt: position.question.prompt, explanation: position.explanation,
      groups: [...position.tricks.map((trick, index) => ({ label: `Observed group ${index + 1}`, cards: trick.map(play => play.card), preserveOrder: true,
        captions: Object.fromEntries(trick.map((play, i) => [play.card.id, `${scoreSeatLabel(play.seat)}${action === "find-voids" && i === 0 ? " · led" : ""}`])) })),
      ...(position.ownCards.length ? [{ label: "Your known cards", cards: position.ownCards }] : []),
      ...("targetCard" in position.question ? [{ label: "Question card", cards: [position.question.targetCard] }] : [])] } };
}
