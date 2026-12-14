import { createGameTableDefinition } from "./tableFactory";
import type { GameDefinition } from "./gameRegistry";
import type { MemoryExercise } from "../domain/cardCountingQuestions";
import { memorySkills, type MemorySkillAction } from "../lessons/card-counting/skills";
import { countChallengeAction, memoryChallengeAction, memoryChallengeActions, voidChallengeAction, type MemoryChallengeAction } from "../domain/cardMemoryChallenge";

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
    title: "Heart memory hand",
    summary: "Track played hearts while avoiding penalty cards.",
    action: "heart-memory"
  },
  {
    eyebrow: "Three amigos",
    title: "Three amigos memory",
    summary: "Win tricks with North and remember which kings, queens and jacks are gone.",
    action: "high-card-memory"
  },
  {
    eyebrow: "No Queens memory",
    title: "Danger cards",
    summary: "Keep track of the queens so you can avoid taking them.",
    action: "danger-count"
  },
  {
    eyebrow: "Whist mechanics",
    title: "Whist memory hand",
    summary: "Win tricks with North while tracking trumps, high cards and voids.",
    action: "whist-memory"
  }
];

export const memoryChallenges = {
  [memoryChallengeAction]: { title: "Read the Table", summary: "Find the lead that can't be beaten." },
  [voidChallengeAction]: { title: "Who's Out?", summary: "Spot who has run out of a suit." },
  [countChallengeAction]: { title: "Count trumps", summary: "Keep a running tally of one suit." }
};
const memoryChallengeGroup = "memory-challenge";

export const cardCountingDef: GameDefinition<MemoryExercise | MemorySkillAction | MemoryChallengeAction> = {
  catalog: { homeTab: "Card Counting", title: "Card Counting I", card: { rank: "J", suit: "C" },
    summary: "Remember trumps, high cards and danger cards." },
  table: cardCountingTable,
  learnSteps: [],
  practiceGroups: [
    { id: memoryChallengeGroup, ariaLabel: "Memory challenges", eyebrow: "Challenge", title: "Memory challenges", layout: "action-list",
      entries: memoryChallengeActions.map(action => ({
        id: action, label: "Challenge", ...memoryChallenges[action], action, group: memoryChallengeGroup })) },
    { id: "memory-techniques", ariaLabel: "Learn techniques", eyebrow: "Memory", title: "Learn the techniques", layout: "action-list",
      entries: memorySkills.map(skill => ({ ...skill, id: skill.action, label: skill.title, group: "memory-techniques" })) },
    { id: "memory-hands", ariaLabel: "Practise in a hand", eyebrow: "Memory", title: "Practise in a hand", layout: "action-list",
      entries: cardCountingExercises.map(exercise => ({
        id: exercise.action, label: exercise.eyebrow, title: exercise.title, summary: exercise.summary, action: exercise.action, group: "memory-hands" })) }
  ],
  playTabConfig: { actionAriaLabel: "Card Counting I practice", groupAriaLabel: "Card Counting I exercises",
    groupEyebrow: "Memory hands", primaryLabel: "Heart memory hand" },
  proTabConfig: { featuresAriaLabel: "Card Counting pro features", headingTitle: "", headingSummary: "" }
};
