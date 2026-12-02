import type { GameDefinition } from "./gameRegistry";
import { createGameTableDefinition, gameRulesCopy, type LearnPathStep } from "./tableFactory";

export type BarbuLearnPathAction = "lesson" | "planned";
export type BarbuPracticeAction = "fixed" | "domino";

export const barbuExitMiniHand = {
  id: "barbu-keep-a-low-exit", step: "Mini-hand", kind: "mini-hand", action: "keep-a-low-exit",
  title: "Keep a low exit", summary: "Use the last safe trick to prepare for the first penalty in No Last Two."
} as const satisfies LearnPathStep;

export const barbuStrategyTopics = [
  { id: "barbu-shed-danger", step: "Tactics", action: "barbu-shed-danger", title: "Shed the danger cards",
    summary: "Check which cards cost points in this contract, then unload them under another winner." },
  { id: "barbu-lose-tricks", step: "Tactics", action: "barbu-lose-tricks", title: "Lose without wasting low cards",
    summary: "In No Tricks, shed high cards under a winner and keep low exits." },
  { id: "barbu-late-exits", step: "Tactics", action: "barbu-late-exits", title: "Prepare for the final two",
    summary: "Use the free tricks to remove high cards, then avoid the late penalties." },
  { id: "barbu-win-enough", step: "Tactics", action: "barbu-win-enough", title: "Win with enough",
    summary: "In Hearts Trumps, take rewards without spending a higher card than necessary." }
] as const satisfies readonly LearnPathStep[];
export type BarbuStrategyAction = typeof barbuStrategyTopics[number]["action"];

export const barbuDef: GameDefinition<BarbuLearnPathAction | BarbuPracticeAction | typeof barbuExitMiniHand.action | BarbuStrategyAction> = {
  catalog: { group: "hearts-contracts", entryTab: "play", title: "Barbu", card: { rank: "K", suit: "H" },
    summary: "Seven contracts, with a new objective each hand." },
  table: createGameTableDefinition({
    id: "barbu",
    title: "Barbu's table",
    family: "Hearts",
    referenceId: "barbu",
    guided: {
      goal: "In Barbu, the contract tells you what to aim for. Some reward winning cards, others penalise them, and Domino is about emptying your hand.",
      firstDecision: "Choose a contract and read its goal before dealing. No Hearts is a good first choice: try not to win any hearts."
    },
    scorecard: {
      label: "Barbu scorecard",
      unitLabel: "Score",
      objective: "High score leads",
      leaderRule: "high-score"
    },
    learn: {
      pathAriaLabel: "Barbu lesson path",
      pathEyebrow: "Training path",
      pathTitle: "Learn the Barbu table",
      progressAriaLabel: "Barbu course progress",
      nextSummary: "Learn each contract's goal in short card decisions, then try it in a guided hand.",
      completeSummary: "Try a guided contract or play the seven-contract training session without guidance.",
    },
    tabIntros: {
      learn: {
        eyebrow: "Learn",
        title: "Learn the Barbu table.",
        summary: "Start with compact guided card decisions, then move into drills and a full table session."
      },
      play: {
        eyebrow: "Play",
        title: "Challenge the table.",
        summary: "Play the current local Barbu run: contracts in sequence, cumulative score, and a final table result."
      },
      perfect: {
        eyebrow: "Pro",
        title: "Paid table play.",
        summary: "Pro is for subscriber AI play and competitive tables. Card counting lives in its own game packs."
      }
    },
    defaultTab: "play",
    actionsByTab: {
      learn: [
        { id: "review-results", label: "Review results", destination: "Barbu review" },
        { id: "reset-path", label: "Reset path", destination: "Barbu Learn" },
        { id: "continue-path", label: "Continue with next lesson", destination: "Next Barbu learning step" },
        { id: "reference", label: gameRulesCopy.referenceTitle, destination: "Barbu rules" },
        { id: "contracts", label: "Barbu contracts", destination: "Barbu contract map" }
      ],
      play: [
        { id: "continue-play-barbu", label: "Continue Play Barbu", destination: "Saved Play Barbu run" },
        { id: "play-barbu", label: "Play Barbu", destination: "New Play Barbu run" }
      ],
      perfect: [
        { id: "ai-play", label: "Play against AI", destination: "Subscriber AI table" },
        { id: "competitive-play", label: "Competitive Play", destination: "Subscriber competitive table" }
      ]
    }
  }),
  learnSteps: [
    {
      id: "meet-contract",
      step: "Concept",
      title: "Meet the contract",
      summary: "Barbu names the danger cards and the object before play begins.",
      action: "lesson",
      lessonId: "barbu-no-hearts"
    },
    {
      id: "spot-danger",
      step: "Example",
      title: "Spot the danger",
      summary: "Read the table, identify who is likely to take the penalty, then choose.",
      action: "lesson",
      lessonId: "barbu-no-queens"
    },
    {
      id: "play-trick",
      step: "Guided trick",
      title: "Play the trick",
      summary: "Make the legal play and get immediate feedback from Barbu.",
      action: "lesson",
      lessonId: "barbu-king-of-hearts"
    },
    {
      id: "contract-no-last-two",
      step: "Contract",
      title: "Avoid the final tricks",
      summary: "Learn why the final two tricks change the hand.",
      action: "lesson",
      lessonId: "barbu-no-last-two"
    },
    {
      id: "contract-no-tricks",
      step: "Contract",
      title: "Avoid every trick",
      summary: "Practice ducking under the current winner.",
      action: "lesson",
      lessonId: "barbu-no-tricks"
    },
    {
      id: "contract-hearts-trumps",
      step: "Contract",
      title: "Use trumps",
      summary: "See when a heart can cut the led suit.",
      action: "lesson",
      lessonId: "barbu-hearts-trumps"
    },
    {
      id: "contract-domino",
      step: "Layout",
      title: "Build Domino",
      summary: "Place sevens and extend suit lanes.",
      action: "lesson",
      lessonId: "barbu-domino",
      exerciseAction: "domino"
    },
    barbuExitMiniHand,
    ...barbuStrategyTopics
  ],
  practiceGroups: [
    {
      id: "fixed-drills",
      ariaLabel: "Fixed contract drills",
      eyebrow: "Fixed drills",
      title: "Practice one contract pattern.",
      layout: "lesson-grid",
      lessonSource: "barbu-fixed-lessons"
    },
    {
      id: "full-hands",
      ariaLabel: "Full hand practice",
      eyebrow: "Full hands",
      title: "Practice the table surface.",
      layout: "entry-grid",
      entries: [
        {
          id: "domino-hand",
          label: "Domino",
          title: "Domino",
          summary: "Use the same Domino table as Play Barbu: open suits, pass only when blocked, and race to go out.",
          action: "domino",
          group: "full-hands"
        }
      ]
    }
  ],
  playTabConfig: {
    actionAriaLabel: "Barbu table actions",
    groupAriaLabel: "Play actions",
    groupEyebrow: "Play",
    primaryLabel: "Play Barbu",
    supportingCopy:
      "Play a local, 7-game Barbu session. This runs all contracts once in a fixed order with AI opponents and keeps a cumulative score. There is no active dealer choice."
  },
  proTabConfig: {
    featuresAriaLabel: "Barbu pro features",
    headingTitle: "More Barbu.",
    headingSummary: "Play subscriber AI contracts or competitive settlement tables."
  }
};
