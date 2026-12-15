import { createGameTableDefinition } from "./tableFactory";
import type { GameDefinition } from "./gameRegistry";
import type { MemoryExercise } from "../domain/cardCountingQuestions";
import { memorySkills, type MemorySkillAction } from "../lessons/card-counting/skills";
import { countChallengeAction, memoryChallengeAction, memoryChallengeActions, memoryChallengeLength, voidChallengeAction } from "../domain/cardMemoryChallenge";
import { cashWinnerAction, cashWinnerLength } from "../domain/cashWinner";
import { heartsMemoryAction, heartsMemoryLength } from "../domain/heartsMemoryChallenge";

export const cardCountingTable = createGameTableDefinition({
  id: "card-counting", title: "Card Counting I", family: "Card skills", referenceId: "",
  defaultTab: "learn", availableTabs: ["learn"],
  scorecard: { label: "Memory checks", unitLabel: "Correct", objective: "Track played cards", leaderRule: "high-score" },
  learn: {
    pathAriaLabel: "Card Counting I exercises", pathEyebrow: "Learn", pathTitle: "Memory skills",
    progressAriaLabel: "Card Counting I progress", nextSummary: "Count one suit, then track high cards.",
    completeSummary: "Apply your memory in a full hand."
  },
  tabIntros: {
    learn: { eyebrow: "Learn", title: "Memory skills", summary: "Learn what to remember and how to use it, then practise in a full hand." },
    play: { eyebrow: "Play", title: "Real hands with memory checks.", summary: "Start with Black Lady, then try trump, court-card, and danger-card tracking." },
    perfect: { eyebrow: "Compete", title: "", summary: "" }
  },
  actionsByTab: {}
});

export const cardCountingExercises: { eyebrow: string; title: string; summary: string; action: MemoryExercise }[] = [
  {
    eyebrow: "Black Lady",
    title: "Hearts: Avoid penalties",
    summary: "Track played hearts while avoiding penalty cards.",
    action: "heart-memory"
  },
  {
    eyebrow: "High cards",
    title: "Whist: Track a winner",
    summary: "Track one suit and see when your card becomes its highest.",
    action: "high-card-memory"
  },
  {
    eyebrow: "Whist mechanics",
    title: "Whist: Trumps and voids",
    summary: "Track trumps, high cards and who's out of a suit.",
    action: "whist-memory"
  },
  {
    eyebrow: "No Queens memory",
    title: "Barbu: Avoid queens",
    summary: "Remember which queens are gone and avoid taking the rest.",
    action: "danger-count"
  }
];

export const memoryChallenges = {
  [memoryChallengeAction]: { title: "Read the table", summary: "Find the lead that can't be beaten.", rounds: memoryChallengeLength },
  [voidChallengeAction]: { title: "Who's out?", summary: "Spot who has run out of a suit.", rounds: memoryChallengeLength },
  [countChallengeAction]: { title: "Count trumps", summary: "Keep a running tally of one suit.", rounds: memoryChallengeLength },
  [cashWinnerAction]: { title: "Cash your winner", ruleset: "Whist", summary: "Track what can beat your cards.", rounds: cashWinnerLength },
  [heartsMemoryAction]: { title: "Dodge the points", ruleset: "Hearts", summary: "Remember what fell before risking a high card.", rounds: heartsMemoryLength }
};
export type CountingChallengeAction = keyof typeof memoryChallenges;
export function isCountingChallengeAction(action: string): action is CountingChallengeAction {
  return Object.hasOwn(memoryChallenges, action);
}
const memoryChallengeGroup = "memory-challenge";

export const cardCountingDef: GameDefinition<MemoryExercise | MemorySkillAction | CountingChallengeAction> = {
  catalog: { homeTab: "Card Counting", title: "Card Counting I", card: { rank: "J", suit: "C" },
    summary: "Remember trumps, high cards and danger cards." },
  table: cardCountingTable,
  learnSteps: [],
  practiceGroups: [
    { id: memoryChallengeGroup, ariaLabel: "Memory challenges", eyebrow: "Challenge", title: "Memory challenges", layout: "action-list",
      entries: ([...memoryChallengeActions, cashWinnerAction, heartsMemoryAction] as const).map(action => ({
        id: action, label: "Challenge", ...memoryChallenges[action], action, group: memoryChallengeGroup })) },
    { id: "memory-hands", ariaLabel: "Play a full hand", eyebrow: "Memory", title: "Play a full hand", detail: "13 tricks each", layout: "action-list",
      entries: cardCountingExercises.map(exercise => ({
        id: exercise.action, label: exercise.eyebrow, title: exercise.title, summary: exercise.summary, action: exercise.action, group: "memory-hands" })) },
    { id: "memory-techniques", ariaLabel: "Learn techniques", eyebrow: "Memory", title: "Learn the techniques", layout: "action-list",
      entries: memorySkills.map(skill => ({ ...skill, id: skill.action, label: skill.title, group: "memory-techniques" })) }
  ],
  playTabConfig: { actionAriaLabel: "Card Counting I practice", groupAriaLabel: "Card Counting I exercises",
    groupEyebrow: "Memory hands", primaryLabel: cardCountingExercises[0].title },
  proTabConfig: { featuresAriaLabel: "Card Counting pro features", headingTitle: "", headingSummary: "" }
};
