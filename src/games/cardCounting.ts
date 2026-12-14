import { createGameTableDefinition } from "./tableFactory";
import type { GameDefinition } from "./gameRegistry";
import type { CountingExercise } from "../domain/cardCountingQuestions";
import { memorySkills, type MemorySkillAction } from "../lessons/card-counting/skills";
import { memoryChallengeAction, voidChallengeAction, type MemoryChallengeAction } from "../domain/cardMemoryChallenge";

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

export const cardCountingExercises: { eyebrow: string; title: string; summary: string; action: CountingExercise }[] = [
  {
    eyebrow: "Warm-up",
    title: "Count trumps",
    summary: "Watch thirteen groups of four cards, then recall the hearts in each segment.",
    action: "trump-count"
  },
  {
    eyebrow: "Black Lady",
    title: "Heart memory hand",
    summary: "Play Hearts and remember which hearts have appeared. Avoid taking hearts (1 point each) and the queen of spades (13).",
    action: "heart-memory"
  },
  {
    eyebrow: "Three amigos",
    title: "Three amigos memory",
    summary: "Win tricks with North. Remember the kings, queens and jacks that have already been played.",
    action: "high-card-memory"
  },
  {
    eyebrow: "No Queens memory",
    title: "Danger cards",
    summary: "Play a real No Queens hand. Avoid winning queens while remembering which queens are already gone.",
    action: "danger-count"
  },
  {
    eyebrow: "Whist mechanics",
    title: "Whist memory hand",
    summary: "Win tricks with North. Remember trumps, the highest unplayed card, and who has run out of a suit.",
    action: "whist-memory"
  }
];

export const memoryChallenges = {
  [memoryChallengeAction]: { title: "Read the Table", summary: "Remember which high cards are gone and find the lead that cannot be beaten." },
  [voidChallengeAction]: { title: "Who's Out?", summary: "Remember who played off suit and spot who has run out of the named suit." }
};

export const cardCountingDef: GameDefinition<CountingExercise | MemorySkillAction | MemoryChallengeAction> = {
  catalog: { group: "skill-packs", title: "Card Counting I", card: { rank: "J", suit: "C" },
    summary: "Remember trumps, high cards and danger cards." },
  table: cardCountingTable,
  learnSteps: [],
  practiceGroups: [
    { id: "memory-challenge", ariaLabel: "Memory challenges", eyebrow: "Challenge", title: "Memory challenges", layout: "action-list",
      entries: ([memoryChallengeAction, voidChallengeAction] as const).map(action => ({
        id: action, label: "Challenge", ...memoryChallenges[action], action, group: "memory-challenge" })) },
    { id: "memory-techniques", ariaLabel: "Learn techniques", eyebrow: "Memory", title: "Learn the techniques", layout: "action-list",
      entries: memorySkills.map(skill => ({ ...skill, id: skill.action, label: skill.title, group: "memory-techniques" })) },
    { id: "warm-up", ariaLabel: "Warm up", eyebrow: "Memory", title: "Warm up", layout: "action-list",
      entries: cardCountingExercises.filter(exercise => exercise.action === "trump-count").map(exercise => ({
        id: exercise.action, label: exercise.eyebrow, title: exercise.title, summary: exercise.summary, action: exercise.action, group: "warm-up" })) },
    { id: "memory-hands", ariaLabel: "Practise in a hand", eyebrow: "Memory", title: "Practise in a hand", layout: "action-list",
      entries: cardCountingExercises.filter(exercise => exercise.action !== "trump-count").map(exercise => ({
        id: exercise.action, label: exercise.eyebrow, title: exercise.title, summary: exercise.summary, action: exercise.action, group: "memory-hands" })) }
  ],
  playTabConfig: { actionAriaLabel: "Card Counting I practice", groupAriaLabel: "Card Counting I exercises",
    groupEyebrow: "Memory hands", primaryLabel: "Heart memory hand" },
  proTabConfig: { featuresAriaLabel: "Card Counting pro features", headingTitle: "", headingSummary: "" }
};
