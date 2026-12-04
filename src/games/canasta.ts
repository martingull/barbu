import type { GameDefinition } from "./gameRegistry";
import { createGameTableDefinition, type LearnPathStep } from "./tableFactory";

export const canastaTopics = [
  { id: "canasta-values", action: "values", title: "Count card points", summary: "Learn what each card is worth before counting an opening." },
  { id: "canasta-melds", action: "melds", title: "Build a canasta", summary: "Match ranks, use wilds, and reach seven cards." },
  { id: "canasta-opening", action: "opening", title: "Open together", summary: "Combine groups to meet your partnership's opening minimum." },
  { id: "canasta-risk", action: "risk", title: "Manage meld risk", summary: "Compare legal melds and avoid unfinished penalty commitments." },
  { id: "canasta-pile", action: "pile", title: "Take the pile", summary: "Use a natural pair and meet your opening requirement." },
  { id: "canasta-discard", action: "discard", title: "Choose a discard", summary: "Keep useful cards and respect the empty-pile rules." },
  { id: "canasta-finish", action: "finish", title: "Go out together", summary: "Complete two canastas before going out." },
  { id: "canasta-score", action: "score", title: "Score a hand", summary: "Count bonuses, exposed threes, and cards left in hand." },
  { id: "canasta-discard-plan", action: "discard-plan", title: "Protect useful cards", summary: "Preserve pairs, use closed ranks, and reduce held-card penalty exposure." },
  { id: "canasta-special", action: "special", title: "Recognise special hands", summary: "Identify straights, pairs and garbage before opening." }
] as const;
export const canastaPileMiniHand = {
  id: "canasta-open-pile", action: "open-pile", step: "Mini-hand", kind: "mini-hand",
  title: "Open and take the pile", summary: "Match the discard, then build your opening from the cards in your hand."
} satisfies LearnPathStep;
const steps = canastaTopics.map((topic, index) => ({ ...topic, step: String(index + 1), decisionFirst: topic.action !== "values" && topic.action !== "special" }));
export const canastaDef: GameDefinition = {
  catalog: { group: "rummy", title: "Canasta", card: { rank: "2", suit: "H" },
    summary: "Build canastas with your partner. Take the pile at the right moment." },
  table: createGameTableDefinition({ id: "canasta", title: "Canasta table", family: "Rummy", referenceId: "canasta", defaultTab: "play",
    scorecard: { label: "Canasta score", unitLabel: "Points", objective: "First to 8500", leaderRule: "high-score" },
    guided: {
      goal: "You and North put cards of the same rank into shared groups called melds. A group of seven is a canasta; your side needs two before going out.",
      firstDecision: "Expose any required threes, then draw a face-down card. To take the discard pile instead, you need two matching natural cards and a legal meld."
    },
    learn: { pathAriaLabel: "Canasta lessons", pathEyebrow: "Learn", pathTitle: "Learn Canasta", progressAriaLabel: "Canasta course progress",
      nextSummary: "Try a short card decision, then use the skill in a guided partnership hand.",
      completeSummary: "Play a guided hand, revisit a suggested lesson, or play without guidance.",
    },
    tabIntros: { learn: { eyebrow: "Rummy", title: "Learn Canasta", summary: "Build melds together. Know when to take the pile." },
      play: { eyebrow: "Modern American", title: "Canasta", summary: "You and North against West and East. First to 8500 points." },
      perfect: { eyebrow: "Canasta", title: "Competitive Canasta", summary: "Partnership play." } }, actionsByTab: {} }),
  learnSteps: [...steps.slice(0, 5), canastaPileMiniHand, ...steps.slice(5)],
  practiceGroups: [{ id: "canasta-skills", ariaLabel: "Canasta exercises", eyebrow: "Cards", title: "Try cards", layout: "action-list",
    entries: canastaTopics.map(topic => ({ ...topic, label: topic.title, group: "canasta-skills" })) }],
  playTabConfig: { actionAriaLabel: "Canasta actions", groupAriaLabel: "Play Canasta actions", groupEyebrow: "Modern American",
    primaryLabel: "Play Canasta", supportingCopy: "Four players, two partnerships. Build seven-card melds and finish with two canastas.",
    footerNote: "Special hands: straight, pairs, and garbage. Opening minimums: 125, 155, or 180 points." },
  proTabConfig: { featuresAriaLabel: "Canasta pro", headingTitle: "Competitive Canasta", headingSummary: "Partnership play." }
};
