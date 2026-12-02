import { createGameTableDefinition, type LearnPathStep } from "./tableFactory";
import type { GameDefinition } from "./gameRegistry";

export const euchreTopics = [
  { id: "euchre-first-trick", action: "first-trick", title: "Play your first trick", summary: "Meet your partner, learn what a trick is, and see how trump wins." },
  { id: "euchre-bowers", action: "bowers", title: "Meet the bowers", summary: "Find the highest trumps and the jack that changes suit." },
  { id: "euchre-follow", action: "follow", title: "Follow the real suit", summary: "The left bower belongs to trump, not its printed suit." },
  { id: "euchre-order", action: "order", title: "Order up and discard", summary: "Weigh the visible hand, then keep five cards as dealer." },
  { id: "euchre-second", action: "second", title: "Choose another trump", summary: "Choose from the other three suits, or pass." },
  { id: "euchre-hand", action: "hand", title: "From call to first trick", summary: "Follow an order-up, make your own dealer discard, then play the resulting opening trick." },
  { id: "euchre-partner", action: "partner", title: "Play with your partner", summary: "Win the needed trick without wasting a secure winner." },
  { id: "euchre-alone", action: "alone", title: "Partner or alone?", summary: "Weigh a five-trick attempt against keeping North's help." },
  { id: "euchre-score", action: "score", title: "Score a hand", summary: "Count made calls, sweeps, lone hands and euchres on the way to 10." },
  { id: "euchre-win-enough", action: "win-enough", title: "Win with enough", summary: "Use the lowest legal winner, including the correct order of the bowers." }
] as const;
export const euchreDrawMiniHand = {
  id: "euchre-draw-trump", action: "draw-trump", step: "Mini-hand", kind: "mini-hand",
  title: "Protect your ace", summary: "Draw trump, then try to win with your ace of clubs."
} satisfies LearnPathStep;
const intro = { eyebrow: "Euchre", title: "Win three tricks together.",
  summary: "You are South, partnered with North. Call trump, follow suit and take at least three of five tricks. First partnership to 10 wins." };
export const euchreTable = createGameTableDefinition({
  id: "euchre", title: "Euchre", family: "Euchre", referenceId: "euchre", defaultTab: "learn",
  scorecard: { label: "Euchre score", unitLabel: "Points", objective: "First partnership to 10", leaderRule: "high-score" },
  guided: {
    goal: "The side that chooses trump must win at least three of the five tricks. The other side tries to stop them.",
    firstDecision: "Look at your five cards and the face-up card. Accept its suit as trump or pass; a second round offers the other suits."
  },
  learn: { pathAriaLabel: "Euchre lesson path", pathEyebrow: "Learn", pathTitle: "Learn Euchre",
    progressAriaLabel: "Euchre progress", nextSummary: "Try a short card decision, then use it in a guided hand with North.",
    completeSummary: "You have covered the foundations. Try a guided hand, then an independent game.",
  },
  tabIntros: { learn: intro, play: intro, perfect: intro }, actionsByTab: {}
});
export const euchreDef: GameDefinition = {
  catalog: { group: "partners-tricks", title: "Euchre", card: { rank: "J", suit: "D" },
    summary: "Call trump. Win three of five tricks with your partner." },
  table: euchreTable,
  learnSteps: [...euchreTopics.map((topic, index) => ({ ...topic, step: String(index + 1), decisionFirst: topic.action !== "first-trick" })), euchreDrawMiniHand],
  practiceGroups: [{ id: "euchre-skills", ariaLabel: "Euchre exercises", eyebrow: "Cards", title: "Try cards", layout: "action-list",
    entries: euchreTopics.map(topic => ({ ...topic, label: topic.title, group: "euchre-skills" })) }],
  playTabConfig: { actionAriaLabel: "Euchre play actions", groupAriaLabel: "Euchre partnership game", groupEyebrow: "Game to 10", primaryLabel: "Play Euchre" },
  proTabConfig: { featuresAriaLabel: "Euchre Premium", headingTitle: "Euchre", headingSummary: "" }
};
