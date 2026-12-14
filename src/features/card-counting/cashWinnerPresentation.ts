import { cashSweepGuaranteed, type CashWinnerRun } from "../../domain/cashWinner";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";

export function cashWinnerFeedback(run: CashWinnerRun) {
  const position = run.positions[run.index];
  if (run.phase === "judge") return { title: "Can you guarantee both tricks?", detail: "Two cards each. Can one trump lead make your side card safe?" };
  if (run.phase === "play") return run.history.length
    ? { title: "Choose your next card", detail: "Use what you saw on the previous trick." }
    : position.kind === "ruff" ? { title: "You're out of the led suit", detail: "Which card wins now and leaves you in control?" }
      : { title: "Choose your lead", detail: "One card can become a winner after the other is played." };

  if (position.kind === "sweep") {
    const guaranteed = cashSweepGuaranteed(position);
    return {
      title: `${run.results.at(-1) ? "Correct" : "Not quite"}: ${guaranteed ? "both tricks are safe" : "the sweep isn't guaranteed"}`,
      detail: guaranteed ? "West and East each have room for one trump. They both fall on your ace."
        : `Both trumps could be in West's hand. In this layout ${formatCardLabel(position.outside[0])} survives your ace and trumps your side card.`
    };
  }

  if (!run.hands.You.length) {
    const solved = run.results.at(-1);
    return { title: solved ? "Ending solved" : "Ending missed", detail: position.kind === "promote"
      ? `Lead ${formatCardLabel(position.high)} to force out ${formatCardLabel(position.blocked)}. Then ${formatCardLabel(position.low)} wins.`
      : `Ruff with ${formatCardLabel(position.lowTrump)}, draw ${formatCardLabel(position.outsideTrump)} with your ace, then cash ${formatCardLabel(position.sideWinner)}.` };
  }

  const last = run.history.at(-1)!;
  const title = last.winner === "You" ? "You won the trick" : `${scoreSeatLabel(last.winner)} won the trick`;
  if (position.kind === "promote") return { title, detail: last.winner === "You"
    ? `${formatCardLabel(position.blocked)} had to follow. Your ${formatCardLabel(position.low)} is now highest in its suit.`
    : `${formatCardLabel(position.blocked)} beat your lower card. Lead the higher one first to force it out.` };
  if (run.history.length === 1) {
    const played = last.cards.find(play => play.seat === "You")?.card.id;
    const detail = played === position.lowTrump.id ? `The low trump was enough. You still have ${formatCardLabel(position.topTrump)} to draw West's trump.`
      : played === position.topTrump.id ? `Your ace won, but West still holds ${formatCardLabel(position.outsideTrump)}.`
        : "You could have won this trick with a low trump.";
    return { title, detail };
  }
  return { title, detail: last.cards.some(play => play.card.id === position.outsideTrump.id) && last.winner === "You"
    && run.hands.You.some(card => card.id === position.sideWinner.id)
    ? `West's trump is gone. Nothing can beat ${formatCardLabel(position.sideWinner)} now.`
    : "West's trump can stop a side winner until you draw it." };
}
