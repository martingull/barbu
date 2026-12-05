import { standardDeck } from "../../domain/deck";
import { legalCards, trickWinner } from "../../domain/trickTakingRules";
import type { Seat } from "../../domain/types";
import { formatCardLabel, formatCardList, partnershipSeatLabel } from "../../presentation/cardDisplay";

import { drillTableCards, type DrillStep } from "../drillDecision";
import { teachingStages } from "../learningPresentation";
import { spadesFollowSuitDrillPool, spadesTrumpOrDiscardDrillPool, spadesAvoidBagsDrillPool } from "./exercises";
import { spadesTacticSteps, type SpadesTacticTopic } from "./tactics";
import { spadesStrategyCardPrinciples } from "./strategyPositions";
import { spadesStrategyChoicePrinciples } from "./strategyChoices";
import { spadesBagPracticePositions, withSpadesBagSummary } from "./bagSummary";

export type SpadesLearningTopic = "follow" | "trump" | "bags" | SpadesTacticTopic;
type ExistingTopic = Exclude<SpadesLearningTopic, SpadesTacticTopic>;
const pools = { follow: spadesFollowSuitDrillPool, trump: spadesTrumpOrDiscardDrillPool, bags: spadesAvoidBagsDrillPool };
const principles = {
  follow: "Follow the led suit. If partner is winning, consider saving your high card; if an opponent is winning, check whether your side needs the trick.",
  trump: "When void, any card is legal. Use the lowest winning spade for a needed trick, or save trump if partner is already winning.",
  bid: "Count likely winners, not every high card. High spades and protected kings matter; nil means taking no tricks.",
  object: "Each trick is one book for the winning partnership. The winner leads next; spades are always trump.",
  score: "Score the bid, bags and nil separately. Failed-nil tricks are bags, not books toward partner's bid. Ten accumulated bags cost 100 points.",
  settle: "Score nil separately: +100 for no tricks, even if partner is set. A missed positive bid loses ten points per bid book.",
  nil: "Avoid every trick while nil is intact. Shed dangerous winners when void. After failure, your tricks are bags; leave partner's needed books with partner.",
  lead: "Before spades break, lead another suit if you have one. After a spade is played, or when only spades remain, a spade lead is legal.",
  bags: "Once the partnership bid is covered, extra tricks become bags. Protecting partner's intact nil can be worth an extra trick.",
  ...spadesStrategyCardPrinciples,
  ...spadesStrategyChoicePrinciples
};
export const spadesTakeaway = (action: string) => principles[action as keyof typeof principles] ?? principles.follow;

type Companion = { hand: string; table: string; good: string; prompt: string; explanation: string };
const companions: Record<ExistingTopic, Companion[]> = {
  follow: [
    { hand: "2D AD 7S", table: "9D KD 5D", good: "2D", prompt: "Diamonds were led. North, your non-nil partner, is winning. Follow suit and save strength.", explanation: "2♦ follows suit and leaves North's K♦ winning. A♦ is legal but spends another winner; 7♠ cannot be played while you have diamonds." },
    { hand: "3C AC JS", table: "7C KC 4C", good: "3C", prompt: "North is winning with K♣ and did not bid nil. Follow clubs without spending another winner.", explanation: "3♣ keeps the trick with North. A♣ overtakes partner without adding a partnership trick, while J♠ is illegal." },
    { hand: "2D KD 8S", table: "8D 3D QD", good: "KD", prompt: "Your side needs a trick and neither partner bid nil. East is winning with Q♦; you must follow diamonds.", explanation: "K♦ beats East's Q♦ and wins a needed book. 2♦ lets East win; 8♠ is illegal while you have diamonds." }
  ],
  trump: [
    { hand: "3S JS 6C", table: "8D 2D KD", good: "3S", prompt: "You have no diamonds. Your side needs a book and neither partner bid nil. East is winning with K♦.", explanation: "3♠ is enough to win. J♠ spends more trump than needed; 6♣ discards without winning." },
    { hand: "4S QS 7H", table: "KC AC 3C", good: "7H", prompt: "You have no clubs. North is winning with A♣ and did not bid nil. Preserve your trump.", explanation: "7♥ leaves the book with North and keeps both spades. Trumping would take partner's book, not add another one." },
    { hand: "8S AS 4D", table: "KH 2H 6S", good: "8S", prompt: "Your side needs a book and neither partner bid nil. Hearts were led, but East trumped with 6♠. You have no hearts.", explanation: "8♠ overtrumps 6♠. A♠ wins too but spends your strongest trump; 4♦ cannot win." }
  ],
  bags: [
    { hand: "3H AH 9S", table: "8H 2H KH", good: "3H", prompt: "Your side bid five and has five books. No partner bid nil. Avoid an extra book while following hearts.", explanation: "3♥ leaves the trick with East. A♥ wins an extra bag; 9♠ is illegal because you still have hearts." },
    { hand: "5S QS 2C", table: "KD 3D AD", good: "2C", prompt: "Your side has made its bid, with no nil to protect. You have no diamonds. Avoid another bag.", explanation: "2♣ discards without winning. Either spade would trump A♦ and add a bag." },
    { hand: "QD 4D 7S", table: "3D JD 9D", good: "QD", prompt: "North's nil is still intact, but J♦ is winning. Your partnership already has its bid. Protect nil.", explanation: "Q♦ wins an extra book and adds a bag, keeping North's nil intact. 4♦ lets North win, failing nil and still adding a bag; 7♠ is illegal." }
  ]
};
const cards = (ids: string) => ids ? ids.split(" ").map(id => {
  const card = standardDeck().find(card => card.id === id);
  if (!card) throw Error(`Unknown teaching card ${id}`);
  return card;
}) : [];
function companionStep(spec: Companion, topic: ExistingTopic, index: number): DrillStep {
  const hand = cards(spec.hand);
  const table = cards(spec.table).map((card, i) => ({ card, seat: (["Left", "Tutor", "Right"] as Seat[])[i] }));
  const step: DrillStep = { scenarioId: `spades-${topic}-follow-up-${index}`, contract: "Spades", title: pools[topic][index].title,
    trick: {
      title: "Another example", hand, tableBeforeChoice: table, tableAfterChoice: [], pendingBySeat: { You: "Your choice" },
      legalCardIds: legalCards(hand, table[0]?.card.suit).map(card => card.id),
      beforeResult: spec.prompt, afterResult: spec.explanation, emptyExplanation: "Choose a card for this position.",
      playedExplanations: Object.fromEntries(hand.map(card => [card.id, spec.explanation])),
      cardOutcomes: Object.fromEntries(hand.map(card => [card.id, card.id === spec.good ? "good" : "risky"]))
    } };
  return topic === "bags" ? withSpadesBagSummary(step, spadesBagPracticePositions[index]) : step;
}
function withBreakdown(step: DrillStep): DrillStep {
  return { ...step, breakdownByCard: Object.fromEntries(step.trick.hand.map(card => {
    const legal = step.trick.legalCardIds.includes(card.id);
    const winner = !step.choiceMode && legal ? trickWinner(drillTableCards(step, card), "S") : undefined;
    const rows = !legal ? [{ label: "Legal cards", value: formatCardList(step.trick.hand.filter(c => step.trick.legalCardIds.includes(c.id))) }]
      : winner ? [{ label: "Winner", value: `${partnershipSeatLabel(winner.seat)}: ${formatCardLabel(winner.card)}` },
        { label: "Why", value: winner.card.suit === "S" ? "Highest spade (trump)" : "Highest card of the led suit" },
        { label: "Book for", value: winner.seat === "You" || winner.seat === "Tutor" ? "North + South" : "East + West" }]
      : [{ label: "Chosen lead", value: formatCardLabel(card) },
        { label: "Legal leads", value: formatCardList(step.trick.hand.filter(c => step.trick.legalCardIds.includes(c.id))) },
        { label: "Later play", value: "Not shown; this is a lead decision, not a completed trick" }];
    return [card.id, { label: "Spades decision breakdown", rows }];
  })) };
}
export function spadesLearningSteps(topic: SpadesLearningTopic): DrillStep[] {
  const source = topic === "follow" || topic === "trump" || topic === "bags"
    ? pools[topic].map((step, index) => ({ ...step, followUp: companionStep(companions[topic][index], topic, index) })) : spadesTacticSteps(topic);
  return source.map((original, index) => {
    const step = withBreakdown(original);
    const answer = step.trick.hand.find(card => step.trick.cardOutcomes?.[card.id] === "good")!;
    return { ...step, teaching: { stage: teachingStages[index], guidance: index === 0
      ? `Try ${formatCardLabel(answer)}.${topic in spadesStrategyCardPrinciples ? "" : ` ${step.trick.playedExplanations[answer.id]}`}`
      : index === 1 ? principles[topic] : undefined },
      followUp: { ...withBreakdown(original.followUp!), teaching: { stage: "reinforcement" } } };
  });
}
