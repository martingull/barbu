import { bridgeBidById } from "../../domain/bridgeAuction";
import { bridgeDuplicateScore } from "../../domain/bridgeScoring";
import type { BridgeContractState, BridgeVulnerability } from "../../domain/types";
import { teachingStages } from "../learningPresentation";
import type { BridgeChoiceStep } from "./learning";

export const bridgeScoringPrinciple = "Duplicate scores come from the contract, tricks won and declarer's vulnerability. Bid tricks above six count 20 in minors, 30 in majors, and 40 for the first notrump trick plus 30 thereafter. A made contract worth at least 100 contract points earns a game bonus (300 non-vulnerable or 500 vulnerable); other made contracts earn 50. Overtricks do not turn a partscore into game. Failed contracts score penalties; doubling increases rewards and penalties.";

type Position = { bid: string; tricks: number; vulnerable?: boolean; doubled?: boolean; why: string; alternatives: number[] };
const examples: [string, Position, Position][] = [
  ["Partscore and overtricks",
    { bid: "2S", tricks: 10, why: "60 contract points + 60 for two extra tricks + 50 partscore bonus = 170. Overtricks cannot earn the game bonus.", alternatives: [120, 140, 420] },
    { bid: "2D", tricks: 9, why: "40 contract points + 20 for the extra trick + 50 partscore bonus = 110.", alternatives: [60, 90, 400] }],
  ["Make a game contract",
    { bid: "3NT", tricks: 9, why: "40 + 30 + 30 = 100 contract points. Add the non-vulnerable game bonus of 300.", alternatives: [100, 150, 600] },
    { bid: "4H", tricks: 10, why: "4 × 30 = 120 contract points. Add 300 for game.", alternatives: [120, 170, 620] }],
  ["Vulnerability changes the bonus",
    { bid: "4H", tricks: 10, vulnerable: true, why: "120 contract points + 500 vulnerable game bonus = 620.", alternatives: [420, 500, 120] },
    { bid: "3NT", tricks: 10, vulnerable: true, why: "100 contract points + 500 game bonus + 30 for the extra trick = 630.", alternatives: [430, 600, 130] }],
  ["When the contract fails",
    { bid: "4S", tricks: 9, why: "Ten tricks were promised; nine won means down one. Undoubled and non-vulnerable, that costs 50.", alternatives: [-100, 50, 90] },
    { bid: "4S", tricks: 8, vulnerable: true, why: "Down two, vulnerable and undoubled: 100 per missing trick, or -200.", alternatives: [-100, -50, 200] }],
  ["Doubled undertricks",
    { bid: "3NT", tricks: 7, doubled: true, why: "Down two, doubled and non-vulnerable: 100 for the first undertrick and 200 for the second, for -300.", alternatives: [-100, -200, -500] },
    { bid: "4H", tricks: 8, doubled: true, vulnerable: true, why: "Down two, doubled and vulnerable: 200 for the first undertrick and 300 for the second, for -500.", alternatives: [-200, -300, -600] }],
  ["Make a doubled contract",
    { bid: "2H", tricks: 8, doubled: true, why: "60 doubled becomes 120 contract points, enough for game. Add 300 for game and 50 for making a doubled contract.", alternatives: [170, 220, 420] },
    { bid: "2S", tricks: 9, doubled: true, vulnerable: true, why: "120 doubled contract points + 500 game bonus + 50 doubled-contract bonus + 200 vulnerable doubled overtrick = 870.", alternatives: [670, 570, 470] }]
];

export function bridgeScoringSteps(): BridgeChoiceStep[] {
  return examples.map(([title, first, second], index) => {
    function make(position: Position, followUp: boolean): BridgeChoiceStep {
      const bid = bridgeBidById(position.bid);
      const contract: BridgeContractState = { ...bid, declarer: "You", dummy: "Tutor", declarerSide: "NS",
        vulnerability: (position.vulnerable ? "NS" : "None") as BridgeVulnerability, doubled: position.doubled };
      const score = bridgeDuplicateScore(contract, position.tricks);
      const label = (value: number) => value > 0 ? `+${value}` : String(value);
      const correct = label(score);
      const options = [score, ...position.alternatives].sort((a, b) => a - b).map(value => ({ id: label(value), label: label(value) }));
      return {
        id: `bridge-score-${index}${followUp ? "-follow-up" : ""}`, title, hand: [], correct, options,
        prompt: "What is the score from declarer's side? Defenders receive the opposite score.",
        context: `${bid.label}${position.doubled ? " doubled" : ""}. Declarer ${position.vulnerable ? "vulnerable" : "non-vulnerable"}.`,
        contextDetail: `Target: ${bid.target} tricks. Won: ${position.tricks}.`,
        explanations: Object.fromEntries(options.map(option => [option.id, position.why])),
        teaching: { stage: followUp ? "reinforcement" : teachingStages[Math.min(index, 2)],
          guidance: followUp ? undefined : index === 0 ? position.why : index === 1 ? "First count contract points, then add the game bonus." : undefined }
      };
    }
    return { ...make(first, false), followUp: make(second, true) };
  });
}
