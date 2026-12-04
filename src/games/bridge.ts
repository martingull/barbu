import type { GameDefinition } from "./gameRegistry";
import { createGameTableDefinition, gameRulesCopy, type LearnPathStep } from "./tableFactory";
import { bridgeSystemAgreement, type BridgeBiddingSystemId } from "../domain/bridgeSystems";

export type BridgeLearnPathAction = "contracts" | "roles" | "winners" | "bidding" | "responding" | "support" | "rebidding" | "stayman" | "transfers"
  | "declarer" | "dummy" | "defense" | "strong-opening" | "suit-response" | "notrump-choice" | "competitive"
  | "loser-plan" | "suit-declarer" | "suit-defense" | "score";
export type BridgePracticeAction = Exclude<BridgeLearnPathAction, "contracts" | "dummy">;

export const bridgeBiddingAgreement = "Barbu Natural: five-card majors and a 15-17 1NT. Not Acol or complete SAYC; check your club's agreements.";
export const bridgeBiddingSkillId = (id: string, system: BridgeBiddingSystemId) =>
  system !== "barbu-natural" && ["bridge-bidding", "bridge-responding", "bridge-support", "bridge-rebidding", "bridge-stayman", "bridge-transfers", "bridge-strong-opening", "bridge-suit-response", "bridge-notrump-choice", "bridge-competitive"].includes(id)
    ? id.replace("bridge-", system === "acol-foundation" ? "bridge-acol-" : "bridge-american-") : id;

export const bridgeEntryMiniHand = {
  id: "bridge-save-entry", step: "Mini-hand", kind: "mini-hand", action: "save-entry",
  title: "Save the entry to dummy", summary: "Set up a club winner, then use dummy's ace to get back and take it."
} satisfies LearnPathStep;
export const bridgeBothHandsMiniHand = {
  id: "bridge-both-hands", step: "Mini-hand", kind: "mini-hand", action: "both-hands",
  title: "Play both hands", summary: "Take over North's declarer decisions and play three tricks from North and South dummy."
} satisfies LearnPathStep;

export const bridgeDef: GameDefinition<BridgeLearnPathAction | BridgePracticeAction | typeof bridgeEntryMiniHand.action | typeof bridgeBothHandsMiniHand.action> = {
  catalog: { group: "partners-tricks", title: "Bridge", card: { rank: "K", suit: "D" },
    summary: "Bid a contract, then play as declarer or defend." },
  table: createGameTableDefinition({
    id: "bridge",
    title: "Bridge table",
    family: "Bridge",
    referenceId: "bridge",
    guided: {
      goal: "Bid with your partner to set a contract: how many tricks your side promises and which suit, if any, is trump.",
      firstDecision: "Start by looking at South's cards. Choose a call using the selected bidding system, or pass. If the other side wins the auction, try to stop them making their contract."
    },
    scorecard: {
      label: "Bridge scorecard",
      unitLabel: "Points",
      objective: "Contract vs Tricks made",
      leaderRule: "high-score"
    },
    learn: {
      pathAriaLabel: "Bridge lesson path",
      pathEyebrow: "Training path",
      pathTitle: "Learn the Bridge table",
      progressAriaLabel: "Bridge course progress",
      nextSummary: "Read the contract and seats, build your bidding agreements, then practise declarer play and defense.",
      completeSummary: "Bring your contract, bidding and card-play decisions into a guided board.",
    },
    tabIntros: {
      learn: {
        eyebrow: "Learn",
        title: "Learn declarer and defense.",
        summary:
          `Learn bidding, dummy, declarer play and defense. ${bridgeBiddingAgreement}`
      },
      play: {
        eyebrow: "Play",
        title: "Play a Bridge hand.",
        summary:
          "Play South and North against East and West. Bid a natural system, declare the contract, and play with a visible dummy."
      },
      perfect: {
        eyebrow: "Pro",
        title: "Paid Bridge tables.",
        summary: "Pro is for subscriber AI partnerships and competitive play."
      }
    },
    defaultTab: "play",
    actionsByTab: {
      learn: [
        { id: "reference", label: gameRulesCopy.referenceTitle, destination: "Bridge rules" },
        { id: "bidding", label: "Bidding", destination: "Bridge bidding concept" },
        { id: "responding", label: "Respond to 1NT", destination: "Bridge responding concept" },
        { id: "support", label: "Support partner's major", destination: "Bridge support concept" },
        { id: "declarer", label: "Declarer play", destination: "Bridge declarer concept" },
        { id: "dummy", label: "The Dummy", destination: "Bridge dummy concept" },
        { id: "defense", label: "Defense", destination: "Bridge defense concept" }
      ],
      play: [{ id: "play-bridge", label: "Play Bridge", destination: "Bridge partnership hand" }]
    }
  }),
  learnSteps: [
    {
      id: "bridge-contracts", step: "Start", title: "Read the contract",
      summary: "Find the trump suit and the number of tricks your partnership needs.", action: "contracts"
    },
    {
      id: "bridge-roles", step: "Seats", title: "Who declares?",
      summary: "Find declarer, the opening leader and dummy from the auction.", action: "roles"
    },
    {
      id: "bridge-dummy", step: "Seats", title: "The Dummy",
      summary: "Declarer directs dummy: follow suit from the hand whose turn it is, not the other hand.", action: "dummy"
    },
    bridgeBothHandsMiniHand,
    { id: "bridge-winners", step: "Count", title: "Count sure winners", summary: "Count top cards across both hands in no trump, without counting the same trick twice.", action: "winners" },
    {
      id: "bridge-bidding",
      step: "System",
      title: "Opening bids",
      summary: "Know when to pass, when to open 1NT, and when to show a five-card major.",
      action: "bidding"
    },
    {
      id: "bridge-responding", step: "Partnership", title: "Respond to 1NT",
      summary: "Add your strength to partner's range: pass, invite, or bid game.", action: "responding"
    },
    {
      id: "bridge-support", step: "Fit", title: "Support partner's major",
      summary: "Find an eight-card fit, then choose a simple raise, an invitation or game.", action: "support"
    },
    {
      id: "bridge-declarer",
      step: "Concept",
      title: "Declarer play",
      summary: "The declarer plays both their own hand and their partner's exposed hand.",
      action: "declarer"
    },
    bridgeEntryMiniHand,
    {
      id: "bridge-defense",
      step: "Partnership",
      title: "Defense",
      summary: "The defenders work together to defeat the declarer's contract.",
      action: "defense"
    }
  ],
  practiceGroups: [
    {
      id: "bridge-drills",
      ariaLabel: "Bridge practice drills",
      eyebrow: "Practice set",
      title: "Practice one Bridge habit.",
      layout: "entry-grid",
      entries: [
        {
          id: "bidding",
          label: "Bidding",
          title: "Opening bids",
          summary: "Practice pass, 1NT, and five-card-major openings from the Bridge table.",
          action: "bidding",
          group: "bridge-drills"
        },
        {
          id: "responding", label: "Respond", title: "Respond to 1NT",
          summary: "Choose a partnership target after a 15-17 1NT opening.",
          action: "responding", group: "bridge-drills"
        },
        {
          id: "support", label: "Support", title: "Support partner's major",
          summary: "Raise partner's five-card major with support and the right strength.",
          action: "support", group: "bridge-drills"
        },
        {
          id: "declarer-play",
          label: "Declarer",
          title: "Declarer play",
          summary: "Practice finesses, establishing long suits, and timing winners in no trump.",
          action: "declarer",
          group: "bridge-drills"
        },
        {
          id: "defense",
          label: "Defense",
          title: "Defense",
          summary: "Practice opening leads, third-hand play, and preserving partner's winners.",
          action: "defense",
          group: "bridge-drills"
        }
      ]
    }
  ],
  playTabConfig: {
    actionAriaLabel: "Bridge play actions",
    groupAriaLabel: "Bridge partnership hand",
    groupEyebrow: "Partnership hand",
    primaryLabel: "Play Bridge"
  },
  proTabConfig: {
    featuresAriaLabel: "Bridge pro features",
    headingTitle: "More Bridge.",
    headingSummary: "Play subscriber AI contracts or competitive settlement tables."
  }
};

export function bridgeDefinitionFor(system: BridgeBiddingSystemId): GameDefinition {
  if (system === "barbu-natural") return bridgeDef;
  const learnSteps: GameDefinition["learnSteps"] = bridgeDef.learnSteps.map(step => ({ ...step, id: bridgeBiddingSkillId(step.id, system),
    summary: step.action === "bidding" ? system === "acol-foundation"
      ? "Count points, use a weak 1NT, or open a four-card suit with a plan for your rebid."
      : "Count points, show five-card majors first, and recognise when to open notrump or a minor."
      : step.summary }));
  learnSteps.splice(learnSteps.findIndex(step => step.action === "support") + 1, 0,
    { id: bridgeBiddingSkillId("bridge-rebidding", system), step: "Rebid", title: "Rebid in notrump", action: "rebidding", summary: system === "acol-foundation" ? "Show 15-19 balanced after opening a suit and hearing a one-level response." : "Use the opening suit and strength to choose a balanced rebid or jump rebid." },
    { id: bridgeBiddingSkillId("bridge-stayman", system), step: "Enquire", title: "Find a major with Stayman", action: "stayman", summary: "Ask about a four-card major, interpret the answer and choose the target." });
  if (system === "standard-american") learnSteps.splice(learnSteps.findIndex(step => step.action === "stayman") + 1, 0, {
    id: bridgeBiddingSkillId("bridge-transfers", system), step: "Transfer", title: "Use Jacoby transfers", action: "transfers", summary: "Show a five-card major, let partner bid it, then describe your strength." });
  const addAfter = (after: string, action: BridgeLearnPathAction, step: string, title: string, summary: string) => {
    learnSteps.splice(learnSteps.findIndex(item => item.action === after) + 1, 0,
      { id: bridgeBiddingSkillId(`bridge-${action}`, system), action, step, title, summary });
  };
  addAfter("bidding", "strong-opening", "Open", "Weak twos and strong openings", "Distinguish long weak suits, artificial 2♣ and strong notrump.");
  addAfter("support", "suit-response", "Respond", "Respond to a suit opening", "Show a new suit, respond 1NT, or pass.");
  addAfter(system === "standard-american" ? "transfers" : "stayman", "notrump-choice", "Decide", "Choose a notrump response", "Compare a major enquiry, a long-suit response and natural notrump.");
  addAfter("notrump-choice", "competitive", "Compete", "Overcalls and takeout doubles", "Enter an opponent's auction and respond to partner's double.");
  addAfter("save-entry", "loser-plan", "Count", "Count your losers", "Work out how many tricks you can lose and how many losers to remove.");
  addAfter("loser-plan", "suit-declarer", "Plan", "Declare a trump contract", "Draw trumps, ruff in dummy and discard losers.");
  addAfter("defense", "suit-defense", "Defend", "Defend a trump contract", "Choose leads, return partner's suit and use trumps wisely.");
  addAfter("suit-defense", "score", "Score", "Score a duplicate board", "Calculate partscore, game, vulnerability and doubled contracts.");
  return { ...bridgeDef, learnSteps, table: { ...bridgeDef.table,
    tabs: { ...bridgeDef.table.tabs, learn: { ...bridgeDef.table.tabs.learn,
      intro: { ...bridgeDef.table.tabs.learn.intro,
        summary: `Learn bidding, dummy, declarer play and defense. ${bridgeSystemAgreement(system)}` } } } },
    practiceGroups: bridgeDef.practiceGroups.map(group => ({ ...group, entries: [
      ...(group.entries ?? []).map(entry => ({ ...entry, summary: learnSteps.find(step => step.action === entry.action)?.summary ?? entry.summary })),
      ...learnSteps.filter(step => !bridgeDef.learnSteps.some(base => base.action === step.action)).map(step => ({
        id: step.action, label: step.title, title: step.title, summary: step.summary, action: step.action, group: group.id }))
    ] })) };
}
