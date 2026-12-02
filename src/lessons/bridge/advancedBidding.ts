import { bridgeBiddingSystems, type BridgeBiddingSystemId } from "../../domain/bridgeSystems";
import type { BridgeAuctionCall } from "../../domain/types";
import { biddingLesson, type BiddingExample } from "./biddingLesson";

export type AdvancedBiddingTopic = "strong-opening" | "suit-response" | "notrump-choice" | "competitive";
export const advancedBiddingTopics = ["strong-opening", "suit-response", "notrump-choice", "competitive"] as const;
export const isAdvancedBiddingTopic = (action: string): action is AdvancedBiddingTopic =>
  advancedBiddingTopics.some(topic => topic === action);

const partner = (call: string): BridgeAuctionCall[] => [{ seat: "Tutor", call }, { seat: "Right", call: "Pass" }];
const opponent = (call: string): BridgeAuctionCall[] => [{ seat: "Right", call }];
const double: BridgeAuctionCall[] = [{ seat: "Left", call: "1D" }, { seat: "Tutor", call: "Double" }, { seat: "Right", call: "Pass" }];
const weakHeart = "QS 8S 3S KH JH 9H 7H 5H 2H JD 4D 6C 2C";
const weakSpade = "KS JS 9S 7S 5S 2S QH 8H 3H 9D 4D 6C 2C";
const noMajor = "KS 7S 2S QH 8H 3H JD 9D 4D JC 10C 6C 2C";
const noMajorTwo = "QS 8S 3S KH 9H 2H JD 8D 4D 10C 7C 5C 2C";

export function advancedBiddingPrinciples(system: BridgeBiddingSystemId): Record<AdvancedBiddingTopic, string> {
  const profile = bridgeBiddingSystems[system];
  return {
    "strong-opening": `A weak two in diamonds, hearts or spades shows a long suit and ${profile.weakTwo.join("-")} high-card points in this agreement. It takes bidding space away from opponents but promises fewer points than a one-level opening. Artificial 2♣ shows exceptional strength (here ${profile.strongTwo}+ HCP, subject to strong balanced openings); it does not promise clubs. A 2NT opening shows ${profile.twoNt.join("-")} balanced.`,
    "suit-response": `With responding strength (usually 6+ HCP), look for a fit or show a new four-card major at the one level. A new suit by an unpassed responder in an uncontested auction asks opener to bid again. A natural 1NT response to a suit is different from a 1NT opening: it describes limited strength when no better supported response is available, and is non-forcing in this agreement. A major raise needs ${profile.raiseSupport} cards here.`,
    "notrump-choice": profile.transfers
      ? "After partner's opening 1NT, use Stayman with invitation strength and a four-card major, transfer with a five-card major in these one-major hands, or choose pass, invitation or game directly with no major to explore. The strength and length both matter."
      : "After partner's weak 1NT, use Stayman with a four-card major and 11+ points, a natural two-level sign-off with a weak long major, or pass, invite or bid game directly with no major to explore. This agreement does not use transfers.",
    competitive: "An overcall is a natural bid after an opponent opens. At the one level, look for a good five-card suit and about 10+ points here. A low-level takeout double (X) instead shows opening strength, shortness in the opponents' suit and support for the other suits. Partner normally chooses an unbid suit even with few points. These are basic agreements, not every possible competitive convention."
  };
}

export function advancedBiddingSteps(topic: AdvancedBiddingTopic, system: BridgeBiddingSystemId) {
  const american = system === "standard-american";
  const profile = bridgeBiddingSystems[system];
  const ntWhy = american ? "2♦ transfers to hearts; 2♥ transfers to spades. Pass after acceptance with a weak hand."
    : "Bid the long major directly as a weak sign-off. This is not a transfer.";
  const examples: Record<AdvancedBiddingTopic, BiddingExample[]> = {
    "strong-opening": [
      { title: "Open with length, not strength", prompt: "South deals. Which call shows a weak hand with a six-card major?",
        why: `A weak two shows six cards here and ${profile.weakTwo.join("-")} HCP. You take away bidding room without claiming ordinary opening strength.`, options: ["Pass", "1H", "1S", "2H", "2S"],
        positions: [{ hand: weakHeart, call: "2H" }, { hand: weakSpade, call: "2S" }] },
      { title: "An artificial strong opening", prompt: "South deals with exceptional strength and an unbalanced hand. Which opening keeps the auction open?",
        why: "2♣ is artificial and strong, not a club-length bid. A normal one-level opening may be passed by a weak partner.", options: ["1H", "1S", "1NT", "2C", "2NT"],
        positions: [{ hand: "AS KS QS 8S 3S AH KH QH 2H AD KD 7D KC", call: "2C" }, { hand: "AS KS QS AH KH QH JH 3H AD KD 7D 6D KC", call: "2C" }] },
      { title: "A strong balanced opening", prompt: "Choose the opening with strong balanced shape and 20-21 HCP.",
        why: `2NT shows ${profile.twoNt.join("-")} balanced. Do not confuse this natural strong range with an artificial 2♣ opening or a weak two.`, options: ["1NT", "2C", "2H", "2NT"],
        positions: [{ hand: "KS 7S 4S AH KH QH JH 5H AD 6D 2D KC 3C", call: "2NT" }, { hand: "AS KS QS 8S 3S AH QH 2H AD 6D 2D QC 3C", call: "2NT" }] }
    ],
    "suit-response": [
      { title: "Show a new major", prompt: "Partner opens 1♦. With responding strength and a four-card major, which call looks for a fit?",
        why: "Show the four-card major at the one level. This new-suit response is forcing for one round in this uncontested auction; it does not promise opening strength.", options: ["Pass", "1H", "1S", "1NT", "2D"],
        positions: [{ hand: "KS 7S 2S QH 8H 5H 3H JD 9D 4D JC 10C 2C", call: "1H", calls: partner("1D") }, { hand: "QS 8S 5S 3S KH 9H 2H JD 8D 4D 10C 7C 2C", call: "1S", calls: partner("1D") }] },
      { title: "Respond in notrump", prompt: "North opens 1♠. You have no fit and no long suit to bid at the two level. Describe your limited strength.",
        why: "1NT is a limited, non-forcing response here, not a balanced opening bid. Partner may pass; this does not promise the opening 1NT range.", options: ["Pass", "1NT", "2H", "2S", "2NT"],
        positions: [{ hand: "7S 2S KH 8H 3H QD 9D 4D 3D JC 10C 6C 2C", call: "1NT", calls: partner("1S") }, { hand: "8S 3S QH 9H 2H KD 8D 4D 3D JC 7C 5C 2C", call: "1NT", calls: partner("1S") }] },
      { title: "Too little to respond", prompt: "Partner opens 1♥. What should you do with a weak hand and no major fit?",
        why: "With fewer than six HCP and no special fit, pass. A new suit at the one level still needs responding strength.", options: ["Pass", "1S", "1NT", "2H"],
        positions: [{ hand: "JS 8S 5S 3S 9H 2H QD 8D 4D 10C 7C 5C 2C", call: "Pass", calls: partner("1H") }, { hand: "QS 8S 5S 3S 9H 2H JD 8D 4D 10C 7C 5C 2C", call: "Pass", calls: partner("1H") }] }
    ],
    "notrump-choice": [
      { title: "Four cards: look for a fit", prompt: "North opens 1NT. You have four spades and enough strength to invite game. Choose the enquiry.",
        why: "2♣ Stayman asks whether opener has a four-card major. A direct natural notrump raise would miss a possible eight-card fit.", options: ["Pass", "2C", "2D", "2H", "2S", "2NT", "3NT"],
        positions: [{ hand: "AS QS 8S 3S KH 7H 2H JD 9D 4D JC 8C 2C", call: "2C", calls: partner("1NT") }, { hand: "KS QS 8S 3S AH 7H 2H JD 9D 4D QC 8C 2C", call: "2C", calls: partner("1NT") }] },
      { title: "Five or more: show the major", prompt: "North opens 1NT. You are weak but have a long major. How can you play in that suit?",
        why: ntWhy, options: ["Pass", "2C", "2D", "2H", "2S", "2NT"],
        positions: [{ hand: weakHeart, call: american ? "2D" : "2H", calls: partner("1NT") }, { hand: weakSpade, call: american ? "2H" : "2S", calls: partner("1NT") }] },
      { title: "Neither convention is needed", prompt: "North opens 1NT. With a weak balanced hand and no four-card major, what should you call?",
        why: "Pass. You have neither major length to show nor enough strength to look for game. Do not use an artificial convention just because it is available.", options: ["Pass", "2C", "2D", "2H", "2S", "2NT"],
        positions: [{ hand: noMajor, call: "Pass", calls: partner("1NT") }, { hand: noMajorTwo, call: "Pass", calls: partner("1NT") }] },
      { title: "Invite without a major enquiry", prompt: "North opens 1NT. You have a balanced hand without a four-card major. Game is possible if partner is maximum. How do you invite?",
        why: `2NT invites game naturally with ${american ? "8-9" : "11-12"} HCP. Neither Stayman nor a long-suit response is needed.`, options: ["Pass", "2C", "2D", "2H", "2NT", "3NT"],
        positions: [{ hand: american ? "AS 8S 3S QH 7H 2H KD 9D 4D 10C 8C 6C 2C" : "AS 8S 3S QH 7H 2H KD 9D 4D QC 8C 6C 2C", call: "2NT", calls: partner("1NT") },
          { hand: american ? "KS 8S 2S QH 6H 3H JD 9D 5D QC 8C 4C 2C" : "AS 9S 3S KH 7H 2H QD 8D 4D KC 10C 6C 2C", call: "2NT", calls: partner("1NT") }] },
      { title: "Bid game directly", prompt: "North opens 1NT. You have enough points for game and no four-card major. Choose the target.",
        why: `3NT is the natural game bid here. With ${american ? "10+" : "13+"} HCP opposite the opening range, there is enough combined strength to aim for nine tricks. No major enquiry is needed.`, options: ["Pass", "2C", "2D", "2H", "2NT", "3NT"],
        positions: [{ hand: american ? "KS 9S 4S AH 8H 2H QD 7D 3D JC 9C 5C 2C" : "AS 8S 3S QH 7H 2H KD 9D 4D AC 8C 6C 2C", call: "3NT", calls: partner("1NT") },
          { hand: american ? "AS 9S 3S KH 7H 2H QD 8D 4D KC 10C 6C 2C" : "AS QS 3S KH 8H 2H QD JD 4D QC 9C 6C 2C", call: "3NT", calls: partner("1NT") }] }
    ],
    competitive: [
      { title: "Make a natural overcall", prompt: "East opens 1♦. You have a strong five-card major. Which call introduces your own suit?",
        why: "A one-level overcall in the long major introduces a real suit with useful strength. It is not an opening bid or a double.", options: ["Pass", "Double", "1H", "1S", "1NT"],
        positions: [{ hand: "QS 8S 3S AH QH JH 7H 2H KD 9D 4D JC 2C", call: "1H", calls: opponent("1D") }, { hand: "AS QS JS 7S 2S KH 8H 3H QD 9D 4D JC 2C", call: "1S", calls: opponent("1D") }] },
      { title: "Ask partner to choose", prompt: "East opens 1♦. You have opening strength, a singleton diamond and support for all three other suits. What call fits?",
        why: "Double for takeout: short diamonds, at least three cards in the other suits, and opening strength. At this level it asks partner to bid, rather than simply increasing penalties.", options: ["Pass", "Double", "1H", "1S", "1NT"],
        positions: [{ hand: "AS QS 8S 3S KH 7H 5H 2H 4D KC JC 8C 2C", call: "Double", calls: opponent("1D") }, { hand: "KS JS 8S 3S AH QH 5H 2H 4D AC JC 8C 2C", call: "Double", calls: opponent("1D") }] },
      { title: "Answer a takeout double", prompt: "West opened 1♦, North doubled, and East passed. You are weak. Which unbid suit should you show?",
        why: "Partner's takeout double asks for a suit. Choose your longest unbid suit at the lowest available level in these weak hands; passing would leave the opponents in a doubled contract.", options: ["Pass", "1H", "1S", "1NT", "2C"],
        positions: [{ hand: "JS 8S 3S QH 9H 7H 5H 2H 8D 4D 10C 6C 2C", call: "1H", calls: double }, { hand: "QS 9S 7S 5S 2S JH 8H 3H 8D 4D 10C 6C 2C", call: "1S", calls: double }] },
      { title: "Stay out of the auction", prompt: "East opens 1♦. You have neither the strength nor the shape for an overcall or takeout double.",
        why: "Pass. A double is not a way to show a weak hand, and a natural overcall needs a genuine suit and useful strength.", options: ["Pass", "Double", "1H", "1S", "1NT"],
        positions: [{ hand: noMajor, call: "Pass", calls: opponent("1D") }, { hand: noMajorTwo, call: "Pass", calls: opponent("1D") }] }
    ]
  };
  return biddingLesson(topic, system, advancedBiddingPrinciples(system)[topic], examples[topic]);
}
