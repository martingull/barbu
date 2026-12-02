import { createGameTableDefinition, type LearnPathStep } from "./tableFactory";
import type { GameDefinition } from "./gameRegistry";

export const cribbageTopics = [
  { id: "cribbage-values", action: "values", title: "Values and the starter", summary: "Aces count one; picture cards count ten. The starter is shared when counting." },
  { id: "cribbage-discard", action: "discard", title: "Choose two for the crib", summary: "Keep four useful cards and remember whose crib you are feeding." },
  { id: "cribbage-pegging", action: "pegging", title: "Peg for combinations", summary: "Score fifteens, pairs and runs without passing 31." },
  { id: "cribbage-go", action: "go", title: "Go, 31 and last card", summary: "Know when the count resets and who scores the final point." },
  { id: "cribbage-hand", action: "hand", title: "Count your hand", summary: "Count every fifteen, pair and run; add flushes and nobs." },
  { id: "cribbage-crib", action: "crib", title: "Count the dealer's crib", summary: "Apply the stricter crib flush and count in the right order." },
  { id: "cribbage-keep-choice", action: "keep-choice", title: "Keep a stronger hand", summary: "Compare the potential of four kept cards before seeing the starter." },
  { id: "cribbage-peg-choice", action: "peg-choice", title: "Choose a scoring play", summary: "Compare legal cards and take immediate pegging combinations." }
] as const;
export const cribbagePegMiniHand = {
  id: "cribbage-peg-fifteen", action: "peg-fifteen", step: "Mini-hand", kind: "mini-hand",
  title: "Peg fifteen and thirty-one", summary: "Play two cards in sequence. Watch the count rise and the pegs move."
} satisfies LearnPathStep;
const steps = cribbageTopics.map((topic, index) => ({ ...topic, step: String(index + 1), decisionFirst: index !== 0 }));
const intro = { eyebrow: "Cribbage", title: "Make combinations. Race to 121.",
  summary: "Play against Barbu. Keep four of your six cards, peg combinations, then count both hands and the dealer's crib." };
export const cribbageDef: GameDefinition = {
  catalog: { group: "adding-games", title: "Cribbage", card: { rank: "5", suit: "H" },
    summary: "Keep four, build the crib and race Barbu to 121." },
  table: createGameTableDefinition({ id: "cribbage", title: "Cribbage", family: "Adding games", referenceId: "cribbage", defaultTab: "learn",
    scorecard: { label: "Cribbage score", unitLabel: "Points", objective: "First to 121", leaderRule: "high-score" },
    guided: {
      goal: "Score points while taking turns playing cards, then score combinations in the cards you kept. These are two separate ways to score.",
      firstDecision: "Keep four cards and give two to the crib, an extra hand scored by the dealer. Barbu also contributes two cards."
    },
    learn: { pathAriaLabel: "Cribbage lesson path", pathEyebrow: "Learn", pathTitle: "Learn Cribbage", progressAriaLabel: "Cribbage progress",
      nextSummary: "Start with card values, then learn the crib, pegging and hand counting.",
      completeSummary: "Try a guided deal, then race Barbu to 121 without guidance.",
    },
    tabIntros: { learn: intro, play: intro, perfect: intro }, actionsByTab: {} }),
  learnSteps: [...steps.slice(0, 4), cribbagePegMiniHand, ...steps.slice(4)],
  practiceGroups: [{ id: "cribbage-skills", ariaLabel: "Cribbage exercises", eyebrow: "Cards", title: "Try cards", layout: "action-list",
    entries: cribbageTopics.map(topic => ({ ...topic, label: topic.title, group: "cribbage-skills" })) }],
  playTabConfig: { actionAriaLabel: "Cribbage play actions", groupAriaLabel: "Cribbage game", groupEyebrow: "Game to 121", primaryLabel: "Play Cribbage" },
  proTabConfig: { featuresAriaLabel: "Cribbage Premium", headingTitle: "Cribbage", headingSummary: "" }
};
