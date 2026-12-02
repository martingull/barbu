import { bridgeBidById } from "../../domain/bridgeAuction";
import { teachingStages } from "../learningPresentation";
import type { BridgeChoiceStep } from "./learning";

export const bridgeLoserPrinciple = "Count losers from the hand with more trumps, using dummy's winners to cover its losing cards. The maximum you can afford is 13 minus the contract's target. If you estimate too many losers, find a way to remove one by ruffing, discarding on an extra winner, or establishing a new winner. A potential loser is not yet a lost trick.";

type Position = { bid: string; detail: string; prompt: string; correct: number; why: string };
const examples: [string, Position, Position][] = [
  ["How many tricks can you lose?",
    { bid: "4S", detail: "All thirteen tricks remain.", prompt: "How many tricks may the defenders win without defeating your contract?", correct: 3, why: "4♠ needs ten tricks. 13 - 10 = 3 allowed losers." },
    { bid: "3H", detail: "All thirteen tricks remain.", prompt: "How many tricks may the defenders win without defeating your contract?", correct: 4, why: "3♥ needs nine tricks. 13 - 9 = 4 allowed losers." }],
  ["Count the likely losers",
    { bid: "4S", detail: "South has A♥ 7♥ 3♥. North has K♥ 8♥ 2♥. Neither hand is void; assume no ruff, discard or extra heart winner.", prompt: "How many heart losers should South count in this simple plan?", correct: 1, why: "The partnership can cover two of South's three hearts with A♥ and K♥. Count one likely loser." },
    { bid: "4H", detail: "South has A♦ 8♦ 5♦ 2♦. North has K♦ 7♦ 3♦. Assume no ruff, discard or extra diamond winner.", prompt: "How many diamond losers should South count?", correct: 2, why: "Two top diamonds cover two of South's four diamonds. Count two likely losers." }],
  ["Find the missing trick",
    { bid: "4H", detail: "Your initial plan counts two spade losers and two diamond losers, with no other losers.", prompt: "At least how many of these losers must you remove to make the contract?", correct: 1, why: "Four potential losers exceed the allowed three by one. Look for a ruff or discard to remove one." },
    { bid: "5D", detail: "Your initial plan counts one spade loser and three club losers, with no other losers.", prompt: "At least how many of these losers must you remove?", correct: 2, why: "5♦ needs eleven tricks, so only two losers are allowed. Remove at least two of the four potential losers." }]
];

export function bridgeLoserSteps(): BridgeChoiceStep[] {
  return examples.map(([title, first, second], index) => {
    const make = (position: Position, followUp: boolean): BridgeChoiceStep => {
      const bid = bridgeBidById(position.bid);
      const options = [0, 1, 2, 3, 4].map(value => ({ id: String(value), label: String(value) }));
      return { id: `bridge-loser-plan-${index}${followUp ? "-follow-up" : ""}`, title,
        context: `You declare ${bid.label}. ${position.detail}`, prompt: position.prompt, hand: [], options,
        correct: String(position.correct), explanations: Object.fromEntries(options.map(option => [option.id, position.why])),
        teaching: { stage: followUp ? "reinforcement" : teachingStages[index], guidance: !followUp && index === 0 ? position.why : !followUp && index === 1 ? "Subtract the sure winners from the number of cards in the suit in your long-trump hand." : undefined } };
    };
    return { ...make(first, false), followUp: make(second, true) };
  });
}
