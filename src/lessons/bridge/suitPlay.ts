import { standardDeck } from "../../domain/deck";
import { legalCards, trickWinner } from "../../domain/trickTakingRules";
import type { Seat, Suit } from "../../domain/types";
import { compassSeatLabels, formatCardLabel, suitSymbol } from "../../presentation/cardDisplay";
import { drillTableCards, type DrillStep } from "../drillDecision";
import { teachingStages } from "../learningPresentation";

export type SuitPlayTopic = "suit-declarer" | "suit-defense";
export const suitPlayPrinciples = {
  "suit-declarer": "In a trump contract, count how many tricks you can afford to lose (13 minus the target), then count likely losers in the long-trump hand. Remove enemy trumps when they threaten your winners, but first arrange any needed ruffs in the short-trump hand. Ruffing means playing a trump when you cannot follow suit. It is optional, not compulsory.",
  "suit-defense": "Against a suit contract, plan to defeat the target together. A touching honor sequence offers a safe lead; a singleton may create a ruff when partner can return the suit. Return partner's suit when it develops a winner or ruff. If void, trump to win a useful trick, but don't spend a trump over partner's secure winner."
};
type Position = { hand: string; reference?: string; table?: string; good: string; trump: Suit; seat?: Seat; prompt: string; why: string };
type Example = [title: string, first: Position, followUp: Position];
const examples: Record<SuitPlayTopic, Example[]> = {
  "suit-declarer": [
    ["Count your losers and draw trumps",
      { trump: "S", hand: "AS KS 4D 2C", reference: "QS 5S AC 3D", good: "AS KS",
        prompt: "In 4♠, two enemy trumps remain. Your side suits are established and no loser needs a ruff. What should South lead?",
        why: "Lead a high spade to remove enemy trumps. Otherwise an opponent might ruff a side-suit winner. Ten required tricks leave room for three losers." },
      { trump: "H", hand: "AH KH 5C 2D", reference: "QH 4H AD 3C", good: "AH KH",
        prompt: "In 4♥, you have enough side-suit winners and two enemy trumps remain. You can afford three losers. Start removing the enemy trumps.",
        why: "A high heart draws trumps before cashing side winners. There is no need to save dummy's trumps for ruffs here." }],
    ["Ruff in the short-trump hand",
      { trump: "S", seat: "Tutor", hand: "3S 5C 6D", table: "QH 2H 8H", good: "3S",
        reference: "KS 8S", prompt: "In 4♠, East led Q♥, South and West followed low. North dummy is void in hearts. Win this otherwise lost trick.",
        why: "3♠ ruffs the heart and wins. The short-trump hand gains an extra trick, leaving South's longer trumps intact." },
      { trump: "H", seat: "Tutor", hand: "3H 5C 6D", table: "QS 2S 8S", good: "3H",
        reference: "KH 8H", prompt: "In 4♥, East leads Q♠, South and West follow low. North dummy has no spades. Win this otherwise lost trick.",
        why: "3♥ ruffs the spade and wins; dummy's short trump hand gains an extra trick. Discarding lets East win." }],
    ["Keep a trump in dummy",
      { trump: "S", hand: "AS KS 2H AD", reference: "3S AC 4D 2D", good: "2H",
        prompt: "In 4♠ you need one more trick than your top cards provide. North has no hearts and only one trump. Which lead uses that trump before drawing the rest?",
        why: "Lead the losing heart while dummy still has a trump. Drawing trumps first removes the card that could ruff the loser. The exact result depends on the defenders' cards." },
      { trump: "H", hand: "AH KH 2D AC", reference: "3H AS 4C 2C", good: "2D",
        prompt: "In 4♥, dummy is void in diamonds and has just one trump. You need a ruff to reach ten tricks. Which lead starts that plan?",
        why: "Lead the losing diamond before drawing hearts. Save dummy's short trump for the ruff." }],
    ["Discard a loser on a winner",
      { trump: "S", hand: "4S 2H 6D", table: "QC AC 5C", good: "2H", reference: "7S 2D",
        prompt: "In 4♠, West led a club, North's A♣ is winning and East followed suit. South has no clubs. Your diamond is established; 2♥ is a loser. What should South discard?",
        why: "Throw the losing heart on partner's ace. A trump would waste two partnership winners together; the established diamond is useful later." },
      { trump: "H", hand: "4H 2S 6C", table: "QD AD 5D", good: "2S", reference: "7H 2C",
        prompt: "In 4♥, partner's diamond ace is winning and South is void. Your club is established and 2♠ is a loser. Choose a discard.",
        why: "Discard the losing spade, preserve your trump and keep the established club." }]
  ],
  "suit-defense": [
    ["Lead a touching sequence",
      { trump: "S", hand: "KH QH JH 4H 8D 5D 2D AC 7C 3C 9S 6S 2S", good: "KH",
        prompt: "East declares 4♠. South leads. Under a top-of-touching-sequence agreement, which heart should you lead?",
        why: "K♥ from K-Q-J shows touching honors. A sequence lead may establish defensive tricks and tells partner more than an unrelated low card." },
      { trump: "H", hand: "KD QD JD 4D 8S 5S 2S AC 7C 3C 9H 6H 2H", good: "KD",
        prompt: "East declares 4♥. Choose the top-of-sequence opening lead from South's hand.",
        why: "K♦ is the top of K-Q-J. This is a partnership lead agreement, not a compulsory rule." }],
    ["Lead a singleton for a ruff",
      { trump: "S", hand: "2H 8S 5S 3S KD 9D 6D 3D JC 10C 8C 6C 2C", good: "2H",
        prompt: "East declares 4♠. North bid hearts in the auction. You have a singleton heart and three trumps. Which opening lead could let partner give you a ruff?",
        why: "Lead the singleton heart. If North wins and returns hearts, you can ruff. This plan depends on partner gaining the lead; it is not a guaranteed trick." },
      { trump: "H", hand: "2D 8H 5H 3H KS 9S 6S 3S JC 10C 8C 6C 2C", good: "2D",
        prompt: "East declares 4♥; partner bid diamonds. Lead to prepare a possible ruff.",
        why: "A singleton diamond creates a void. If partner can win and return diamonds before trumps are drawn, you can ruff." }],
    ["Return partner's suit",
      { trump: "S", hand: "3H 4S 7D", reference: "8H 6C 5D", good: "3H",
        prompt: "West declares 4♠. North led hearts earlier and you won with A♥. From the cards played, you know North holds the remaining Q♥ and dummy has a low heart. Which return gives partner the lead?",
        why: "Return the heart. Partner can take Q♥ and choose the next lead. Switching to diamonds or trump abandons the known partnership winner." },
      { trump: "H", hand: "3D 4H 7S", reference: "8D 6C 5S", good: "3D",
        prompt: "West declares 4♥. North led diamonds and you won with A♦. From earlier play you know partner's Q♦ is established. Dummy has a low diamond. Return partner's suit.",
        why: "Return the low diamond to partner's established queen rather than switch suits." }],
    ["Ruff to defeat the contract",
      { trump: "S", hand: "3S 5C 6D", table: "AH 2H KH", good: "3S",
        prompt: "West declares 4♠. West led A♥, North and East followed hearts. South is void. Your side already has three tricks; win the fourth.",
        why: "Ruff with 3♠. A trump beats the led suit when you are void. Four defensive tricks defeat a ten-trick contract." },
      { trump: "H", hand: "3H 5C 6D", table: "AS 2S KS", good: "3H",
        prompt: "West declares 4♥. West's ace of spades is winning; South is void. Take the setting trick.",
        why: "3♥ wins the trick as trump. Discarding instead leaves declarer ahead." }],
    ["Do not trump partner's winner",
      { trump: "S", hand: "3S 5C 6D", table: "KH AH 8H", good: "5C 6D",
        prompt: "West declares 4♠. West led K♥, North's ace is winning, and East followed. South is void. Save your trump.",
        why: "Discard either side card. Partner's ace already wins, so ruffing wastes a potential defensive trick." },
      { trump: "H", hand: "3H 5C 6D", table: "KS AS 8S", good: "5C 6D",
        prompt: "West declares 4♥. North's ace of spades is winning. You have no spades and play last. Preserve partnership winners.",
        why: "Discard instead of trumping partner's ace. You may use that trump to win a different trick later." }]
  ]
};

// Leads describe a plan without inventing hidden responses. Last-seat choices resolve the actual trick.
function build(topic: SuitPlayTopic, title: string, position: Position, index: number, followUp: boolean): DrillStep {
  const cards = (ids: string) => ids.split(" ").filter(Boolean).map(id => {
    const card = standardDeck().find(card => card.id === id);
    if (!card) throw Error(`Unknown Bridge teaching card ${id}`);
    return card;
  });
  const hand = cards(position.hand), before = cards(position.table ?? ""), seat = position.seat ?? "You";
  const seats: Seat[] = ["Tutor", "Right", "You", "Left"];
  const acting = seats.indexOf(seat);
  const legal = legalCards(hand, before[0]?.suit).map(card => card.id);
  const good = position.good.split(" ");
  const tableBeforeChoice = before.map((card, i) => ({ card, seat: seats[(acting - before.length + i + 4) % 4] }));
  const step: DrillStep = {
    scenarioId: `bridge-${topic}-${index}${followUp ? "-follow-up" : ""}`, contract: "Bridge", title,
    playingSeat: seat, handLabel: `${compassSeatLabels[seat]}: choose a card`,
    choiceMode: before.length ? undefined : "select", showTable: before.length > 0,
    referenceHand: position.reference ? { label: topic === "suit-declarer" ? seat === "Tutor" ? "South declarer (excerpt)" : "North dummy (excerpt)" : "East dummy (excerpt)", cards: cards(position.reference) } : undefined,
    teaching: { stage: followUp ? "reinforcement" : teachingStages[Math.min(index, 2)],
      guidance: followUp ? undefined : index === 0 ? `Try ${formatCardLabel(hand.find(card => good.includes(card.id))!)}. ${topic === "suit-declarer" ? "Draw enemy trumps first when you do not need a ruff." : "Lead the highest card of the sequence."}`
        : index === 1 ? topic === "suit-declarer" ? "A small trump in the short hand can win an extra trick when that hand is void." : "A singleton lead may let partner return the suit for a ruff." : undefined },
    trick: { title, hand, legalCardIds: legal, tableBeforeChoice, tableAfterChoice: [],
      pendingBySeat: { [seat]: "Your choice" }, beforeResult: position.prompt, afterResult: position.why, emptyExplanation: "Choose a card from the active hand.",
      playedExplanations: Object.fromEntries(hand.map(card => [card.id, position.why])),
      cardOutcomes: Object.fromEntries(hand.map(card => [card.id, good.includes(card.id) ? "good" : "risky"])) }
  };
  step.breakdownByCard = Object.fromEntries(hand.map(card => {
    const winner = before.length && legal.includes(card.id) ? trickWinner(drillTableCards(step, card), position.trump) : undefined;
    return [card.id, { label: "Bridge decision breakdown", rows: [
      { label: "Active hand", value: compassSeatLabels[seat] },
      { label: "Trump", value: suitSymbol(position.trump) },
      { label: "Chosen card", value: formatCardLabel(card) },
      ...(winner ? [{ label: "Trick winner", value: `${compassSeatLabels[winner.seat]}: ${formatCardLabel(winner.card)}` }]
        : [{ label: "Plan", value: legal.includes(card.id) ? "Choose a lead; hidden responses are not guaranteed." : "Follow the led suit when possible." }])
    ] }];
  }));
  return step;
}

export function bridgeSuitPlaySteps(topic: SuitPlayTopic): DrillStep[] {
  return examples[topic].map(([title, first, second], index) => ({
    ...build(topic, title, first, index, false), followUp: build(topic, title, second, index, true)
  }));
}
