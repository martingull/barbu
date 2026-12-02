import { ginRulesFor, ginStockExhausted, scoreGinDeadwood, type GinSettings } from "../../domain/ginRummyRules";
import { bestMeldLayout } from "../../domain/rummyMelds";
import type { Card } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import type { FeedbackBreakdown } from "../learningPresentation";

export type GinFinishing =
  | { kind: "end-now"; stockCount: number }
  | { kind: "gin-draw"; stockCount: number; candidates: [Card, Card] }
  | { kind: "undercut-limit"; stockCount: number }
  | { kind: "stock"; stockCount: number; question: "finish" | "discard" }
  | { kind: "match"; scores: [number, number]; defending: number }
  | { kind: "protect-score"; scores: [number, number]; stockCount: number };

const finishChoices = [
  { id: "knock", label: "Knock" }, { id: "gin", label: "Go gin" }, { id: "discard", label: "Discard only" }
];
const outcomeChoices = [
  { id: "draw", label: "Hand drawn" }, { id: "continue", label: "Play continues" }, { id: "score", label: "You score" }
];
const matchChoices = [
  { id: "you", label: "You win" }, { id: "barbu", label: "Barbu wins" }, { id: "continue", label: "Game continues" }
];

export function ginFinishingContext(position: GinFinishing, settings?: GinSettings) {
  return position.kind === "match" || position.kind === "protect-score"
    ? [{ label: "You", value: position.scores[0] }, { label: "Barbu", value: position.scores[1] }, { label: "Target", value: ginRulesFor(settings).target },
      ...(position.kind === "protect-score" ? [{ label: "Stock", value: position.stockCount }] : [])]
    : [{ label: "Stock remaining", value: position.stockCount }];
}

function bestAfterStockDraw(hand: Card[], draw: Card) {
  const eleven = [...hand, draw];
  return Math.min(...eleven.map(card => bestMeldLayout(eleven.filter(c => c.id !== card.id)).points));
}

export function ginFinishingPrompt(position: GinFinishing, settings?: GinSettings) {
  if (position.kind === "match") return `These are the ten cards you would keep if you finish now. Suppose Barbu has ${position.defending} deadwood after any permitted layoffs. At ${position.scores[0]}–${position.scores[1]}, who reaches ${ginRulesFor(settings).target}, if anyone?`;
  if (position.kind === "protect-score") return `After your planned discard, these ten cards remain. Score: ${position.scores[0]}–${position.scores[1]}; stock: ${position.stockCount}. You prefer to avoid losing the game through an undercut on your own knock right now. Which action meets that aim?`;
  const prefix = `After your planned discard, these ten cards remain. Stock: ${position.stockCount}. `;
  switch (position.kind) {
    case "end-now": return prefix + "You want to settle now rather than give Barbu another turn. Which finish can you declare?";
    case "gin-draw": return prefix + "If you wait and get another turn, which hypothetical stock draw would allow gin after one discard?";
    case "undercut-limit": return prefix + "If you knock, what is the highest deadwood total Barbu could have after layoffs and still undercut you?";
    case "stock": return prefix + (position.question === "discard"
      ? "What happens if you discard without declaring a finish?"
      : "You want to play for points instead of a drawn hand. Which finish is available?");
  }
}

export function evaluateGinFinishing(hand: Card[], position: GinFinishing, settings?: GinSettings) {
  const rules = ginRulesFor(settings), deadwood = bestMeldLayout(hand).points;
  const base = [{ label: "Your deadwood", value: String(deadwood) }];
  const result = (choices: { id: string; label: string }[], correct: string, text: string, rows: FeedbackBreakdown["rows"]) =>
    ({ choices, correct, text, breakdown: { label: "Finish breakdown", rows: [...base, ...rows] } });
  if (position.kind === "protect-score") {
    const tied = scoreGinDeadwood(deadwood, deadwood, settings);
    const rivalTotal = position.scores[1] + tied.points;
    if (deadwood === 0 || ginStockExhausted(position.stockCount) || rivalTotal < rules.target) throw Error("Expected a legal non-gin knock with game-ending undercut risk and stock remaining.");
    return result(finishChoices, "discard",
      `A tied knock would already give Barbu ${tied.points} points and the game. Discarding without knocking avoids that immediate undercut and leaves a chance at gin. Barbu could still finish first.`,
      [{ label: "Barbu's current score", value: String(position.scores[1]) },
        { label: "If tied after a knock", value: `Barbu +${tied.points} = ${rivalTotal}` },
        { label: "Discard only", value: "Pass the turn; no immediate points" }]);
  }
  if (position.kind === "gin-draw") {
    const totals = position.candidates.map(card => bestAfterStockDraw(hand, card));
    const choices = position.candidates.map(card => ({ id: card.id, label: formatCardLabel(card) }));
    if (totals.filter(points => points === 0).length !== 1) throw Error("A gin-draw exercise needs exactly one possible gin finish.");
    const best = totals.indexOf(0);
    return result(choices, choices[best].id,
      `${choices[best].label} could leave zero deadwood after a discard. Waiting is a chance at gin, not a promise: Barbu might finish first or the stock may end.`,
      choices.map((choice, index) => ({ label: `If you draw ${choice.label}`, value: `${totals[index]} minimum deadwood` })));
  }
  if (position.kind === "undercut-limit") {
    const choices = [deadwood - 1, deadwood, deadwood + 1].map(points => ({ id: String(points), label: `${points} points` }));
    return result(choices, String(deadwood),
      `Barbu undercuts with ${deadwood} or fewer points after layoffs. With more, your knock wins. You do not know Barbu's total before ending the hand.`,
      choices.map(choice => ({ label: choice.label, value: scoreGinDeadwood(deadwood, Number(choice.id), settings).knockerWins ? "Knock wins" : "Undercut" })));
  }
  if (position.kind === "match") {
    const score = scoreGinDeadwood(deadwood, position.defending, settings);
    const winner = score.knockerWins ? 0 : 1;
    const totals = position.scores.map((points, player) => points + (player === winner ? score.points : 0));
    const correct = totals[0] >= rules.target ? "you" : totals[1] >= rules.target ? "barbu" : "continue";
    const finish = correct === "continue" ? "Neither reaches the target." : `${correct === "you" ? "You" : "Barbu"} reaches the target.`;
    return result(matchChoices, correct,
      `If those were the defending points, ${winner === 0 ? "you" : "Barbu"} would score ${score.points} for ${score.kind === "undercut" ? "an undercut" : score.kind === "gin" ? "gin" : "a knock"}. ${finish} This is a possible outcome, not a forecast.`,
      [{ label: "Hypothetical defending deadwood", value: String(position.defending) },
        { label: score.kind === "gin" ? "Gin bonus" : score.kind === "undercut" ? "Undercut bonus" : "Bonus", value: String(score.kind === "gin" ? rules.ginBonus : score.kind === "undercut" ? rules.undercutBonus : 0) },
        { label: "Hand points", value: `${winner === 0 ? "You" : "Barbu"} +${score.points}` },
        { label: "Game score after hand", value: `${totals[0]}–${totals[1]} (target ${rules.target})` }]);
  }
  const exhausted = ginStockExhausted(position.stockCount);
  const finish = deadwood === 0 ? "gin" : deadwood <= rules.knockLimit ? "knock" : "discard";
  const rows = [{ label: "Stock remaining", value: String(position.stockCount) },
    { label: "Discard without a finish", value: exhausted ? "Hand drawn, no points" : "Hand continues" }];
  if (position.kind === "stock" && position.question === "discard") {
    return result(outcomeChoices, exhausted ? "draw" : "continue",
      exhausted ? "Two stock cards remain. An ordinary discard ends the hand without points. Only a legal knock or gin can score instead."
        : "Three or more stock cards remain. An ordinary discard passes the turn; the hand is not yet drawn.", rows);
  }
  return result(finishChoices, finish,
    finish === "gin" ? `Zero deadwood allows gin, which adds ${rules.ginBonus} points with no layoffs.`
      : finish === "knock" ? `With ${deadwood} deadwood you can knock now. Barbu may still undercut; ${exhausted ? "an ordinary discard would draw the hand" : "waiting gives both players another chance to improve"}.`
      : "There is too much deadwood to declare a finish. Discard normally; no points are awarded if the stock is exhausted.", rows);
}
