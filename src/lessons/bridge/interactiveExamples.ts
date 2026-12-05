import { standardDeck } from "../../domain/deck";
import { legalCards } from "../../domain/trickTakingRules";
import type { TableCard } from "../../domain/types";
import type { DrillStep } from "../drillDecision";
import { withTrickOutcomeSummary } from "../trickOutcomeSummary";

const deck = standardDeck();
const card = (id: string) => deck.find(item => item.id === id)!;
const seats = ["Left", "Tutor", "Right"] as const;

function entryExample(unblock: boolean): DrillStep {
  const hand = ["KS", "2S", "4D"].map(card);
  const table: TableCard[] = ["5S", "AS", "3S"]
    .map((id, index) => ({ seat: seats[index], card: card(id) }));
  const step: DrillStep = {
    scenarioId: unblock ? "bridge-example-unblock" : "bridge-example-entry",
    contract: "Bridge", title: "Declarer play", teaching: { stage: "worked" },
    handLabel: "South declarer: choose a card",
    referenceHand: { label: "North dummy (all remaining cards)", cards: (unblock ? ["QS", "4S"] : ["4S", "AD"]).map(card) },
    trick: { title: unblock ? "Leave dummy on lead" : "Keep a winner in South", trickNumber: 11,
      hand, legalCardIds: legalCards(hand, "S").map(item => item.id),
      beforeResult: unblock
        ? "3NT: six tricks won, three left. All other spades are gone; 4♦ is a loser. Keep dummy on lead so you can reach both its remaining spades."
        : "3NT again: six tricks won, three left. Q♠ is still out. Dummy now has 4♠ and A♦. Keep a way to win the next spade and return to dummy.",
      afterResult: "", emptyExplanation: "", tableBeforeChoice: table, tableAfterChoice: [], pendingBySeat: { You: "Your turn" },
      playedExplanations: {
        KS: unblock ? "North's ace wins. You have cleared your king: follow 2♠ to Q♠, then discard 4♦ on dummy's last winning spade."
          : "North's ace wins, but you have spent your king. A defender's Q♠ can now beat dummy's 4♠. Keep the king to secure the next trick.",
        "2S": unblock ? "North's ace wins, but your king must win the next spade. You will be stranded in South with a losing diamond. Unblock the king now."
          : "North's ace wins. Lead 4♠ to your king, then return 4♦ to dummy's ace. That gives you all three tricks.",
        "4D": "Spades were led. You must follow spades from South's hand."
      }, cardOutcomes: { KS: unblock ? "good" : "risky", "2S": unblock ? "risky" : "good" },
      cardReasons: { KS: "followed_suit", "2S": "followed_suit", "4D": "off_suit" }
    }
  };
  return withTrickOutcomeSummary(step);
}

export function bridgeDeclarerExamples(): DrillStep[] {
  return [entryExample(true), entryExample(false)];
}
