import { standardDeck } from "../../domain/deck";
import type { SpadesBidState } from "../../domain/spadesBidding";
import { spadesOpponentSideSeats, spadesPlayerSideSeats, spadesScoreForSide, spadesSideBid } from "../../domain/spadesScoring";
import type { Seat } from "../../domain/types";
import { formatSignedScore } from "../../presentation/scorePresentation";
import type { SpadesChoiceStep } from "./choices";

export type SpadesStrategyChoiceTopic = "bid-risk" | "bid-pressure" | "match-plan";

function risk(id: string, handIds: string, prompt: string, labels: string[], explanation: string): SpadesChoiceStep {
  const hand = handIds.split(" ").map(id => standardDeck().find(card => card.id === id)!);
  return { id: `spades-risk-${id}`, title: "Judge bidding risk", hand, table: [], prompt,
    options: labels.map(label => ({ id: label, label })), correct: labels[0], explanation,
    breakdown: { label: "Bidding risk", rows: [{ label: "Key feature", value: labels[0] }, { label: "Why it matters", value: explanation }] } };
}

function pressure(id: string, bids: SpadesBidState): SpadesChoiceStep {
  const us = spadesSideBid(bids, spadesPlayerSideSeats), them = spadesSideBid(bids, spadesOpponentSideSeats);
  const total = us + them;
  const options = ["At least one set", "Both can make exactly", "Extra books if both make"];
  const correct = options[total > 13 ? 0 : total === 13 ? 1 : 2];
  const explanation = total > 13 ? `The bids total ${total}, but only 13 books exist. At least one side must fall short; this does not tell you which one.`
    : total === 13 ? "Both sides can meet their bids exactly. If either wins an extra book, the other is set. Neither outcome is guaranteed."
    : `If both sides make their bids, ${13 - total} books remain above their combined targets. Those are bags. A side could still be set.`;
  return { id: `spades-pressure-${id}`, title: "Read the total bids", hand: [], table: [],
    tableBids: bids, prompt: "Nobody bid nil. What is true of these promises?",
    options: options.map(label => ({ id: label, label })), correct, explanation, reason: "contract_target",
    breakdown: { label: "Table bid totals", rows: [{ label: "Your target", value: String(us) }, { label: "Their target", value: String(them) },
      { label: "Total promised / available", value: `${total} / 13` }, { label: "Implication", value: correct }] } };
}

export function spadesLastBookComparison(bids: SpadesBidState, prior: Record<Seat, number>, bags: number, theirBags: number) {
  const outcome = (winner: "You" | "Right") => {
    const tricks = { ...prior, [winner]: prior[winner] + 1 };
    const us = spadesScoreForSide(tricks, bids, spadesPlayerSideSeats, bags);
    const them = spadesScoreForSide(tricks, bids, spadesOpponentSideSeats, theirBags);
    return { us, them, margin: us.score - them.score };
  };
  return { win: outcome("You"), lose: outcome("Right") };
}

function lastBook(id: string, bids: [number, number], won: [number, number], bags: number, theirBags = 0): SpadesChoiceStep {
  const fullBids = { You: 1, Tutor: bids[0] - 1, Left: 1, Right: bids[1] - 1 };
  const prior = { You: 0, Tutor: won[0], Left: won[1], Right: 0 };
  const { win, lose } = spadesLastBookComparison(fullBids, prior, bags, theirBags);
  const correct = win.margin > lose.margin ? "win" : win.margin < lose.margin ? "lose" : "equal";
  const scores = (result: typeof win) => `Us ${formatSignedScore(result.us.score)}, them ${formatSignedScore(result.them.score)}`;
  return { id: `spades-last-book-${id}`, title: "Set or avoid bags", hand: [], table: [], reason: "contract_target",
    comparison: { player: { bid: bids[0], won: won[0], bags }, opponents: { bid: bids[1], won: won[1], bags: theirBags } },
    prompt: "One book remains. No nils. Which choice gives the best score difference this hand?",
    options: [{ id: "win", label: "Win it" }, { id: "lose", label: "Let it go" }, { id: "equal", label: "Same margin" }], correct,
    explanation: `Win: ${scores(win)}. Lose: ${scores(lose)}. ${correct === "win" ? "Winning" : correct === "lose" ? "Letting it go" : "Either"} gives the best difference between the sides' scores.`,
    breakdown: { label: "Compare the last book", rows: [
      { label: "Win it", value: scores(win) }, { label: "Let it go", value: scores(lose) },
      { label: "Hand score difference if won", value: formatSignedScore(win.margin) },
      { label: "Hand score difference if lost", value: formatSignedScore(lose.margin) }
    ] } };
}

export function spadesStrategyChoicePairs(topic: SpadesStrategyChoiceTopic): [SpadesChoiceStep[], SpadesChoiceStep[]] {
  if (topic === "bid-risk") return [[
    risk("ace", "AS 3S 7S 2H 6H 9H JH 3D 5D 8D 2C 4C 10C", "Which card makes nil impossible if you play legally?", ["A♠", "J♥", "10♣"], "A♠ cannot be beaten. It must eventually be played and win, so nil cannot succeed."),
    risk("length", "2S 3S 5S 7S 9S 2H 5H 8H 4D 7D 2C 6C 9C", "There are no high cards. Which feature still makes nil risky?", ["Five spades", "Three clubs", "Low hearts"], "Long trump holdings can leave you forced to win a late trick even with low spades. The starter estimate counts extra trump length rather than recommending nil."),
    risk("king", "KS 3S 7S KD KH 4H 8H JH AC 2C 5C 7C 9C", "Which side-suit king has no lower card of its suit to play under an ace?", ["K♦", "K♥", "Neither"], "K♦ is a singleton. If the ace is led, you must play the king. K♥ has smaller hearts you can play first, though it is still not a guaranteed winner."),
    risk("void", "2S 4S 8S AH 3H 6H 9H JH 2C 5C 8C 10C QC", "Which feature might let your low spades win a book without drawing trump first?", ["No diamonds", "A♥", "Q♣"], "You have a diamond void. If diamonds are led, a low spade can win unless another player trumps higher. Treat this as an opportunity, not a guaranteed extra book.")
  ], [
    risk("ace-again", "AS 2S 5S 3H 7H 10H 2D 6D 9D JD 3C 8C QC", "Which card alone rules out a successful nil?", ["A♠", "Q♣", "J♦"], "Only the ace of trump is an unbeatable card regardless of the led suit. It cannot be discarded safely."),
    risk("length-again", "2S 4S 6S 8S 10S 3H 6H 9H 2D 7D 3C 7C 10C", "Which part of this otherwise low hand could force a late winner?", ["Five spades", "Two diamonds", "Low clubs"], "Five spades are a risk for nil because other players may run out of trump before you. Extra length is a possible source of bid books."),
    risk("king-again", "QS 4S 8S KH KD 3D 7D 9D AC 3C 5C 8C 10C", "Which side-suit king is most exposed to the ace on the first lead of its suit?", ["K♥", "K♦", "Neither"], "K♥ has no lower heart alongside it. K♦ is protected by smaller diamonds, but can still lose to a trump or the ace later."),
    risk("void-again", "3S 5S 9S AH 4H 8H QH 2D 4D 7D 9D JD KD", "Which feature creates a chance for a small spade to win a plain-suit trick?", ["No clubs", "A♥", "K♦"], "You have no clubs, so you can trump a club lead if you still hold a spade. A later player might overtrump; a void does not guarantee another book.")
  ]];
  if (topic === "bid-pressure") return [[
    pressure("over", { You: 4, Tutor: 3, Left: 4, Right: 3 }),
    pressure("under", { You: 2, Tutor: 3, Left: 3, Right: 2 }),
    pressure("exact", { You: 3, Tutor: 4, Left: 2, Right: 4 })
  ], [
    pressure("over-again", { You: 3, Tutor: 5, Left: 2, Right: 5 }),
    pressure("under-again", { You: 2, Tutor: 2, Left: 4, Right: 3 }),
    pressure("exact-again", { You: 4, Tutor: 2, Left: 4, Right: 3 })
  ]];
  return [[
    lastBook("set", [5, 8], [5, 7], 0),
    lastBook("bag", [5, 7], [5, 7], 9),
    lastBook("make", [6, 6], [5, 7], 2),
    lastBook("set-despite-bag", [5, 8], [5, 7], 9)
  ], [
    lastBook("set-again", [6, 7], [6, 6], 1),
    lastBook("bag-again", [6, 5], [6, 6], 9),
    lastBook("make-again", [7, 5], [6, 6], 0),
    lastBook("set-despite-bag-again", [6, 7], [6, 6], 9)
  ]];
}

export const spadesStrategyChoicePrinciples = {
  "bid-risk": "Look for unbeatable trump, dangerous trump length and unprotected high cards. The starter estimate is not a guarantee.",
  "bid-pressure": "Add both partnership bids and compare with the thirteen available books. A sum above thirteen guarantees at least one set.",
  "match-plan": "Compare both sides' score changes. Making your bid or setting opponents can be more valuable than avoiding a bag, but the ten-bag penalty can reverse the choice."
} as const;
