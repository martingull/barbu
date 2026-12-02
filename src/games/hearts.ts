import type { GameDefinition } from "./gameRegistry";
import { createGameTableDefinition, gameRulesCopy, type LearnPathStep } from "./tableFactory";
import type { HeartsMiniHandId } from "../domain/heartsMiniHand";

export const heartsStrategyTopics = [
  { id: "hearts-pass-plan", action: "pass-plan", title: "Shape your passing hand", summary: "Keep low exits and create a useful void before receiving cards." },
  { id: "hearts-spade-safety", action: "spade-safety", title: "Manage dangerous spades", summary: "Preserve low spades, unload the queen safely and recognise when its danger is gone." },
  { id: "hearts-low-exits", action: "low-exits", title: "Save your low exits", summary: "Use the highest safe loser and decide who should lead next." },
  { id: "hearts-card-memory", action: "card-memory", title: "Remember played cards", summary: "Recognise promoted high cards and use known voids without guessing hidden hands." },
  { id: "hearts-moon-plan", action: "moon-plan", title: "Read a moon attempt", summary: "Distinguish ordinary avoidance from collecting all points or stopping a moon." },
  { id: "hearts-match-pressure", action: "match-pressure", title: "Play to the match score", summary: "Compare where penalties go and whether the next settlement ends the match." }
] as const;
export type HeartsStrategyAction = typeof heartsStrategyTopics[number]["action"];
export type HeartsLearnPathAction = "object" | "queen" | "avoid" | "pass" | "break" | "moon" | "score" | HeartsMiniHandId | HeartsStrategyAction;
export type HeartsPracticeAction = "pass" | "first" | "avoid" | "queen" | "break" | "moon" | "score";

export const heartsMiniHands: LearnPathStep<HeartsMiniHandId>[] = [
  {
    id: "hearts-mini-hand", step: "Mini-hand", kind: "mini-hand",
    action: "first-tricks", title: "Play your first tricks", summary: "Follow suit, then stay clear of the queen of spades."
  },
  {
    id: "hearts-mini-hand-void", step: "Mini-hand", kind: "mini-hand",
    action: "use-void", title: "Use a void", summary: "When you have none of the led suit, make a safe discard."
  }
];

export const heartsDef: GameDefinition<HeartsLearnPathAction | HeartsPracticeAction> = {
  catalog: { group: "hearts-contracts", title: "Hearts", card: { rank: "Q", suit: "S" },
    summary: "Keep hearts and the queen of spades out of your tricks." },
  table: createGameTableDefinition({
    id: "hearts",
    title: "Hearts table",
    family: "Hearts",
    referenceId: "hearts",
    guided: {
      goal: "Keep your penalty score low. Each heart you win costs 1 point, and Q♠ costs 13.",
      firstDecision: "Start by swapping three cards. Keep some low cards so you can play below someone else and let them win."
    },
    scorecard: {
      label: "Hearts scorecard",
      unitLabel: "Penalty",
      objective: "Low score leads",
      leaderRule: "low-score"
    },
    learn: {
      pathAriaLabel: "Hearts lesson path",
      pathEyebrow: "Training path",
      pathTitle: "Learn the Hearts table",
      progressAriaLabel: "Hearts course progress",
      nextSummary: "Return to the next short Hearts decision.",
      completeSummary: "Replay any Hearts lesson or move into practice."
    },
    tabIntros: {
      learn: {
        eyebrow: "Learn",
        title: "Learn the Hearts table.",
        summary: "Move through short card decisions before playing full hands."
      },
      play: {
        eyebrow: "Play",
        title: "Play a Hearts match.",
        summary:
          "Hearts plays repeated hands to 100 points with rotating passes, 2C opening, Queen of Spades at 13, and shoot-the-moon scoring."
      },
      perfect: {
        eyebrow: "Pro",
        title: "Paid Hearts tables.",
        summary: "Pro is for subscriber AI opponents and competitive play. Card counting lives in its own game pack."
      }
    },
    defaultTab: "play",
    actionsByTab: {
      learn: [
        { id: "object", label: "Object", destination: "Hearts object concept" },
        { id: "queen-danger", label: "Queen of Spades", destination: "Queen of Spades concept" },
        { id: "passing", label: "Pass three", destination: "Hearts passing concept" },
        { id: "score-reading", label: "Score reading", destination: "Hearts score concept" },
        { id: "reference", label: gameRulesCopy.referenceTitle, destination: "Hearts rules" }
      ],
      play: [{ id: "play-hearts", label: "Play Hearts", destination: "Hearts rotating-pass match" }]
    }
  }),
  learnSteps: [
    {
      id: "hearts-object",
      step: "Concept",
      title: "Object of Hearts",
      summary: "Follow suit, find the winner, then avoid penalty points.",
      action: "object",
      decisionFirst: true
    },
    {
      id: "hearts-queen",
      step: "Example",
      title: "Queen of Spades",
      summary: "Read whether Queen of Spades is moving into your trick or safely away.",
      action: "queen"
    },
    {
      id: "hearts-avoid",
      step: "Guided trick",
      title: "Avoid hearts",
      summary: "Follow suit and let heart points move away.",
      action: "avoid"
    },
    ...heartsMiniHands,
    {
      id: "hearts-pass",
      step: "Before play",
      title: "Pass three",
      summary: "Remove danger, keep low exits, and create a void.",
      action: "pass"
    },
    {
      id: "hearts-break",
      step: "Rule",
      title: "Break hearts",
      summary: "Lead, follow, and choose the next suit after hearts break.",
      action: "break"
    },
    {
      id: "hearts-moon",
      step: "Tactic",
      title: "Stop the moon",
      summary: "Take danger on purpose when one player is collecting everything.",
      action: "moon"
    },
    {
      id: "hearts-score",
      step: "Review",
      title: "Score a hand",
      summary: "Find why Queen of Spades makes a trick much more expensive.",
      action: "score"
    },
    ...heartsStrategyTopics.map(topic => ({ ...topic, step: "Strategy" }))
  ],
  practiceGroups: [
    {
      id: "fixed-drills",
      ariaLabel: "Hearts practice drills",
      eyebrow: "Practice set",
      title: "Practice one Hearts pattern.",
      layout: "entry-grid",
      entries: [
        {
          id: "pass-three",
          label: "Passing",
          title: "Pass three",
          summary: "Three hands: exposed spades, low exits, and a void.",
          action: "pass",
          group: "fixed-drills"
        },
        {
          id: "first-trick",
          label: "Opening",
          title: "Opening trick rules",
          summary: "Follow clubs, or choose a legal discard when you have none.",
          action: "first",
          group: "fixed-drills"
        },
        {
          id: "avoid-hearts",
          label: "Hearts",
          title: "Avoid hearts",
          summary: "Follow suit and avoid taking heart penalties when another card can duck.",
          action: "avoid",
          group: "fixed-drills"
        },
        {
          id: "queen-danger",
          label: "Queen of Spades",
          title: "Queen of Spades danger",
          summary: "Practice the Queen of Spades habit: avoid winning when the danger card is loaded.",
          action: "queen",
          group: "fixed-drills"
        },
        {
          id: "break-hearts",
          label: "Play restriction",
          title: "Break hearts",
          summary: "Three positions: an all-heart lead, following hearts, and the next lead.",
          action: "break",
          group: "fixed-drills"
        },
        {
          id: "stop-the-moon",
          label: "Moon defense",
          title: "Stop the moon",
          summary: "Take a loaded trick when that is the only way to stop a moon threat.",
          action: "moon",
          group: "fixed-drills"
        },
        {
          id: "score-a-hand",
          label: "Scorecard",
          title: "Score a hand",
          summary: "Identify why Queen of Spades makes a Hearts trick much more expensive.",
          action: "score",
          group: "fixed-drills"
        }
      ]
    }
  ],
  playTabConfig: {
    actionAriaLabel: "Hearts table actions",
    groupAriaLabel: "Play Hearts actions",
    groupEyebrow: "Play",
    primaryLabel: "Play Hearts",
    supportingCopy:
      "Play repeated rotating-pass hands to 100 penalty points. Low score wins; shooting the moon is active."
  },
  proTabConfig: {
    featuresAriaLabel: "Hearts pro features",
    headingTitle: "More Hearts.",
    headingSummary: "Play subscriber AI contracts or competitive settlement tables."
  }
};
export const heartsIntroduction = {
  id: "hearts-introduction",
  title: "A taste of Hearts",
  summary: "Avoid penalty cards. Lowest score wins.",
  label: "Try Hearts",
  action: "introduction",
  recommendation: {
    title: "Next table: Barbu",
    summary: "Familiar tricks, changing rules. Explore seven different contracts.",
    label: "Learn Barbu"
  },
  completed: {
    title: "Hearts introduction complete",
    summary: "Passing, avoiding points and planning your hand.",
    label: "Learn Hearts"
  }
};
