import { standardDeck } from "../../domain/deck";
import { cardRank, legalCards, trickWinner } from "../../domain/trickTakingRules";
import { whistOddTricksForSide } from "../../domain/whistScoring";
import { whistOutsideSuit } from "../../domain/whistLearning";
import type { Seat, Suit } from "../../domain/types";
import { whistStrategyTopics, type WhistStrategyAction } from "../../games/whist";
import { formatCardLabel, formatCardList } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import type { DrillStep } from "../drillDecision";
import { teachingStages } from "../learningPresentation";

type Position = {
  id: string; title: string; trump: Suit; hand: string; table?: string; played?: string;
  good: string[]; prompt: string; explanation: string;
  score?: { tricks: [number, number]; points: [number, number] };
};
export const whistStrategyPrinciples: Record<WhistStrategyAction, string> = {
  "seat-order": "Second hand often keeps strength for later, but covering an honour can be useful. Last hand knows the current winner and can win with the cheapest sufficient card.",
  winners: "Remember higher cards already played. A promoted card beats the remaining cards of its suit, but a plain-suit winner can still be trumped.",
  "trump-control": "Lead trump with a purpose: remove opposing trumps to protect long-suit winners, or retain trump if drawing it would spend your useful control.",
  discard: "When partner has a secure winner, discard a card of little future value. Preserve masters, useful length and trumps.",
  "game-pressure": "Add odd tricks to the current game score. Five points wins the game, but the hand still has thirteen tricks."
};

export const whistStrategyPositions: Record<WhistStrategyAction, [Position[], Position[]]> = {
  "seat-order": [[
    { id: "low-second", title: "Before partner plays", trump: "H", hand: "2C KC 8D", table: "6C", good: ["2C"],
      prompt: "Right led a small club. You play second and want to keep your king for later while allowing Barbu a chance to win.",
      explanation: "2♣ follows low. K♣ spends an honour before partner acts. Second hand low is an economical convention, not a promise that partner wins." },
    { id: "cover-second", title: "Cover an honour", trump: "H", hand: "4S KS 8C", table: "QS", good: ["KS"],
      prompt: "Right leads Q♠. You play second. For this plan, cover the queen with a higher spade.",
      explanation: "K♠ covers Q♠. An outside ace or a trump may beat it, or the king may hold. Covering an honour is a tactical choice, not compulsory." },
    { id: "cheap-last", title: "Win with enough", trump: "S", hand: "KD AD 4S", table: "8D JD QD", good: ["KD"],
      prompt: "Left led diamonds. Right's queen is winning and you play last. Take the trick with the cheapest winning diamond.",
      explanation: "K♦ wins exactly as A♦ does, but leaves the ace for another trick. No player remains to beat the king." },
    { id: "partner-last", title: "Leave partner ahead", trump: "C", hand: "3H KH 7C", table: "9H AH QH", good: ["3H"],
      prompt: "Barbu's ace is winning. You play last and must follow hearts. Save the king for a later trick.",
      explanation: "3♥ follows suit and leaves the trick with Barbu. Spending K♥ gains no extra partnership trick." }
  ], [
    { id: "low-second-again", title: "Keep the honour", trump: "C", hand: "3D QD 7H", table: "8D", good: ["3D"],
      prompt: "Right leads a small diamond and you play second. Keep your queen while giving partner a chance.",
      explanation: "3♦ follows low; Q♦ would spend strength before Barbu has played. Either is legal, but the low-card plan preserves the queen." },
    { id: "cover-second-again", title: "Cover the jack", trump: "D", hand: "5C QC 8H", table: "JC", good: ["QC"],
      prompt: "Right led J♣. You play second. Choose the cheapest club that covers the honour.",
      explanation: "Q♣ covers J♣. Higher clubs are still unaccounted for, so the queen does not guarantee the trick." },
    { id: "cheap-last-again", title: "Keep the ace", trump: "D", hand: "QH AH 7D", table: "8H 10H JH", good: ["QH"],
      prompt: "You play last. Right's jack is winning. Take the trick with the cheapest sufficient heart.",
      explanation: "Q♥ is enough with no player left to act. A♥ would also win, but would spend more strength." },
    { id: "partner-last-again", title: "Save the queen", trump: "H", hand: "2S QS 8H", table: "9S AS JS", good: ["2S"],
      prompt: "You play last. Barbu's ace is winning. Follow spades while retaining the queen.",
      explanation: "2♠ leaves Barbu's ace winning. Q♠ cannot improve your partnership's result." }
  ]],
  winners: [[
    { id: "promoted-jack", title: "A new high club", trump: "H", hand: "JC 5C 9D", played: "AC KC QC", good: ["JC"],
      prompt: "You remember A♣, K♣ and Q♣ have already been played. Which of your clubs is now highest in its suit?",
      explanation: "J♣ is the highest remaining club. It is promoted by the earlier honours, but a heart may still trump it." },
    { id: "equivalent-hearts", title: "Keep the higher honour", trump: "C", hand: "QH JH 3S", played: "AH KH", good: ["JH"],
      prompt: "A♥ and K♥ have been played. You hold the next two hearts. Lead the cheaper card that beats every outside heart.",
      explanation: "J♥ beats every heart outside your hand; Q♥ is yours. Keep the queen. An opponent could still trump a heart." },
    { id: "master-trump", title: "Promoted trump", trump: "D", hand: "KD 7D AS", played: "AD", good: ["KD"],
      prompt: "A♦ has already been played. Diamonds are trumps. Lead the card that is certain to win this trick.",
      explanation: "K♦ is now the highest trump. It cannot be beaten; A♠ might be trumped and 7♦ can lose to a higher diamond." }
  ], [
    { id: "promoted-ten", title: "The ten becomes high", trump: "C", hand: "10S 4S 9H", played: "AS KS QS JS", good: ["10S"],
      prompt: "A♠, K♠, Q♠ and J♠ have already gone. Which of your spades is now highest in its suit?",
      explanation: "10♠ is the new master spade. Clubs are trumps, so being highest in the led suit is not the same as a guaranteed trick." },
    { id: "equivalent-clubs", title: "Use an equivalent winner", trump: "S", hand: "QC JC 4D", played: "AC KC", good: ["JC"],
      prompt: "A♣ and K♣ have gone. Lead the cheaper of your two clubs that beats every outside club.",
      explanation: "J♣ and Q♣ are equivalent against outside clubs. J♣ saves the queen, although a trump could still win." },
    { id: "master-trump-again", title: "The queen becomes master", trump: "H", hand: "QH 5H AD", played: "AH KH", good: ["QH"],
      prompt: "The ace and king of trumps have already been played. Choose the lead that cannot be beaten.",
      explanation: "Q♥ is now the highest remaining trump. A♦ can be trumped; 5♥ can lose to a higher heart." }
  ]],
  "trump-control": [[
    { id: "draw-known", title: "Draw an opposing trump", trump: "S", hand: "AS KS 9S AH KH", good: ["AS", "KS"],
      prompt: "Left's turned 4♠ has not been played. You have strong trumps and high hearts. Lead a top trump to remove at least one opposing trump while winning this trick.",
      explanation: "A♠ or K♠ wins against every outside trump, and Left must follow with a spade. Drawing trumps can make the hearts safer; it does not prove all trumps are gone." },
    { id: "trumps-gone", title: "Cash the promoted winner", trump: "S", hand: "AS QD 3D", played: "2S 3S 4S 5S 6S 7S 8S 9S 10S JS QS KS AD KD", good: ["QD"],
      prompt: "All twelve other spades and A♦ and K♦ have been played. Lead your highest remaining diamond before spending the last trump.",
      explanation: "Q♦ is the highest remaining diamond and nobody else holds a trump. There is no need to lead A♠ to draw trumps that have already gone." },
    { id: "keep-small-trump", title: "Keep one useful trump", trump: "H", hand: "2H KC QC JC 9C", good: ["KC"],
      prompt: "You hold just one small trump and a strong club sequence. Develop clubs using the top-of-sequence convention rather than spending your only trump.",
      explanation: "K♣ starts the club sequence. 2♥ would spend your only trump; keep it for a possible ruff. The club lead is a plan, not a guaranteed winner." }
  ], [
    { id: "draw-known-again", title: "Use high trump control", trump: "D", hand: "AD KD 8D AC KC", good: ["AD", "KD"],
      prompt: "Right's turned 5♦ is still unplayed. Lead a top trump to make Right follow, before developing your high clubs.",
      explanation: "Both A♦ and K♦ beat every outside trump. Right must follow diamonds while holding 5♦, but could also have other trumps." },
    { id: "trumps-gone-again", title: "No more trumps to draw", trump: "C", hand: "AC QH 4H", played: "2C 3C 4C 5C 6C 7C 8C 9C 10C JC QC KC AH KH", good: ["QH"],
      prompt: "All twelve other clubs and A♥ and K♥ are gone. Cash your established heart before using the remaining trump.",
      explanation: "Q♥ is the highest remaining heart and cannot be trumped. Leading A♣ would spend the only remaining trump for no trump-drawing benefit." },
    { id: "keep-small-trump-again", title: "Develop a plain suit", trump: "D", hand: "3D KS QS JS 8S", good: ["KS"],
      prompt: "You have only one small trump. Lead the top of the strong spade sequence and retain that trump.",
      explanation: "K♠ leads the touching honours. Keep 3♦ for a possible cut instead of spending it to draw stronger opposing trumps." }
  ]],
  discard: [[
    { id: "keep-ace", title: "Protect a future winner", trump: "S", hand: "AH 2D 4S", table: "9C AC KC", good: ["2D"],
      prompt: "You have no clubs and play last. Barbu's ace is winning. Discard a weak card while preserving your ace and trump.",
      explanation: "2♦ discards cheaply. A♥ could win later; 4♠ can trump later. Spending either gains no extra trick for your side now." },
    { id: "make-void", title: "Create a useful void", trump: "H", hand: "KS QS 3D 4H", table: "9C AC QC", good: ["3D"],
      prompt: "You are void in clubs and Barbu wins this trick. Keep the spade honours and your only trump; make yourself void in diamonds.",
      explanation: "3♦ is your singleton diamond. Discarding it creates a diamond void, giving you the option of trumping a later diamond lead." },
    { id: "protect-length", title: "Keep the long suit", trump: "C", hand: "AC 6D 7D 8D 2H", table: "9S AS KS", good: ["2H"],
      prompt: "You play last with no spades, and Barbu's ace is winning. Retain the high trump and the diamond length you want to develop.",
      explanation: "2♥ keeps all three diamonds and A♣. A long suit may develop future winners; trumping Barbu's ace wastes control." }
  ], [
    { id: "keep-ace-again", title: "Save your high card", trump: "D", hand: "AS 3H 5D", table: "10C AC QC", good: ["3H"],
      prompt: "You are last, void in clubs, and Barbu is winning. Preserve your ace and trump by discarding a weak card.",
      explanation: "3♥ discards without overtaking Barbu. A♠ may win later and 5♦ can ruff a later lead." },
    { id: "make-void-again", title: "Leave a suit empty", trump: "C", hand: "KD QD 2S 5C", table: "8H AH QH", good: ["2S"],
      prompt: "You are void in hearts and Barbu has the trick. Preserve the diamond honours and your trump, creating a spade void.",
      explanation: "2♠ removes your only spade. You can choose to trump a later spade lead with 5♣; it is not compulsory." },
    { id: "protect-length-again", title: "Protect the hearts", trump: "S", hand: "AS 6H 7H 8H 3C", table: "9D AD KD", good: ["3C"],
      prompt: "You play last with no diamonds. Barbu's ace is safe. Keep your high trump and heart length for later.",
      explanation: "3♣ keeps all three hearts and A♠. Giving up a card from your developing suit or trumping partner wastes a useful resource." }
  ]],
  "game-pressure": [[
    { id: "secure-five", title: "Secure the game point", trump: "H", hand: "AS 3S", table: "9S JS QS", good: ["AS"], score: { tricks: [9, 2], points: [1, 2] },
      prompt: "Eleven tricks are complete. Take your tenth trick now, guaranteeing enough odd tricks to reach five points when the hand ends.",
      explanation: "A♠ wins the tenth trick. Ten tricks earn at least four hand points; your earlier one makes at least five. The final trick still has to be played." },
    { id: "partner-seventh", title: "Partner has the needed trick", trump: "S", hand: "3D AD", table: "8D KD QD", good: ["3D"], score: { tricks: [6, 5], points: [4, 3] },
      prompt: "Eleven tricks are complete. Barbu is winning the trick that guarantees your game point. Follow low and retain the ace.",
      explanation: "3♦ lets Barbu take your seventh trick. That guarantees at least one hand point, enough to reach five. A♦ adds no partnership trick." },
    { id: "deny-ninth", title: "Deny their ninth trick", trump: "D", hand: "9H JH", table: "8H 6H 10H", good: ["JH"], score: { tricks: [3, 8], points: [2, 2] },
      prompt: "Eleven tricks are complete. The opponents need their ninth trick to guarantee the game. You play last; prevent that now.",
      explanation: "J♥ wins for your side. The opponents stay at eight tricks and two odd tricks for now. They could still win the last trick, so the game is not decided." }
  ], [
    { id: "secure-five-again", title: "One more needed trick", trump: "S", hand: "AD 3D", table: "9D JD QD", good: ["AD"], score: { tricks: [8, 3], points: [2, 2] },
      prompt: "Eleven tricks are complete. Win your ninth trick to guarantee the three hand points needed for five game points.",
      explanation: "A♦ takes your ninth trick: at least three odd tricks plus your earlier two. Play the final trick before settling the game." },
    { id: "partner-seventh-again", title: "Keep partner's winner", trump: "D", hand: "2C AC", table: "8C KC QC", good: ["2C"], score: { tricks: [6, 5], points: [4, 2] },
      prompt: "Eleven tricks are complete. Barbu's king secures the seventh trick and your needed odd point. Preserve the ace.",
      explanation: "2♣ leaves K♣ winning. Your partnership's seventh trick guarantees at least one point, enough to reach five when the hand settles." },
    { id: "deny-ninth-again", title: "Stop the opponents now", trump: "C", hand: "8S QS", table: "7S 6S JS", good: ["QS"], score: { tricks: [3, 8], points: [1, 2] },
      prompt: "Eleven tricks are complete. Opponents have eight tricks and two game points. Stop them securing their ninth trick on this opportunity.",
      explanation: "Q♠ beats J♠. Opponents remain on eight tricks, guaranteeing only two hand points so far. Their final trick can still change the result." }
  ]]
};

const cards = (ids: string) => ids ? ids.split(" ").map(id => {
  const card = standardDeck().find(card => card.id === id);
  if (!card) throw Error(`Unknown Whist teaching card: ${id}`);
  return card;
}) : [];
const suitNames = { C: "Clubs", D: "Diamonds", H: "Hearts", S: "Spades" };
const seats: Seat[] = ["Left", "Tutor", "Right"];

function strategyStep(topic: WhistStrategyAction, position: Position): DrillStep & { trump: Suit } {
  const hand = cards(position.hand), before = cards(position.table ?? ""), played = cards(position.played ?? "");
  const table = before.map((card, index) => ({ card, seat: seats[3 - before.length + index] }));
  const legal = legalCards(hand, before[0]?.suit), plan = table.length < 3;
  const prompt = `${suitNames[position.trump]} are trumps. ${position.score ? `Game points: You + Barbu ${position.score.points[0]}, opponents ${position.score.points[1]}. Tricks: ${position.score.tricks[0]}–${position.score.tricks[1]}. ` : ""}${position.prompt}`;
  const breakdownByCard = Object.fromEntries(hand.map(card => {
    const rows = [{ label: "Trump", value: suitNames[position.trump] }];
    if (!legal.includes(card)) rows.push({ label: "Legal cards", value: formatCardList(legal) });
    else if (plan) {
      rows.push({ label: "Chosen card", value: formatCardLabel(card) });
      if (played.length) {
        const outside = whistOutsideSuit(hand, played, card.suit);
        rows.push({ label: "Higher outside cards", value: outside.filter(other => cardRank(other) > cardRank(card)).length ? formatCardList(outside.filter(other => cardRank(other) > cardRank(card))) : "None" });
      }
      rows.push({ label: "Later play", value: "Not shown; this is a choice of plan" });
    } else {
      const winner = trickWinner([...table, { seat: "You", card }], position.trump)!;
      const ownSide = winner.seat === "You" || winner.seat === "Tutor";
      rows.push({ label: "Winner", value: `${scoreSeatLabel(winner.seat)}: ${formatCardLabel(winner.card)}` },
        { label: "Trick for", value: ownSide ? "You + Barbu" : "Left + Right" });
      if (position.score) {
        const counts = position.score.tricks.map((count, index) => count + Number(index === (ownSide ? 0 : 1)));
        const minimum = counts.map((count, index) => position.score!.points[index] + whistOddTricksForSide(count));
        rows.push({ label: "Tricks now", value: `${counts[0]}–${counts[1]}` },
          { label: "Minimum game points after hand", value: `${minimum[0]}–${minimum[1]}` },
          { label: "Game target", value: minimum[0] >= 5 ? "Your side guaranteed five" : minimum[1] >= 5 ? "Opponents guaranteed five" : "Not yet guaranteed" });
      }
    }
    return [card.id, { label: "Whist decision breakdown", rows }];
  }));
  return { scenarioId: `whist-${topic}-${position.id}`, contract: "Whist", trump: position.trump, title: whistStrategyTopics.find(item => item.action === topic)!.title,
    contextSummary: position.score ? [
      { label: "Your points", value: String(position.score.points[0]) }, { label: "Their points", value: String(position.score.points[1]) },
      { label: "Your tricks", value: String(position.score.tricks[0]) }, { label: "Their tricks", value: String(position.score.tricks[1]) }
    ] : undefined,
    ...(plan ? { choiceMode: "select" as const, showTable: table.length > 0 } : {}),
    trick: { title: position.title, hand, legalCardIds: legal.map(card => card.id), tableBeforeChoice: table, tableAfterChoice: [],
      pendingBySeat: { You: "Choose your card" }, beforeResult: prompt, afterResult: position.explanation,
      emptyExplanation: "Choose a card that meets this position's goal.",
      playedExplanations: Object.fromEntries(hand.map(card => [card.id, !legal.includes(card) ? "You must follow the led suit if you can." : position.good.includes(card.id) ? position.explanation : `A better choice for this plan: ${position.explanation}`])),
      cardOutcomes: Object.fromEntries(hand.map(card => [card.id, position.good.includes(card.id) ? "good" : "risky"])) },
    breakdownByCard };
}
export function whistStrategySteps(topic: WhistStrategyAction): DrillStep[] {
  const [base, followUps] = whistStrategyPositions[topic];
  return base.map((position, index) => {
    const step = strategyStep(topic, position);
    const answer = step.trick.hand.find(card => position.good.includes(card.id))!;
    return { ...step, teaching: { stage: teachingStages[Math.min(index, teachingStages.length - 1)],
      guidance: index === 0 ? `Try ${formatCardLabel(answer)}. ${position.explanation}` : index === 1 ? whistStrategyPrinciples[topic] : undefined },
      followUp: { ...strategyStep(topic, followUps[index]), teaching: { stage: "reinforcement" } } };
  });
}
