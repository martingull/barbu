import { cashRecallThreat, cashSweepGuaranteed, type CashWinnerRun } from "../../domain/cashWinner";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";

export function cashWinnerFeedback(run: CashWinnerRun) {
  const position = run.positions[run.index];
  if (position.kind === "entry") {
    const ace = formatCardLabel(position.topTrump), low = formatCardLabel(position.lowTrump);
    const entry = formatCardLabel(position.partnerEntry), winner = formatCardLabel(position.sideWinner);
    if (run.phase === "play" && !run.history.length) return {
      title: "How can North get the lead?", detail: "Win all three tricks as a partnership."
    };
    if (run.phase === "play") return {
      title: "Choose your card", detail: "North's tricks count for your side too."
    };
    if (!run.hands.You.length) return {
      title: run.results.at(-1) ? "Partnership sweep" : "Ending missed",
      detail: `Lead ${low} to North's ${entry}. Let North cash ${winner}, then take the last trick with ${ace}.`
    };
    const last = run.history.at(-1)!;
    const played = last.cards.find(play => play.seat === "You")?.card.id;
    if (run.history.length === 1) return {
      title: last.winner === "You" ? "You won the trick" : `${scoreSeatLabel(last.winner)} won the trick`,
      detail: played === position.lowTrump.id ? `North's ${entry} drew both outside trumps. North can now lead ${winner}.`
        : played === position.topTrump.id ? `Your ace pulled North's ${entry}, so North lost the way in to cash ${winner}.`
          : `A low trump would let North win the lead with ${entry}.`
    };
    return {
      title: last.winner === "You" ? "You won the trick" : `${scoreSeatLabel(last.winner)} won the trick`,
      detail: last.cards[0].card.id !== position.sideWinner.id ? `Keep your ace until after North has cashed ${winner}.`
        : last.winner === "Tutor" ? `North cashed ${winner}. Your ace is still available for the last trick.`
          : "Ruffing your partner's winner spends the trump you need for the last trick."
    };
  }
  if (position.kind === "recall") {
    if (run.phase === "observe") return { title: "Watch the cards that fall", detail: run.observation === 0
      ? "A discard counts as a played card, too." : "Keep the first trick in mind as you watch this one." };
    if (run.phase === "recall") return { title: `What can still beat ${formatCardLabel(position.sideWinner)}?`, detail: "Think back to both tricks before you lead." };
    const threat = cashRecallThreat(position);
    const high = formatCardLabel(position.higherSide), trump = formatCardLabel(position.outsideTrump);
    const prefix = run.results.at(-1) ? "Correct" : "Not quite";
    if (threat === "higher") return { title: `${prefix}: a higher card is still out`, detail: `${trump} fell, but ${high} never appeared.` };
    if (threat === "trump") return { title: `${prefix}: a trump is still out`, detail: `${high} fell on the first trick. ${trump} can still beat your lead if its holder is out of the suit.` };
    return { title: `${prefix}: your lead is safe`, detail: `${high} fell on the first trick and ${trump} on the second.` };
  }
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
