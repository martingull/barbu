import type { GameDefinition } from "./gameRegistry";
import { createGameTableDefinition, type LearnPathStep } from "./tableFactory";
import { ginRulesFor, type GinSettings } from "../domain/ginRummyRules";
import { ginProfileNames } from "../presentation/ginRummyDisplay";

export const ginSkillId = (id: string, settings: GinSettings) =>
  settings.profile === "american" && ["gin-settlement", "gin-finish-score", "gin-match-pressure"].includes(id) ? id.replace("gin-", "gin-american-") : id;

export const ginTopics = [
  { id: "gin-melds", action: "melds", title: "Sets and runs", summary: "Find combinations and reduce unmatched points." },
  { id: "gin-deadwood", action: "deadwood", title: "Count deadwood", summary: "Count only the cards outside your sets and runs." },
  { id: "gin-draw", action: "draw", title: "Draw and discard", summary: "Choose between the upcard and the unknown stock." },
  { id: "gin-turn", action: "turn", title: "Complete a turn", summary: "Draw a card, choose your discard, then count what is left." },
  { id: "gin-knock", action: "knock", title: "Knock or keep playing", summary: "Check whether your remaining points allow a knock." },
  { id: "gin-gin", action: "gin", title: "Go gin", summary: "Choose a final discard that leaves every card in a meld." },
  { id: "gin-settlement", action: "settlement", title: "Layoffs and undercuts", summary: "Lay off unmatched cards and see why a legal knock can lose." },
  { id: "gin-overlap", action: "overlap", title: "Choose between competing melds", summary: "One card cannot belong to a set and a run at the same time." },
  { id: "gin-connections", action: "connections", title: "Count possible completions", summary: "Compare unfinished combinations using the cards you have seen." },
  { id: "gin-defence", action: "defence", title: "Read opponent pickups", summary: "When discards leave equal deadwood, consider which might help Barbu." },
  { id: "gin-finish-score", action: "finish-score", title: "Score a winning finish", summary: "Compare a successful knock with gin and the scoring agreement." },
  { id: "gin-knock-timing", action: "knock-timing", title: "When to knock or wait", summary: "Balance immediate settlement, gin opportunities and undercut risk." },
  { id: "gin-late-stock", action: "late-stock", title: "Play near the end of the stock", summary: "Recognise the last draw and the choice between a finish and a drawn hand." },
  { id: "gin-match-pressure", action: "match-pressure", title: "Play to the game score", summary: "Calculate how a knock, gin or undercut could end the game." }
] as const;

export const ginRunMiniHand = {
  id: "gin-build-run",
  action: "build-run",
  kind: "mini-hand",
  step: "Mini-hand",
  title: "Build a run over two turns",
  summary: "Keep cards that work together, then see what Barbu discards."
} satisfies LearnPathStep;

const ginSteps = ginTopics.map((topic, index) => ({ ...topic, step: String(index + 1) }));

export const ginRummyDef: GameDefinition = {
  catalog: { group: "rummy", title: "Gin Rummy", card: { rank: "7", suit: "D" },
    summary: "Build sets and runs. Knock before your opponent." },
  table: createGameTableDefinition({
    id: "gin-rummy", title: "Gin Rummy table", family: "Rummy", referenceId: "gin-rummy", defaultTab: "play",
    scorecard: { label: "Gin score", unitLabel: "Points", objective: "First to 100", leaderRule: "high-score" },
    guided: {
      goal: "Make sets of matching ranks or runs of consecutive cards in one suit. Cards left outside those groups are deadwood.",
      firstDecision: "Take the face-up card if it helps a set or run. Otherwise pass the opening offer, or draw from the face-down stock when available."
    },
    learn: { pathAriaLabel: "Gin Rummy lessons", pathEyebrow: "Learn", pathTitle: "Learn Gin Rummy",
      progressAriaLabel: "Gin Rummy course progress", nextSummary: "Build your next combination.", completeSummary: "Take your skills into a full game." },
    tabIntros: {
      learn: { eyebrow: "Rummy", title: "Learn Gin Rummy", summary: "Build sets and runs. Keep your deadwood low." },
      play: { eyebrow: "Two players", title: "Gin Rummy", summary: "You and Barbu, first to 100 points." },
      perfect: { eyebrow: "Later", title: "Competitive Gin", summary: "Tournament variants are not included." }
    }, actionsByTab: {}
  }),
  learnSteps: [...ginSteps.slice(0, 4), ginRunMiniHand, ...ginSteps.slice(4)],
  practiceGroups: [{ id: "gin-skills", ariaLabel: "Gin Rummy exercises", eyebrow: "Cards", title: "Try cards", layout: "action-list",
    entries: ginTopics.map(topic => ({ ...topic, label: topic.title, group: "gin-skills" })) }],
  playTabConfig: { actionAriaLabel: "Gin Rummy actions", groupAriaLabel: "Play Gin Rummy actions", groupEyebrow: "Classic Gin",
    primaryLabel: "Play Gin Rummy", supportingCopy: "Two players. Knock at 10 or less; gin earns 20 extra points. First to 100 wins, then game and box bonuses are added.",
    footerNote: "Melds and layoffs use the lowest-deadwood arrangement automatically." },
  proTabConfig: { featuresAriaLabel: "Gin Rummy pro", headingTitle: "Competitive Gin", headingSummary: "Not available yet." }
};

export function ginDefinitionFor(settings: GinSettings): GameDefinition {
  const rules = ginRulesFor(settings);
  return { ...ginRummyDef,
    learnSteps: ginRummyDef.learnSteps.map(step => ({ ...step, id: ginSkillId(step.id, settings) })),
    table: { ...ginRummyDef.table, scorecard: { ...ginRummyDef.table.scorecard, objective: `First to ${rules.target}` } },
    playTabConfig: { ...ginRummyDef.playTabConfig, groupEyebrow: ginProfileNames[settings.profile],
      supportingCopy: `Two players. Knock at ${rules.knockLimit} or less; gin earns ${rules.ginBonus} extra points. First to ${rules.target} wins, then game and box bonuses are added.` }
  };
}
