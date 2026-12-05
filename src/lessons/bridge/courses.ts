import type { CourseContent } from "../courseTypes";
import { bridgeDeclarerExamples } from "./interactiveExamples";
import { bridgeDef, bridgeDefinitionFor, bridgeBiddingSkillId } from "../../games/bridge";
import { bridgeBiddingSystems, defaultBridgeSystem, type BridgeBiddingSystemId } from "../../domain/bridgeSystems";
import { acolPrinciples } from "./acol";
import { americanPrinciples } from "./american";
import { bridgeChoiceSteps, type BridgeChoiceTopic } from "./learning";
import { bridgeSuitCount } from "../../domain/bridgeBidding";
import { suitSymbol } from "../../presentation/cardDisplay";
import { advancedBiddingPrinciples, isAdvancedBiddingTopic } from "./advancedBidding";
import { bridgeSuitPlaySteps, suitPlayPrinciples } from "./suitPlay";
import { bridgeScoringPrinciple, bridgeScoringSteps } from "./scoring";
import { bridgeLoserPrinciple, bridgeLoserSteps } from "./losers";

import { bridgeRolePrinciple, bridgeRoleSteps, bridgeWinnerPrinciple, bridgeWinnerSteps } from "./playFoundations";

const courses: CourseContent[] = [
  {
    id: "bridge-contracts", game: "bridge", pathStepId: "bridge-contracts",
    practiceTarget: { kind: "practice", game: "bridge", action: "contracts" },
    contract: "Bridge", title: "Read the contract",
    concept: {
      heading: "A target for two partners.",
      body: "You sit South, opposite your partner North. You each get 13 cards, as do East and West. Before playing, the players take turns bidding or passing. This is the auction. The winning bid sets a contract: a trick target and a trump suit, or no trump.",
      points: [
        { marker: "Trick", text: "One card from each player makes a trick. Follow the suit of the first card if you have it. The winner leads next." },
        { marker: "Trump", text: "The highest trump played wins. Without a trump, the highest card of the suit played first wins. Ace is high." },
        { marker: "Target", text: "Add six to the contract level. 1♥ needs seven tricks; 4♠ needs ten. NT means there is no trump suit." }
      ]
    },
    example: {
      heading: "4S means ten tricks with spades as trump.",
      body: "Declarer is the player trying to make the contract. Dummy is declarer's partner. Their tricks count together; the other two players defend.",
      ariaLabel: "Bridge contract example", pendingBySeat: {},
      tableCards: [{ seat: "You", card: { id: "AS", rank: "A", suit: "S", label: "AS" } }],
      sequence: [
        { label: "Level", text: "6 + 4 = 10 tricks needed out of 13." },
        { label: "Suit", text: "Spades are trump for this hand." },
        { label: "Result", text: "Ten tricks makes the contract. Nine is one trick short." }
      ]
    },
    review: { heading: "Read the target before playing.", body: "Contract level plus six gives the partnership target. Check the strain separately: a suit or no trump.", points: [] }
  },
  {
    id: "bridge-roles", game: "bridge", pathStepId: "bridge-roles", contract: "Bridge", title: "Who declares?",
    practiceTarget: { kind: "practice", game: "bridge", action: "roles" },
    concept: { heading: "The auction assigns four roles.", body: bridgeRolePrinciple, points: [
      { marker: "First", text: "The player who first named the final strain declares, even if their partner made the last bid." },
      { marker: "Lead", text: "The defender clockwise after declarer plays the first card." },
      { marker: "Dummy", text: "Declarer's partner reveals their cards only after that lead and does not choose plays independently." }
    ] },
    example: { heading: "North opens hearts. South raises to game.", body: bridgeRoleSteps()[0].context,
      ariaLabel: "Bridge roles example", pendingBySeat: { Tutor: "North Declarer", Right: "East leads", You: "South Dummy", Left: "West Defender" },
      tableCards: [], sequence: [{ label: "Roles", text: bridgeRoleSteps()[0].explanations.Tutor }] },
    review: { heading: "Find declarer first.", body: bridgeRolePrinciple, points: [] }
  },
  {
    id: "bridge-winners", game: "bridge", pathStepId: "bridge-winners", contract: "Bridge", title: "Count sure winners",
    practiceTarget: { kind: "practice", game: "bridge", action: "winners" },
    concept: { heading: "Plan before playing the first card.", body: bridgeWinnerPrinciple, points: [
      { marker: "Top", text: "Start with the ace, then count consecutive top ranks across both hands." },
      { marker: "Length", text: "Do not count more tricks than the longer hand's length in the suit." },
      { marker: "Entry", text: "A winner must be reachable. Keep a card that transfers the lead to the hand with winners." }
    ] },
    example: { heading: "Two hands, three sure tricks.", body: bridgeWinnerSteps()[0].contextDetail!,
      ariaLabel: "Bridge sure winners example", pendingBySeat: {}, tableCards: [],
      sequence: [{ label: "Count", text: bridgeWinnerSteps()[0].explanations["3"] }] },
    review: { heading: "Count tricks, not just high cards.", body: bridgeWinnerPrinciple, points: [] }
  },
  {
    id: "bridge-bidding", game: "bridge", pathStepId: "bridge-bidding",
    practiceTarget: { kind: "practice", game: "bridge", action: "bidding" },
    contract: "Bridge", title: "Opening bids",
    concept: {
      heading: "Describe your hand to partner.",
      body: "An opening bid describes strength and shape, not a promise to win that many tricks alone. Barbu Natural uses five-card majors and a 15-17 1NT opening, not Acol. Check your club's partnership agreements before applying these ranges.",
      points: [
        { marker: "Count", text: "Ace = 4, king = 3, queen = 2, jack = 1 high-card points." },
        { marker: "Shape", text: "Open 1NT with 15-17 points and a balanced hand, even with a five-card major. A 5-3-3-2 hand is balanced." },
        { marker: "Suit", text: "On an ordinary opening hand outside the 1NT range, show a five-card major. Weak hands can pass." }
      ]
    },
    example: {
      heading: "A balanced 16-point hand opens 1NT.",
      body: "The honors below total 16 points. With the other nine cards giving a balanced shape, 1NT tells partner both the strength range and the shape.",
      ariaLabel: "Bridge bidding example", pendingBySeat: {},
      tableCards: [
        { seat: "You", card: { id: "AS", rank: "A", suit: "S", label: "AS" } },
        { seat: "You", card: { id: "AH", rank: "A", suit: "H", label: "AH" } },
        { seat: "You", card: { id: "AD", rank: "A", suit: "D", label: "AD" } },
        { seat: "You", card: { id: "AC", rank: "A", suit: "C", label: "AC" } }
      ],
      sequence: [
        { label: "Strength", text: "Four aces give 16 high-card points." },
        { label: "Shape", text: "A 4-3-3-3 hand is balanced." },
        { label: "Call", text: "Open 1NT. Partner chooses how to continue from their own hand." }
      ]
    },
    review: {
      heading: "Check strength and shape together.",
      body: "The opening bid starts a conversation through legal calls. It does not reveal your cards or guarantee the final contract.",
      points: [
        { marker: "Points", text: "Count your honors before choosing an opening." },
        { marker: "Agreement", text: "Here 1NT takes priority when both bids fit. Some partnerships agree to show the major first." },
        { marker: "Pass", text: "Passing a weak hand is a useful, legal call." }
      ]
    }
  },
  {
    id: "bridge-responding", game: "bridge", pathStepId: "bridge-responding",
    practiceTarget: { kind: "practice", game: "bridge", action: "responding" },
    contract: "Bridge", title: "Respond to 1NT",
    concept: {
      heading: "Count the partnership, not just yourself.",
      body: "In Barbu Natural, partner's 1NT shows 15-17 high-card points. With a balanced hand and no four-card major, add your points to that range. Around 25 combined points is a guide to 3NT, not a guarantee of nine tricks.",
      points: [
        { marker: "Pass", text: "With 0-7 points and a balanced hand, stay in 1NT. You do not need to bid just because partner did." },
        { marker: "Invite", text: "With 8-9 points, bid 2NT: ask partner to choose between stopping and bidding game." },
        { marker: "Game", text: "With 10-15 points, bid 3NT. Making it earns a game bonus, but requires nine tricks." }
      ]
    },
    example: {
      heading: "Nine plus 15-17 leaves a choice.",
      body: "North opens 1NT and East passes. You are South with a balanced nine points and no four-card major. The partnership has 24-26 points: enough for game only at the stronger end.",
      ariaLabel: "Bridge response example", pendingBySeat: {},
      tableCards: [
        { seat: "You", card: { id: "AS", rank: "A", suit: "S", label: "AS" } },
        { seat: "You", card: { id: "KD", rank: "K", suit: "D", label: "KD" } },
        { seat: "You", card: { id: "QH", rank: "Q", suit: "H", label: "QH" } }
      ],
      sequence: [
        { label: "Count", text: "An ace, king and queen total nine points: 4 + 3 + 2." },
        { label: "Invite", text: "Respond 2NT. Unlike 3NT, this lets partner pass rather than commit to game." },
        { label: "Partner", text: "Barbu's opener passes with 15-16 and bids 3NT with 17. This is a simplified strength rule; real pairs also judge their card quality." }
      ]
    },
    review: {
      heading: "Use partner's bid as information.",
      body: "These choices assume an uncontested 15-17 1NT opening, balanced hands and no four-card major. Different systems, long suits and stronger hands need different responses.",
      points: [
        { marker: "Range", text: "Partner has shown a range, not an exact point count or their hidden cards." },
        { marker: "Target", text: "1NT needs seven tricks, 2NT eight, and 3NT nine. Points help choose a target; they are not tricks." },
        { marker: "Agree", text: "Barbu Natural is not Acol. Agree the 1NT range and responses with your partner before playing at a club." }
      ]
    }
  },
  {
    id: "bridge-support", game: "bridge", pathStepId: "bridge-support",
    practiceTarget: { kind: "practice", game: "bridge", action: "support" },
    contract: "Bridge", title: "Support partner's major",
    concept: {
      heading: "Find a fit before choosing the height.",
      body: "North opens 1♥ or 1♠ and East passes. In Barbu Natural this shows at least five cards in that major. Your three-card support gives the partnership at least eight trumps: a fit.",
      points: [
        { marker: "Raise", text: "With 6-9 high-card points and support, raise to two of partner's major. This does not invite game." },
        { marker: "Invite", text: "With 10-12 points and support, raise to three. Partner may pass or bid game with extra strength." },
        { marker: "Game", text: "With 13+ points and support, these hands bid four of the major: a ten-trick game target." }
      ]
    },
    example: {
      heading: "Five plus three makes a fit.",
      body: "North opens 1♥ and East passes. South has three hearts and 10 high-card points. Respond 3♥ to show the fit and invite North to game, not to promise nine tricks from South alone.",
      ariaLabel: "Bridge major support example", pendingBySeat: {},
      tableCards: [
        { seat: "You", card: { id: "KH", rank: "K", suit: "H", label: "KH" } },
        { seat: "You", card: { id: "8H", rank: "8", suit: "H", label: "8H" } },
        { seat: "You", card: { id: "3H", rank: "3", suit: "H", label: "3H" } }
      ],
      sequence: [
        { label: "Fit", text: "North has at least five hearts; South has three. Together there are at least eight." },
        { label: "Strength", text: "Count all South's honors, not just hearts: 10-12 HCP is an invitation in this agreement." },
        { label: "Target", text: "3♥ needs nine tricks if North passes; 4♥ needs ten and earns a game bonus if made." }
      ]
    },
    review: {
      heading: "Support tells partner about fit and strength.",
      body: "These are uncontested responses to a one-level major opening, using balanced hands with three-card support. A fit helps select trumps; neither points nor length guarantees tricks.",
      points: [
        { marker: "Not NT", text: "With this major-suit fit, raise partner rather than apply the balanced 1NT-response ranges." },
        { marker: "Agreement", text: "Barbu Natural uses direct invitational raises. Other club systems can give a jump raise a different meaning." },
        { marker: "Scope", text: "Short suits, extra trump length, interference and slam-strength hands need further partnership agreements." }
      ]
    }
  },
  {
    id: "bridge-declarer", game: "bridge", pathStepId: "bridge-declarer",
    practiceTarget: { kind: "practice", game: "bridge", action: "declarer" },
    contract: "Bridge", title: "Declarer play",
    concept: {
      heading: "Make a plan for both hands.",
      body: "Declarer chooses cards from their own hand and dummy. The contract sets the target: a level-one contract needs seven tricks, a level-two contract needs eight.",
      points: [
        { marker: "Target", text: "Add six to the contract level to find the tricks needed." },
        { marker: "Count", text: "Count sure winners before spending high cards." },
        { marker: "Plan", text: "Use long suits and finesses to develop extra tricks." },
        { marker: "Access", text: "A high card in the shorter hand can block the longer hand. Sometimes you must play it under dummy's higher card to keep dummy on lead." }
      ]
    },
    example: {
      heading: "Keep a route to dummy's winners.",
      body: "Compare two late positions in 3NT. In one, South must unblock a high card; in the other, South must preserve it to win a later trick.",
      ariaLabel: "Bridge declarer example", pendingBySeat: { You: "South Declarer" },
      interactiveSteps: bridgeDeclarerExamples(),
      tableCards: [
        { seat: "Left", card: { id: "5S", rank: "5", suit: "S", label: "5S" } },
        { seat: "Tutor", card: { id: "AS", rank: "A", suit: "S", label: "AS" } },
        { seat: "Right", card: { id: "3S", rank: "3", suit: "S", label: "3S" } }
      ],
      sequence: [
        { label: "Target", text: "You need all three remaining tricks." },
        { label: "Access", text: "North's ace is winning. Decide which spade South should play." },
        { label: "Contrast", text: "If Q♠ is still out, you may need to keep the king in South." }
      ]
    },
    review: {
      heading: "Winning this trick is only part of the plan.",
      body: "Think about how today's play creates or protects later winners. Sometimes conceding a trick is necessary to establish a suit.",
      points: [
        { marker: "Target", text: "Keep the contract's total trick requirement in mind." },
        { marker: "Entries", text: "Keep a way to reach winners in the other hand." },
        { marker: "Timing", text: "Do not cash every high card just because it can win now." }
      ]
    }
  },
  {
    id: "bridge-dummy", game: "bridge", pathStepId: "bridge-dummy",
    practiceTarget: { kind: "practice", game: "bridge", action: "dummy" },
    contract: "Bridge", title: "The Dummy",
    concept: {
      heading: "One player directs two separate hands.",
      body: "After the opening lead, declarer's partner exposes their cards as dummy. At a club, dummy plays only the cards declarer names. Here you direct both hands whenever North-South declares, even when North won the auction. The two hands remain separate.",
      points: [
        { marker: "Reveal", text: "Dummy becomes visible only after the opening lead." },
        { marker: "Turn", text: "Play from whichever hand is next in clockwise order." },
        { marker: "Suit", text: "The hand playing must follow suit if that hand can." }
      ]
    },
    example: {
      heading: "West leads. North dummy plays next.",
      body: "South is declarer and North is dummy. After West's opening lead, South selects a card from North's hand, not from South's own cards.",
      ariaLabel: "Bridge dummy example", pendingBySeat: { Tutor: "North Dummy", Right: "East Defender", You: "South Declarer" },
      tableCards: [{ seat: "Left", card: { id: "KH", rank: "K", suit: "H", label: "KH" } }],
      sequence: [
        { label: "West", text: "The opening lead is the king of hearts." },
        { label: "North", text: "Dummy follows with a heart if North has one." },
        { label: "South", text: "Declarer waits for East before playing from South's hand." }
      ]
    },
    review: {
      heading: "Watch the active hand, not just the player.",
      body: "Dummy is not an extra opponent. Declarer coordinates both partnership hands while respecting each hand's own cards and turn.",
      points: [
        { marker: "Separate", text: "A heart in South does not require North to follow hearts." },
        { marker: "Control", text: "Declarer chooses dummy's cards." },
        { marker: "Entries", text: "Plan how to move the lead between the two hands." }
      ]
    }
  },
  {
    id: "bridge-defense", game: "bridge", pathStepId: "bridge-defense",
    practiceTarget: { kind: "practice", game: "bridge", action: "defense" },
    contract: "Bridge", title: "Defense",
    concept: {
      heading: "Defend as a partnership.",
      body: "The two defenders try to stop declarer reaching the contract target. Each defender sees their own hand and dummy, but not partner's cards.",
      points: [
        { marker: "Lead", text: "Against no trump, consider building tricks in a long suit." },
        { marker: "Partner", text: "Use the auction and played cards to read partner's plan." },
        { marker: "Save", text: "Do not spend a high card unnecessarily over partner's winner." }
      ]
    },
    example: {
      heading: "Partner leads low. Dummy plays the eight.",
      body: "North is your partner and East is dummy. From king-jack-three of spades, South can play the king to make declarer spend the ace.",
      ariaLabel: "Bridge defense example", pendingBySeat: { You: "South Defender", Left: "West Declarer" },
      tableCards: [
        { seat: "Tutor", card: { id: "4S", rank: "4", suit: "S", label: "4S" } },
        { seat: "Right", card: { id: "8S", rank: "8", suit: "S", label: "8S" } }
      ],
      sequence: [
        { label: "Partner", text: "North leads a low spade." },
        { label: "Dummy", text: "East's eight is currently winning." },
        { label: "South", text: "Play the king rather than letting declarer win cheaply with the queen." }
      ]
    },
    review: {
      heading: "Build tricks together without wasting winners.",
      body: "Defensive habits depend on the position. Third hand often plays high, but a high card is not needed when partner's card is already certain to win.",
      points: [
        { marker: "Observe", text: "Track the led suit, dummy's cards, and the current winner." },
        { marker: "Support", text: "Help develop partner's suit when the position calls for it." },
        { marker: "Preserve", text: "Keep high cards that can take useful later tricks." }
      ]
    }
  }
];

export const bridgeCourses = bridgeDef.learnSteps.filter(step => step.kind !== "mini-hand").map(step => courses.find(course => course.pathStepId === step.id)!);

export function bridgeCoursesFor(system: BridgeBiddingSystemId = defaultBridgeSystem): CourseContent[] {
  if (system === "barbu-natural") return bridgeCourses;
  const principles: Record<string, string> = { ...(system === "acol-foundation" ? acolPrinciples : americanPrinciples), ...advancedBiddingPrinciples(system) };
  const profile = bridgeBiddingSystems[system];
  return bridgeDefinitionFor(system).learnSteps.filter(step => step.kind !== "mini-hand").map(step => {
    const topic = step.action;
    if (topic === "suit-declarer" || topic === "suit-defense" || topic === "score" || topic === "loser-plan") {
      const scoring = topic === "score";
      const principle = scoring ? bridgeScoringPrinciple : topic === "loser-plan" ? bridgeLoserPrinciple : suitPlayPrinciples[topic];
      const example = scoring ? bridgeScoringSteps()[0] : topic === "loser-plan" ? bridgeLoserSteps()[0] : bridgeSuitPlaySteps(topic)[0];
      const points = topic === "loser-plan" ? [
        { marker: "Target", text: "4♠ needs ten tricks; the defenders may take three." },
        { marker: "Count", text: "Count likely losing cards by suit in the hand with more trumps, allowing for winners in dummy." },
        { marker: "Plan", text: "Four likely losers means you must remove at least one to make 4♠." }
      ] : topic === "suit-declarer" ? [
        { marker: "Count", text: "In 4♠, you need ten tricks. Count likely losers in your longer trump hand: e.g. two hearts and two diamonds means four losers, one too many." },
        { marker: "Ruff", text: "Use trump in the shorter hand to get rid of a loser when that hand is void." },
        { marker: "Timing", text: "Draw the enemy trumps first if you do not need those short-hand ruffs." }
      ] : topic === "suit-defense" ? [
        { marker: "Lead", text: "Lead the top of touching honors, or consider a singleton when partner can return the suit." },
        { marker: "Target", text: "Against 4♥, four defensive tricks defeat the contract." },
        { marker: "Ruff", text: "When void in the led suit, trump a useful trick, not partner's secure winner." }
      ] : [
        { marker: "Game", text: "3NT, 4♥/4♠ and 5♣/5♦ reach 100 contract points when made." },
        { marker: "Vuln.", text: "A board assigns vulnerability to neither, either or both partnerships before bidding. Vulnerable declarers earn larger game bonuses but risk larger penalties." },
        { marker: "Risk", text: "Undoubled undertricks cost 50 non-vulnerable or 100 vulnerable each." },
        { marker: "Extra", text: "Undoubled overtricks add 20 in minors, 30 in majors or NT. Doubled overtricks add 100 non-vulnerable or 200 vulnerable each." },
        { marker: "Double", text: "Double the contract points and add 50 if made. If down, non-vulnerable costs 100 first, 200 each for the next two, then 300 each. Vulnerable costs 200 first, then 300 each." },
        { marker: "Score", text: "Made contracts score positive for declarer. Failed contracts score negative for declarer; defenders receive the opposite." }
      ];
      return { id: step.id, pathStepId: step.id, game: "bridge", contract: "Bridge", title: step.title,
        practiceTarget: { kind: "practice", game: "bridge", action: topic },
        concept: { heading: step.title, body: principle, points },
        example: { heading: example.title,
          body: "trick" in example ? example.trick.beforeResult : `${example.context} ${example.contextDetail}`,
          ariaLabel: "Bridge worked example", pendingBySeat: {},
          tableCards: "trick" in example ? example.trick.hand.slice(0, 4).map(card => ({ seat: "You", card })) : [],
          sequence: [{ label: "Plan", text: "trick" in example ? example.trick.afterResult : example.explanations[example.correct] }] },
        review: { heading: "Remember the plan.", body: principle, points } };
    }
    if (!(topic in principles)) return bridgeCourses.find(course => course.pathStepId === step.id)!;
    const principle = principles[topic as keyof typeof principles];
    const example = bridgeChoiceSteps(topic as BridgeChoiceTopic, system)[topic === "stayman" ? 0 : 1];
    const honors = example.hand.filter(card => ["A", "K", "Q", "J"].includes(card.rank));
    const excerpt = [...honors, ...example.hand.filter(card => !honors.includes(card))].slice(0, 4);
    const id = bridgeBiddingSkillId(`bridge-${topic}`, system);
    return { id, pathStepId: id, game: "bridge", contract: "Bridge", title: step.title,
      practiceTarget: { kind: "practice", game: "bridge", action: topic },
      concept: { heading: "Agree the meaning before you bid.", body: principle, points: [
        { marker: "System", text: `${profile.name}: ${profile.summary}` },
        { marker: "Count", text: "Ace = 4, king = 3, queen = 2, jack = 1 high-card points. Shape and the earlier calls matter too." },
        { marker: "Club", text: "Check your club's system card. These are beginner agreements, not a complete competitive bidding system." }
      ] },
      example: { heading: example.title, body: `${example.prompt} ${example.explanations[example.correct]} The cards below are an excerpt, not the full hand.`,
        ariaLabel: `${profile.name.replace(" Foundation", "")} bidding example hand excerpt`, pendingBySeat: {},
        tableCards: excerpt.map(card => ({ seat: "You", card })),
        sequence: [{ label: "Auction", text: example.context }, { label: "Strength", text: example.contextDetail! },
          ...(topic === "bidding" && system === "standard-american" ? [{ label: "Shape", text: (["S", "H", "D", "C"] as const)
            .map(suit => `${bridgeSuitCount(example.hand, suit)}${suitSymbol(suit)}`).join(", ") + ": balanced, with a five-card major." }]
            : isAdvancedBiddingTopic(topic) ? [{ label: "Shape", text: (["S", "H", "D", "C"] as const)
              .map(suit => `${bridgeSuitCount(example.hand, suit)}${suitSymbol(suit)}`).join(", ") }] : []),
          { label: "Call", text: example.options.find(option => option.id === example.correct)!.label }] },
      review: { heading: "Read the whole auction.", body: principle, points: [
        { marker: "Target", text: "Points help choose a contract; they do not promise tricks." },
        { marker: "Scope", text: `${profile.transfers ? "Minor-suit transfers" : "Transfers"}, slam conventions and full competitive continuations are not included. Manual legal bids do not teach partner a new convention.` }
      ] } };
  });
}
