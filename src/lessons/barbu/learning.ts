import { guidedLessons } from "../catalog";
import { legalCards, trickWinner } from "../../domain/trickTakingRules";
import { barbuTrickPoints, isBarbuTrickContract } from "../../domain/barbuRules";
import { isLegalDominoPlacement } from "../../domain/dominoRules";
import type { GuidedTrick, TableCard } from "../../domain/types";
import type { DrillStep } from "../drillDecision";
import { teachingStages } from "../learningPresentation";
import { withTrickOutcomeSummary } from "../trickOutcomeSummary";
import { formatSignedScore, scoreSeatLabel } from "../../presentation/scorePresentation";
import { lessonCards, barbuGuidedResult } from "./guidedFeedback";
import { barbuStrategyTopics, type BarbuStrategyAction } from "../../games/barbu";
import type { BarbuTrickContract } from "../../domain/barbuRules";

type Companion = { hand: string[]; table: string[]; good: string[]; tip: string; number?: number };
// Each companion revisits the same decision with a different position, not the answer just memorised.
const companions: Record<string, Companion[]> = {
  "No Hearts": [
    { hand: ["3C", "AC", "7H"], table: ["8C", "6H", "QC"], good: ["3C"], tip: "Follow clubs below the queen to leave the heart points with East." },
    { hand: ["KS", "4H", "2D"], table: ["8S", "10S", "3S"], good: ["KS"], tip: "Your spade is forced. A trick without hearts has no penalty in this contract." },
    { hand: ["3S", "AS", "9H"], table: ["9S", "AH", "QS"], good: ["3S"], tip: "The ace of hearts is worth 6 points. Stay below the winning spade." }
  ],
  "No Queens": [
    { hand: ["3H", "AH", "8C"], table: ["9H", "QH", "KH"], good: ["3H"], tip: "Follow hearts below the king. The trick winner takes the queen's 6 points." },
    { hand: ["AS", "4C", "8D"], table: ["6S", "QS", "10S"], good: ["AS"], tip: "Following spades is compulsory even when the only spade captures a queen." },
    { hand: ["QH", "AC", "3C"], table: ["KD", "AD", "9D"], good: ["QH"], tip: "With no diamonds, discard your queen into someone else's winning trick." }
  ],
  "King of Hearts": [
    { hand: ["3H", "AH", "6C"], table: ["8H", "JH", "KH"], good: ["3H"], tip: "Stay below the king. Taking it with the ace costs 20 points." },
    { hand: ["KH", "5S", "9D"], table: ["8C", "QC", "AC"], good: ["KH"], tip: "You have no clubs. Unload the king while East wins with the ace." },
    { hand: ["KH", "3H", "6S"], table: ["6H", "AH", "10H"], good: ["KH"], tip: "The ace already wins. Play the king under it instead of keeping the danger." }
  ],
  "No Last Two": [
    { hand: ["3C", "KC"], table: ["8C", "JC", "6C"], good: ["3C"], number: 12, tip: "Trick 12 costs its winner 10 points. Duck below the jack." },
    { hand: ["AS"], table: ["8S", "KS", "5S"], good: ["AS"], number: 13, tip: "The final trick costs 20 points, but your only card is forced. That is not a decision mistake." },
    { hand: ["AH", "2H"], table: ["8H", "5H", "QH"], good: ["2H"], number: 12, tip: "Use the low heart to leave the twelfth trick with East." }
  ],
  "No Tricks": [
    { hand: ["2S", "AS", "8H"], table: ["8S", "KS", "6S"], good: ["2S"], tip: "Every trick costs 2 points. Follow low instead of overtaking the king." },
    { hand: ["QH", "4C"], table: ["3H", "8H", "10H"], good: ["QH"], tip: "You must play your only heart, even though winning costs 2 points." },
    { hand: ["3D", "QD", "AS"], table: ["6D", "JD", "9D"], good: ["3D"], tip: "The low diamond ducks the trick; the queen wins a 2-point penalty." }
  ],
  "Hearts Trumps": [
    { hand: ["4H", "8H", "3C", "KS"], table: ["9D", "AD", "5D"], good: ["4H", "8H"], tip: "You have no diamonds. Either heart trumps the ace and wins 5 points." },
    { hand: ["AS", "2S", "QH"], table: ["4S", "JS", "KS"], good: ["AS"], tip: "You must follow spades. The ace wins without spending a trump." },
    { hand: ["6H", "QH", "9S"], table: ["AC", "8H", "3C"], good: ["QH"], tip: "A heart is already winning. Only your higher heart can overtrump it." }
  ],
  Domino: [
    { hand: ["9C", "7D", "JH"], table: ["6C", "7C", "8C"], good: ["9C", "7D"], tip: "Extend clubs by one rank, or open diamonds with a seven." },
    { hand: ["5H", "8D", "10S"], table: ["6H", "7H", "8H", "7D"], good: ["5H", "8D"], tip: "Join either end of an open lane. An unopened suit still needs its seven." },
    { hand: ["JC", "9H", "7S"], table: ["7C", "8C", "9C", "6H", "7H", "8H"], good: ["9H", "7S"], tip: "Do not skip the missing ten of clubs. Extend hearts or open spades." }
  ]
};

function companionTrick(contract: string, example: Companion): GuidedTrick {
  const hand = lessonCards(...example.hand);
  const table: TableCard[] = lessonCards(...example.table).map((card, index) => ({
    seat: contract === "Domino" ? "Tutor" : (["Left", "Tutor", "Right"] as const)[index], card
  }));
  const legal = contract === "Domino" ? hand.filter(card => isLegalDominoPlacement(table.filter(play => play.card.suit === card.suit).map(play => play.card), card))
    : legalCards(hand, table[0].card.suit);
  const trick: GuidedTrick = { title: "Try the same idea on a new table", hand, tableBeforeChoice: table,
    tableAfterChoice: [], pendingBySeat: { You: "You" }, legalCardIds: legal.map(card => card.id),
    beforeResult: contract === "Domino" ? "Choose a card that fits this layout." : `You play last in ${contract}${example.number ? `, trick ${example.number}` : ""}.`,
    afterResult: "", emptyExplanation: example.tip, playedExplanations: {}, cardOutcomes: {}, cardReasons: {}, trickNumber: example.number };
  for (const card of hand) {
    const allowed = legal.some(legalCard => legalCard.id === card.id);
    const plays = [...table, { seat: "You" as const, card }];
    const penalty = allowed && isBarbuTrickContract(contract) && contract !== "Hearts Trumps"
      && trickWinner(plays, null)?.seat === "You" && barbuTrickPoints(contract, plays, example.number ?? 1) > 0;
    trick.cardOutcomes[card.id] = penalty ? "penalty" : example.good.includes(card.id) ? "good" : "risky";
    trick.playedExplanations[card.id] = !allowed ? contract === "Domino"
      ? "That card leaves a gap or tries to open a suit without its seven. " + example.tip
      : "You still have the led suit and must follow it. " + example.tip : example.tip;
  }
  return trick;
}

function stepFor(contract: string, trick: GuidedTrick): DrillStep {
  const explanations = Object.fromEntries(trick.hand.map(card => [card.id,
    trick.playedExplanations[card.id] ?? "You still have the led suit. Follow it before considering the contract's goal."]));
  return { contract, title: trick.title, trick: { ...trick, playedExplanations: explanations },
    // A forced penalty costs points, but must not trigger remedial work for a correct decision.
    acceptedCardIds: trick.legalCardIds.length === 1 ? trick.legalCardIds : undefined,
    breakdownByCard: Object.fromEntries(trick.hand.filter(card => trick.legalCardIds.includes(card.id)).map(card => [card.id, {
      label: "Decision explained", rows: [{ label: contract === "Domino" ? "Placement" : "Trick result", value: barbuGuidedResult(contract, trick, card) }]
    }])) };
}

function withBarbuTrumpSummary(step: DrillStep): DrillStep {
  return withTrickOutcomeSummary({ ...step, title: "Use trumps", statusLabel: "Barbu" }, outcome => [
    { label: "Trump", value: "Hearts" },
    { label: "Winner", value: outcome ? scoreSeatLabel(outcome.winner.seat) : "?" },
    { label: "Winner pts", value: outcome ? formatSignedScore(barbuTrickPoints("Hearts Trumps", outcome.cards, step.trick.trickNumber ?? 1)) : "?" }
  ], "H");
}

export function barbuTrumpExamples(): DrillStep[] {
  const position = { hand: ["3H", "AH", "2D"], number: 11 };
  const trump = companionTrick("Hearts Trumps", { ...position, table: ["5C", "AC", "9C"], good: ["3H", "AH"], tip: "Win with 3♥ and keep A♥." });
  const overtrump = companionTrick("Hearts Trumps", { ...position, table: ["5C", "7H", "9C"], good: ["AH"], tip: "Use A♥ to beat the 7♥." });
  return [
    withBarbuTrumpSummary({ ...stepFor("Hearts Trumps", { ...trump, title: "Win with a small trump",
      beforeResult: "Clubs were led. You have no clubs. Win with your smallest trump.", emptyExplanation: "Any heart beats the clubs here.",
      cardReasons: { "3H": "won_clean_trick", AH: "won_clean_trick", "2D": "void_discard" },
      playedExplanations: { "3H": "3♥ trumps A♣ and saves your ace.", AH: "3♥ would win just as well and save your ace.",
        "2D": "A heart would have trumped the clubs." } }), teaching: { stage: "worked", guidance: "Play 3♥ to keep A♥ for later." } }),
    withBarbuTrumpSummary({ ...stepFor("Hearts Trumps", { ...overtrump, title: "Beat a trump already played",
      beforeResult: "North has played 7♥. Which card can win now?", emptyExplanation: "A higher trump beats a lower trump.",
      cardReasons: { AH: "won_clean_trick", "3H": "void_discard", "2D": "void_discard" },
      playedExplanations: { AH: "A♥ beats 7♥. Now you need the higher trump.", "3H": "3♥ is trump but cannot beat 7♥.",
        "2D": "A diamond cannot beat North's trump." } }), teaching: { stage: "supported" } })
  ];
}

export function barbuLearningSteps(lessonId: string): DrillStep[] {
  const lesson = guidedLessons.find(lesson => lesson.id === lessonId);
  if (!lesson) throw Error("Unknown Barbu lesson.");
  const prepare = (step: DrillStep) => lesson.contract === "Hearts Trumps" ? withBarbuTrumpSummary(step) : step;
  return lesson.tricks.map((trick, index) => ({ ...prepare(stepFor(lesson.contract, trick)),
    teaching: { stage: teachingStages[index] },
    followUp: { ...prepare(stepFor(lesson.contract, companionTrick(lesson.contract, companions[lesson.contract][index]))),
      teaching: { stage: "reinforcement" } }
  }));
}

type StrategyPosition = Companion & { contract: BarbuTrickContract; prompt: string };
const strategyPositions: Record<BarbuStrategyAction, [StrategyPosition[], StrategyPosition[]]> = {
  "barbu-shed-danger": [[
    { contract: "No Hearts", hand: ["AH", "2D", "KD"], table: ["5C", "KC", "9C"], good: ["AH"], prompt: "You have no clubs. Shed the heart worth the most penalty points while someone else wins.", tip: "A♥ sends 6 penalty points to North. Keeping it risks capturing hearts later." },
    { contract: "No Queens", hand: ["QS", "2S", "8D"], table: ["5S", "AS", "9S"], good: ["QS"], prompt: "The ace is winning. Remove your queen without taking its penalty.", tip: "Q♠ loses to the ace and sends 6 points to North. The low spade can be kept." },
    { contract: "King of Hearts", hand: ["KH", "3H", "8D"], table: ["5H", "AH", "9H"], good: ["KH"], prompt: "Only the king of hearts costs points. Shed it underneath the winning ace.", tip: "K♥ loses to A♥, sending all 20 contract penalties to North." }
  ], [
    { contract: "No Hearts", hand: ["AH", "4H", "KS"], table: ["6D", "AD", "9D"], good: ["AH"], prompt: "You are void in diamonds. Discard the most expensive heart into another winner's trick.", tip: "A♥ costs 6, while 4♥ costs 2. Neither can win a diamond trick." },
    { contract: "No Queens", hand: ["QH", "3H", "AC"], table: ["7D", "KD", "10D"], good: ["QH"], prompt: "No diamonds remain in your hand. Send the queen to another winner.", tip: "Q♥ cannot win off suit, so the king of diamonds collects the queen penalty." },
    { contract: "King of Hearts", hand: ["KH", "2S", "AD"], table: ["6C", "AC", "JC"], good: ["KH"], prompt: "You are void in clubs. Remove the only penalty card.", tip: "K♥ cannot win this club trick; the ace takes all 20 points." }
  ]],
  "barbu-lose-tricks": [[
    { contract: "No Tricks", hand: ["2C", "8C", "AC"], table: ["5C", "KC", "9C"], good: ["8C"], prompt: "Every win costs 2 points. Play the highest club that loses, retaining your lowest club.", tip: "8♣ loses to K♣ and keeps 2♣. A♣ would win the penalty." },
    { contract: "No Tricks", hand: ["3D", "10D", "AD"], table: ["5D", "QD", "7D"], good: ["10D"], prompt: "Shed the highest safe loser instead of spending your lowest diamond.", tip: "10♦ stays below Q♦. Keep 3♦ as a possible exit; A♦ would win." },
    { contract: "No Tricks", hand: ["3S", "KS", "AH"], table: ["5S", "QS", "9S"], good: ["3S"], prompt: "The queen is winning. Avoid taking this trick, even if that means keeping a high card.", tip: "3♠ loses. K♠ would win, and A♥ is illegal while you hold spades." }
  ], [
    { contract: "No Tricks", hand: ["3H", "9H", "AH"], table: ["5H", "KH", "7H"], good: ["9H"], prompt: "Keep your lowest heart by playing the highest heart that loses.", tip: "9♥ loses to K♥. A♥ would cost 2 points." },
    { contract: "No Tricks", hand: ["2S", "10S", "AS"], table: ["6S", "JS", "8S"], good: ["10S"], prompt: "Remove your highest safe spade without taking control.", tip: "10♠ stays below J♠. You retain 2♠ for later." },
    { contract: "No Tricks", hand: ["3C", "KC", "AD"], table: ["6C", "QC", "8C"], good: ["3C"], prompt: "Choose the legal card that leaves someone else winning.", tip: "3♣ loses to Q♣. K♣ wins; A♦ cannot be played." }
  ]],
  "barbu-late-exits": [[
    { contract: "No Last Two", number: 11, hand: ["AC", "KC", "2C"], table: ["5C", "QC", "9C"], good: ["AC"], prompt: "Trick 11 is free. Of the two winning clubs, remove the higher one to retain the lower cards.", tip: "A♣ wins a point-free trick and removes the highest club. The next two tricks cost 10 and 20." },
    { contract: "No Last Two", number: 11, hand: ["2D", "9D", "KD"], table: ["5D", "AD", "7D"], good: ["KD"], prompt: "The ace is winning the last free trick. Shed your highest diamond before the penalty tricks.", tip: "K♦ loses to A♦ and leaves 9♦ and 2♦ as possible exits." },
    { contract: "No Last Two", number: 12, hand: ["2S", "AS"], table: ["5S", "KS", "9S"], good: ["2S"], prompt: "Now trick 12 costs 10 points. Avoid winning it.", tip: "2♠ loses to K♠. A♠ would take the 10-point penalty." }
  ], [
    { contract: "No Last Two", number: 11, hand: ["AH", "KH", "3H"], table: ["5H", "QH", "9H"], good: ["AH"], prompt: "On the last free trick, win with your highest heart rather than the king.", tip: "A♥ costs nothing to play here. Keeping the lower cards gives more possible exits." },
    { contract: "No Last Two", number: 11, hand: ["3S", "8S", "KS"], table: ["6S", "AS", "9S"], good: ["KS"], prompt: "Remove your highest spade on the final free trick without winning it.", tip: "K♠ loses to A♠ and keeps both lower spades." },
    { contract: "No Last Two", number: 12, hand: ["3C", "AC"], table: ["6C", "KC", "9C"], good: ["3C"], prompt: "Avoid the 10-point penalty on trick 12.", tip: "3♣ stays beneath K♣. A♣ would collect the penalty." }
  ]],
  "barbu-win-enough": [[
    { contract: "Hearts Trumps", hand: ["3H", "KH", "2S"], table: ["5C", "AC", "9C"], good: ["3H"], prompt: "Hearts are trumps. You have no clubs. Win with the smallest trump that works.", tip: "3♥ and K♥ both win 5 points. Keep K♥ for a later trick." },
    { contract: "Hearts Trumps", hand: ["4H", "9H", "AH"], table: ["5D", "7H", "AD"], good: ["9H"], prompt: "A heart is already winning. Use the lowest heart that beats it.", tip: "9♥ overtrumps 7♥ and saves A♥. 4♥ loses." },
    { contract: "Hearts Trumps", hand: ["JC", "AC", "KH"], table: ["5C", "10C", "9C"], good: ["JC"], prompt: "You must follow clubs. Win with the lower of your two winning clubs.", tip: "J♣ beats 10♣ and earns the same 5 points as A♣. K♥ is illegal while you have clubs." }
  ], [
    { contract: "Hearts Trumps", hand: ["2H", "AH", "KS"], table: ["6D", "KD", "9D"], good: ["2H"], prompt: "You are void in diamonds. Win with the smallest trump.", tip: "2♥ beats every plain diamond. Save A♥." },
    { contract: "Hearts Trumps", hand: ["3H", "JH", "KH"], table: ["6S", "9H", "AS"], good: ["JH"], prompt: "Overtrump the nine without spending the king.", tip: "J♥ is enough to earn 5 points; 3♥ loses." },
    { contract: "Hearts Trumps", hand: ["QD", "AD", "3H"], table: ["6D", "JD", "9D"], good: ["QD"], prompt: "Follow diamonds and win as cheaply as possible.", tip: "Q♦ wins just as A♦ would. You cannot trump when you can follow suit." }
  ]]
};

export function isBarbuStrategyAction(action: string): action is BarbuStrategyAction {
  return Object.hasOwn(strategyPositions, action);
}

export function barbuStrategySteps(action: BarbuStrategyAction): DrillStep[] {
  const [positions, followUps] = strategyPositions[action];
  const title = barbuStrategyTopics.find(topic => topic.action === action)!.title;
  function step(position: StrategyPosition): DrillStep {
    const number = position.number ?? 11;
    const trick = companionTrick(position.contract, { ...position, number });
    return { ...stepFor(position.contract, { ...trick, title,
      beforeResult: `${position.contract}, trick ${number}. You play last. ${position.prompt}`,
      emptyExplanation: "Choose a card for this plan." }) };
  }
  return positions.map((position, index) => ({ ...step(position), teaching: { stage: teachingStages[index],
    guidance: index === 0 ? position.tip : index === 1 ? barbuStrategyTopics.find(topic => topic.action === action)!.summary : undefined },
    followUp: { ...step(followUps[index]), teaching: { stage: "reinforcement" } } }));
}
