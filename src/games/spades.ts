import type { GameDefinition } from "./gameRegistry";
import { createGameTableDefinition, gameRulesCopy, type LearnPathStep } from "./tableFactory";

export type SpadesLearnPathAction = "object" | SpadesPracticeAction | "save-trump";
export type SpadesPracticeAction = "follow" | "trump" | "bid" | "bags" | "score" | "lead" | "nil" | "settle"
  | "bid-risk" | "bid-pressure" | "counting" | "cover-nil" | "attack-nil" | "match-plan";

export const spadesStrategyTopics = [
  { id: "spades-bid-risk", step: "Bidding", title: "Judge bidding risk", action: "bid-risk", summary: "Distinguish reliable winners, vulnerable kings and dangerous nil hands.", decisionFirst: false },
  { id: "spades-bid-pressure", step: "Bidding", title: "Read the total bids", action: "bid-pressure", summary: "Compare both partnerships' promises with thirteen available books.", decisionFirst: false },
  { id: "spades-counting", step: "Tactic", title: "Read the played cards", action: "counting", summary: "Track outstanding trumps and suits players have shown they cannot follow.", decisionFirst: false },
  { id: "spades-cover-nil", step: "Partnership", title: "Cover partner's nil", action: "cover-nil", summary: "Take a dangerous trick away from partner, or save your cover when it is safe.", decisionFirst: false },
  { id: "spades-attack-nil", step: "Tactic", title: "Challenge an opponent's nil", action: "attack-nil", summary: "Leave a nil bidder winning when you can, without forgetting your own bid.", decisionFirst: false },
  { id: "spades-match-plan", step: "Scoring", title: "Set or avoid bags", action: "match-plan", summary: "Compare both sides' scores before deciding whether an extra book is worth taking.", decisionFirst: false }
] as const satisfies readonly LearnPathStep<SpadesLearnPathAction>[];

export const spadesPartnerMiniHand = {
  id: "spades-save-trump", step: "Mini-hand", kind: "mini-hand", action: "save-trump",
  title: "Save your trump", summary: "Let your partner win, then see what your saved spade can do."
} satisfies LearnPathStep<SpadesLearnPathAction>;

export const spadesDef: GameDefinition<SpadesLearnPathAction | SpadesPracticeAction> = {
  catalog: { group: "partners-tricks", title: "Spades", card: { rank: "A", suit: "S" },
    summary: "Bid your tricks. Spades are always trump." },
  table: createGameTableDefinition({
    id: "spades",
    title: "Spades table",
    family: "Whist",
    referenceId: "spades",
    guided: {
      goal: "You and Barbu share a trick target. Spades are trump: they beat cards of other suits.",
      firstDecision: "Look at your cards, then bid how many tricks you expect to win. Nil is a bid of zero: you must take none."
    },
    scorecard: {
      label: "Spades scorecard",
      unitLabel: "Books",
      objective: "Meet your bid",
      leaderRule: "high-score"
    },
    learn: {
      pathAriaLabel: "Spades lesson path",
      pathEyebrow: "Training path",
      pathTitle: "Learn the Spades table",
      progressAriaLabel: "Spades course progress",
      nextSummary: "Start by seeing your hand, estimating a bid, then playing to the partnership target.",
      completeSummary: "Bring your bids, card reading, nil tactics and score decisions into a guided hand.",
    },
    tabIntros: {
      learn: {
        eyebrow: "Learn",
        title: "Learn fixed-trump trick play.",
        summary:
          "Learn how tricks work, bid with your partner and play toward your shared target. Spades are always trump."
      },
      play: {
        eyebrow: "Play",
        title: "Play a Spades hand.",
        summary:
          "Play You and Barbu against Left and Right with spades fixed as trump, visible bids, bags, and match scoring."
      },
      perfect: {
        eyebrow: "Pro",
        title: "Paid Spades tables.",
        summary: "Pro is for subscriber AI partners, competitive play, and advanced bidding practice."
      }
    },
    defaultTab: "play",
    actionsByTab: {
      learn: [
        { id: "reference", label: gameRulesCopy.referenceTitle, destination: "Spades rules" },
        { id: "fixed-trump", label: "Spades trump", destination: "Spades fixed-trump concept" },
        { id: "books", label: "Books", destination: "Spades books concept" },
        { id: "bidding", label: "Bidding", destination: "Spades bidding concept" }
      ],
      play: [{ id: "play-spades", label: "Play Spades", destination: "Spades scored hand" }]
    }
  }),
  learnSteps: [
    {
      id: "spades-object",
      step: "Concept",
      title: "Win your books",
      summary: "Spades is partnership trick-taking where each side tries to win the books it promised.",
      action: "object"
    },
    {
      id: "spades-follow-suit",
      step: "Rule",
      title: "Follow suit first",
      summary: "Follow the led suit when possible; when void, you may trump or discard.",
      action: "follow"
    },
    {
      id: "spades-trump",
      step: "Trump",
      title: "Spades always trump",
      summary: "A low spade can beat a high plain-suit card once you are void.",
      action: "trump"
    },
    {
      id: "spades-leading", step: "Rule", title: "Lead spades legally",
      summary: "Know when spades are unbroken, broken, or your only remaining suit.", action: "lead"
    },
    {
      id: "spades-books",
      step: "Scoring",
      title: "Count books",
      summary: "Each trick is a book. Estimate your bid from visible winners and realistic nil chances.",
      action: "bid"
    },
    ...spadesStrategyTopics.slice(0, 2),
    spadesPartnerMiniHand,
    spadesStrategyTopics[2],
    {
      id: "spades-nil", step: "Tactic", title: "Play nil",
      summary: "Duck, shed dangerous winners and help partner after a failed nil.", action: "nil"
    },
    ...spadesStrategyTopics.slice(3, 5),
    {
      id: "spades-bags",
      step: "Tactic",
      title: "Avoid extra bags",
      summary: "Extra tricks still score, but they become bags you should track.",
      action: "bags"
    },
    {
      id: "spades-scoring",
      step: "Scoring",
      title: "Score a hand",
      summary: "Separate contract points, nil, bags and the ten-bag penalty.",
      action: "score"
    },
    {
      id: "spades-settlement", step: "Scoring", title: "Nil and set bids",
      summary: "Score a missed bid and successful nil, including when partner is set.", action: "settle"
    },
    spadesStrategyTopics[5]
  ],
  practiceGroups: [
    {
      id: "fixed-drills",
      ariaLabel: "Spades practice drills",
      eyebrow: "Practice set",
      title: "Practice one Spades habit.",
      layout: "entry-grid",
      entries: [
        {
          id: "books-and-partners", label: "Books", title: "Win your books",
          summary: "Identify the winner, the partnership and who leads next.", action: "object", group: "fixed-drills"
        },
        {
          id: "follow-suit",
          label: "Rule",
          title: "Follow suit",
          summary: "Play three short table decisions where the led suit comes before trump.",
          action: "follow",
          group: "fixed-drills"
        },
        {
          id: "trump-or-discard",
          label: "Trump",
          title: "Trump or discard",
          summary: "Practice when to cut, preserve, or overtrump with spades.",
          action: "trump",
          group: "fixed-drills"
        },
        {
          id: "legal-leads", label: "Rule", title: "Lead spades legally",
          summary: "Try the unbroken-spades rule and its exceptions.", action: "lead", group: "fixed-drills"
        },
        {
          id: "bid-books",
          label: "Bidding",
          title: "Bid books",
          summary: "Read three full thirteen-card hands and choose a starter bid or nil.",
          action: "bid",
          group: "fixed-drills"
        },
        {
          id: "play-nil", label: "Nil", title: "Play nil",
          summary: "Keep nil intact and change plans after it fails.", action: "nil", group: "fixed-drills"
        },
        {
          id: "score-hand", label: "Scoring", title: "Score a hand",
          summary: "Calculate made bids, failed nil and a ten-bag penalty.", action: "score", group: "fixed-drills"
        },
        {
          id: "bags",
          label: "Scoring",
          title: "Avoid bags",
          summary: "Practice ducking extra tricks while still protecting nil when it matters.",
          action: "bags",
          group: "fixed-drills"
        },
        {
          id: "nil-settlement", label: "Scoring", title: "Nil and set bids",
          summary: "Separate nil success from partner's made or missed contract.", action: "settle", group: "fixed-drills"
        },
        ...spadesStrategyTopics.map(topic => ({ ...topic, label: topic.title, group: "fixed-drills" }))
      ]
    }
  ],
  playTabConfig: {
    actionAriaLabel: "Spades play actions",
    groupAriaLabel: "Spades hand",
    groupEyebrow: "Partnership hand",
    primaryLabel: "Play Spades",
    supportingCopy:
      "Play a partnership hand with spades always trump. The table estimates hidden bids, you adjust your own, and the hand scores nil, bags, and ten-bag penalties.",
    footerNote: "You and Barbu play against Left and Right."
  },
  proTabConfig: {
    featuresAriaLabel: "Spades pro features",
    headingTitle: "More Spades.",
    headingSummary: "Play subscriber AI partners, competitive matches, and advanced bid review."
  }
};
