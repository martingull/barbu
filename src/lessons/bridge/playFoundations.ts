import { bridgeFinalizeContract, bridgeCallLabel, type BridgeCallOption } from "../../domain/bridgeAuction";
import { startBrowserBridgeHand } from "../../domain/trickTakingHand";
import { trickTakingSeats } from "../../domain/trickTakingScore";
import { standardDeck } from "../../domain/deck";
import { compassSeatLabels, formatCardList } from "../../presentation/cardDisplay";
import { teachingStages } from "../learningPresentation";
import type { BridgeChoiceStep } from "./learning";

export const bridgeRolePrinciple = "The first player on the declaring side to bid the final suit or no trump becomes declarer. Their partner is dummy. The defender on declarer's left leads; only then does dummy reveal their hand. Declarer directs both hands.";
export const bridgeWinnerPrinciple = "In no trump, count sure winners by suit before playing. An ace and consecutive top ranks can win tricks, but both hands must follow suit together. Two honors played to the same trick count as one winner, not two.";

export function bridgeRoleSteps(): BridgeChoiceStep[] {
  const examples = [
    ["Who declares?", "declarer", ["1H", "Pass", "4H", "Pass", "Pass", "Pass"], ["Pass", "Pass", "1S", "Pass", "4S", "Pass", "Pass", "Pass"]],
    ["Who leads first?", "openingLeader", ["Pass", "Pass", "1NT", "Pass", "3NT", "Pass", "Pass", "Pass"], ["1D", "Pass", "3D", "Pass", "Pass", "Pass"]],
    ["Whose cards are exposed?", "dummy", ["Pass", "1S", "Pass", "4S", "Pass", "Pass", "Pass"], ["1C", "Pass", "1H", "Pass", "4H", "Pass", "Pass", "Pass"]]
  ] as const;
  return examples.map(([title, role, first, second], index) => {
    const make = (bids: readonly string[], followUp: boolean): BridgeChoiceStep => {
      const auction = bids.map((call, i) => ({ seat: trickTakingSeats[i % 4], call }));
      const contract = bridgeFinalizeContract(auction, startBrowserBridgeHand(0, 1))!;
      const correct = contract[role]!;
      const why = `${compassSeatLabels[contract.declarer]} first named the final strain for the winning side. ${compassSeatLabels[contract.openingLeader!]} leads; ${compassSeatLabels[contract.dummy]} then exposes their cards. ${compassSeatLabels[contract.declarer]} directs both hands.`;
      const options = trickTakingSeats.map(id => ({ id, label: compassSeatLabels[id] }));
      return { id: `bridge-roles-${index}${followUp ? "-follow-up" : ""}`, title,
        prompt: role === "declarer" ? "Who will direct both declaring hands?" : role === "openingLeader" ? "Which defender plays the opening lead?" : "Whose hand becomes visible to everyone after the opening lead?",
        context: auction.map(item => `${compassSeatLabels[item.seat]}: ${bridgeCallLabel(item.call as BridgeCallOption)}`).join(" · "),
        contextDetail: `Final contract: ${contract.label}`, hand: [], auction, options, correct,
        explanations: Object.fromEntries(options.map(option => [option.id, why])),
        teaching: { stage: followUp ? "reinforcement" : teachingStages[index], guidance: followUp ? bridgeRolePrinciple : index === 0 ? why : index === 1 ? "Find declarer first, then the player clockwise to their left." : undefined } };
    };
    return { ...make(first, false), followUp: make(second, true) };
  });
}

export function bridgeWinnerSteps(): BridgeChoiceStep[] {
  const examples = [
    ["Count top cards", ["AH KH 4H", "QH 7H 2H", 3, "A, K and Q are the top three ranks with three cards in each hand."], ["AS QS 4S", "KS 7S 2S", 3, "The partnership has A, K and Q in different hands; three tricks are available."]],
    ["Do not count missing honors", ["AC QC 4C", "JC 7C 2C", 1, "Only the ace is certain before the king is removed. The queen and jack may become winners later."], ["KD QD 4D", "JD 7D 2D", 0, "The ace is missing. None of these cards is an immediate sure winner."]],
    ["One trick, two honors", ["AS KS", "QS JS", 2, "Both hands have only two cards in this suit. Both must contribute to each trick, so four honors yield two tricks."], ["AH", "KH", 1, "Both singleton honors must be played to the same trick. They win one trick together."]]
  ] as const;
  return examples.map(([title, first, second], index) => {
    const make = ([north, south, answer, why]: readonly [string, string, number, string], followUp: boolean): BridgeChoiceStep => {
      const options = [0, 1, 2, 3, 4].map(n => ({ id: String(n), label: String(n) }));
      const visibleHands = [["North dummy", north], ["South declarer", south]].map(([label, ids]) => ({ label, cards: ids.split(" ").map(id => standardDeck().find(card => card.id === id)!) }));
      return { id: `bridge-winners-${index}${followUp ? "-follow-up" : ""}`, title,
        context: "No trump. These are the cards in one suit; none of that suit has been played.", contextDetail: visibleHands.map(group => `${group.label}: ${formatCardList(group.cards)}`).join("; "), visibleHands,
        prompt: "Assuming you can reach either hand, how many immediate sure tricks can this suit provide?", hand: [], options, correct: String(answer),
        explanations: Object.fromEntries(options.map(option => [option.id, why])),
        teaching: { stage: followUp ? "reinforcement" : teachingStages[index], guidance: followUp ? bridgeWinnerPrinciple : index === 0 ? why : index === 1 ? "Start with the ace. Stop counting consecutive top cards at the first missing rank." : undefined } };
    };
    return { ...make(first, false), followUp: make(second, true) };
  });
}
