import type { GameDefinition } from "./gameRegistry";
import { createGameTableDefinition, gameRulesCopy, type LearnPathStep } from "./tableFactory";

export type WhistLearnPathAction = "object" | WhistPracticeAction;
export type WhistBasicPracticeAction = "lead" | "follow" | "trump" | "third" | "return" | "odd";
export const whistStrategyTopics = [
  { id: "whist-seat-order", action: "seat-order", title: "Play second and last", summary: "Save strength when others can help; win cheaply when you play last." },
  { id: "whist-promoted-winners", action: "winners", title: "Recognise promoted winners", summary: "Remember higher cards already played and identify the new masters." },
  { id: "whist-trump-control", action: "trump-control", title: "Control the trumps", summary: "Draw opposing trumps when it protects your partnership's winners." },
  { id: "whist-discard-plan", action: "discard", title: "Preserve useful cards", summary: "Discard weak cards, keep winners and create useful voids." },
  { id: "whist-game-pressure", action: "game-pressure", title: "Play to the game score", summary: "Secure the odd tricks your partnership needs to reach five points." }
] as const;
export type WhistStrategyAction = typeof whistStrategyTopics[number]["action"];
export type WhistPracticeAction = WhistBasicPracticeAction | WhistStrategyAction;

export const whistReturnMiniHand = {
  id: "whist-return-the-suit", step: "Mini-hand", kind: "mini-hand", action: "return-the-suit",
  title: "Win and return the suit", summary: "Win partner's opening lead, then decide which suit to lead back."
} satisfies LearnPathStep;

export const whistDef: GameDefinition<WhistLearnPathAction | typeof whistReturnMiniHand.action> = {
  catalog: { group: "partners-tricks", title: "Whist", card: { rank: "A", suit: "C" },
    summary: "Win tricks together with a partner." },
  table: createGameTableDefinition({
    id: "whist",
    title: "Whist table",
    family: "Whist",
    referenceId: "whist",
    guided: {
      goal: "You and Barbu win tricks together. Each trick won above six earns your side one point.",
      firstDecision: "Check which suit is trump. On your turn, follow the suit of the first card if you can; a trump can beat the other suits only if you are free to play it."
    },
    scorecard: {
      label: "Whist scorecard",
      unitLabel: "Odd tricks",
      objective: "Partnership score leads",
      leaderRule: "high-score"
    },
    learn: {
      pathAriaLabel: "Whist lesson path",
      pathEyebrow: "Training path",
      pathTitle: "Learn the Whist table",
      progressAriaLabel: "Whist course progress",
      nextSummary: "Open a compact Whist decision, then repeat the same habit in practice.",
      completeSummary: "Put partnership play, card memory, trump control and scoring into practice.",
    },
    tabIntros: {
      learn: {
        eyebrow: "Learn",
        title: "Learn partnership trick play.",
        summary:
          "Learn classic partnership Whist: no bidding, dealer's last card sets trump, and honours are not counted. Club drive formats can differ."
      },
      play: {
        eyebrow: "Play",
        title: "Play a partnership hand.",
        summary:
          "Play classic Whist: You and Barbu against Left and Right, no bidding, trump from the dealer's last card and honours off."
      },
      perfect: {
        eyebrow: "Pro",
        title: "Paid partnership tables.",
        summary: "Pro is for subscriber AI partnerships and competitive play. Card counting lives in its own game packs."
      }
    },
    defaultTab: "play",
    actionsByTab: {
      learn: [
        { id: "reference", label: gameRulesCopy.referenceTitle, destination: "Whist rules" },
        { id: "follow-suit", label: "Follow suit", destination: "Whist follow-suit concept" },
        { id: "trumps", label: "Trump wins", destination: "Whist trump concept" },
        { id: "partner-suits", label: "Partner signals", destination: "Whist partnership concept" }
      ],
      play: [{ id: "play-whist", label: "Play Whist", destination: "Whist partnership hand" }]
    }
  }),
  learnSteps: [
    {
      id: "whist-object",
      step: "Concept",
      title: "Win tricks together",
      summary: "Identify the winning card, which partnership takes the trick and who leads next.",
      action: "object"
    },
    {
      id: "whist-follow-suit",
      step: "Rule",
      title: "Follow suit",
      summary: "The led suit controls the trick unless someone who is void plays a trump.",
      action: "follow"
    },
    {
      id: "whist-trumps",
      step: "Example",
      title: "Trump wins",
      summary: "The dealer's last card sets trump; a low trump can beat a high plain-suit card.",
      action: "trump"
    },
    {
      id: "whist-partner",
      step: "Partnership",
      title: "Read your partner",
      summary: "Return partner's suit, support their lead, and avoid fighting your own side.",
      action: "third"
    },
    {
      id: "whist-opening-lead",
      step: "Lead",
      title: "Opening leads",
      summary: "Invite a long plain suit: low from broken length, high from an honour sequence.",
      action: "lead"
    },
    {
      id: "whist-suit-invite",
      step: "Signals",
      title: "Invite a suit",
      summary: "Lead a strong or long suit to show partner where your hand wants help.",
      action: "return"
    },
    whistReturnMiniHand,
    {
      id: "whist-odd-tricks",
      step: "Scoring",
      title: "Count odd tricks",
      summary: "Score tricks above six. Five points wins a game; win two games to take the rubber.",
      action: "odd"
    },
    ...whistStrategyTopics.map((topic, index) => ({ ...topic, step: `Strategy ${index + 1}` }))
  ],
  practiceGroups: [
    {
      id: "fixed-drills",
      ariaLabel: "Whist practice drills",
      eyebrow: "Practice set",
      title: "Practice one Whist habit.",
      layout: "entry-grid",
      entries: [
        {
          id: "opening-lead",
          label: "Lead",
          title: "Opening lead",
          summary: "Try three opening leads: broken length, an honour sequence, and a plain-suit ace.",
          action: "lead",
          group: "fixed-drills"
        },
        {
          id: "follow-suit",
          label: "Rule",
          title: "Follow suit",
          summary: "Find the legal card when the led suit controls the trick.",
          action: "follow",
          group: "fixed-drills"
        },
        {
          id: "trump-or-discard",
          label: "Trump",
          title: "Trump or discard",
          summary: "Decide when a void hand should cut with trump or throw away.",
          action: "trump",
          group: "fixed-drills"
        },
        {
          id: "third-hand-high",
          label: "Partnership",
          title: "Third hand high",
          summary: "Allow for fourth hand, play high from unequal honours, and preserve a secure partner winner.",
          action: "third",
          group: "fixed-drills"
        },
        {
          id: "return-partner-suit",
          label: "Signal",
          title: "Return partner's suit",
          summary: "Notice a suit invitation and lead it back when you get control.",
          action: "return",
          group: "fixed-drills"
        },
        {
          id: "odd-tricks",
          label: "Scoring",
          title: "Count odd tricks",
          summary: "Translate tricks above six into partnership points.",
          action: "odd",
          group: "fixed-drills"
        },
        ...whistStrategyTopics.map(topic => ({ ...topic, label: topic.title, group: "fixed-drills" }))
      ]
    }
  ],
  playTabConfig: {
    actionAriaLabel: "Whist play actions",
    groupAriaLabel: "Whist partnership hand",
    groupEyebrow: "Partnership hand",
    primaryLabel: "Play Whist"
  },
  proTabConfig: {
    featuresAriaLabel: "Whist pro features",
    headingTitle: "More Whist.",
    headingSummary: "Play subscriber AI contracts or competitive settlement tables."
  }
};
