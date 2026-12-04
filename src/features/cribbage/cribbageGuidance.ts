import { cribbageCards, cribbageName, cribbageScoreParts, cribbageSuggestion, type CribbageSession } from "../../domain/cribbage";
import { cribbageDiscardLearning, cribbageDiscardAlternative, cribbageLearningPosition, cribbageLearningRecommendation, cribbagePegLearning, cribbagePegAlternative,
  type CribbageGuidedMoment, type CribbageGuidedSession } from "../../domain/cribbageLearning";
import { formatCardLabel } from "../../presentation/cardDisplay";

const labels = (ids: readonly string[]) => cribbageCards(ids).map(formatCardLabel).join(" + ");
function discardComparison(choice: NonNullable<ReturnType<typeof cribbageDiscardLearning>>, alternative: NonNullable<ReturnType<typeof cribbageDiscardLearning>>) {
  return `Discarding ${labels(alternative.discarded)} instead would keep a hand averaging ${alternative.mean.toFixed(2)} rather than ${choice.mean.toFixed(2)} points across possible starters. This ignores crib and pegging points.`;
}
function pegComparison(choice: NonNullable<ReturnType<typeof cribbagePegLearning>>, alternative: NonNullable<ReturnType<typeof cribbagePegLearning>>) {
  return `${labels([alternative.card])} is also legal and earns ${alternative.points} immediate combination points at count ${alternative.after}, rather than ${choice.points}. Go and later points may differ.`;
}
export function cribbageMoveReview(moment: CribbageGuidedMoment) {
  if (moment.kind === "discard") return { result: `You kept ${labels(moment.choice.kept)}.`,
    explanation: `${labels(moment.choice.discarded)} went to ${moment.choice.ownCrib ? "your" : "your opponent's"} crib. Your four kept cards will be counted with the starter after pegging, even after you play them. The other two crib cards were unknown when you chose.`,
    comparison: moment.alternative ? discardComparison(moment.choice, moment.alternative) : "" };
  const choice = moment.choice;
  return { result: `${labels([choice.card])}: ${choice.before} + ${choice.value} = ${choice.after}. You earned ${moment.earned} point${moment.earned === 1 ? "" : "s"}.`,
    explanation: `${moment.reasons.length ? `Scoring: ${moment.reasons.join(", ")}.` : "No fifteen, 31, pair or run was made."} ${choice.after === 31 ? "31 earns two, without another go point; the count resets." : moment.earned > choice.points ? "Go or last card adds one; the count resets." : "The running count is not your score."} The cards still held by your opponent remain unknown.`,
    comparison: moment.alternative ? pegComparison(choice, moment.alternative) : "" };
}

export function cribbageGuidance(session: CribbageSession, selectedId = "", discards: readonly string[] = [], moment: CribbageGuidedMoment | null = null) {
  if (moment) {
    const review = cribbageMoveReview(moment);
    return { result: review.result, explanation: `${review.explanation} ${review.comparison}` };
  }
  const row = session.review?.rows[session.review.index];
  if (row) return { result: `${cribbageName(session, row.seat)} counts ${row.label.toLowerCase()}: ${row.count.total} points.`,
    explanation: `${cribbageScoreParts(row.count)}. The starter is shared, not a fifth card played in pegging. Count non-dealer first, then dealer, then dealer's crib. Each score is added once; stop immediately at 121.` };
  const position = cribbageLearningPosition(session);
  if (position.phase === "over") return { result: "The game ends immediately at 121.", explanation: "Later hands or crib scores cannot catch up after the finish." };
  if (position.phase === "crib") {
    const selection = cribbageDiscardLearning(position, discards);
    if (selection) {
      const alternative = cribbageDiscardAlternative(position, discards);
      return { result: `Keep ${labels(selection.kept)}; send ${labels(selection.discarded)} to ${selection.ownCrib ? "your" : "Barbu's"} crib.`,
        explanation: `Across possible starters, your kept hand counts ${selection.minimum} to ${selection.maximum} points, averaging ${selection.mean.toFixed(2)}. This is not a prediction. ${alternative ? discardComparison(selection, alternative) : "The crib and pegging are separate."}` };
    }
    const suggested = labels(cribbageSuggestion(session));
    return { result: `Choose two cards for ${position.ownCrib ? "your" : "Barbu's"} crib; keep four.`,
      explanation: `Suggested discard: ${suggested}. ${discards.length === 1 ? `${labels(discards)} is selected; choose one more. ` : ""}Both players contribute two cards; the dealer scores the four-card crib. The starter is still unknown. This is advice, not a forced choice.` };
  }
  const selection = cribbagePegLearning(position, selectedId);
  const alternative = selection ? cribbagePegAlternative(position, selectedId) : undefined;
  return selection ? { result: `${labels([selection.card])}: ${selection.before} + ${selection.value} = ${selection.after}. This makes ${selection.points} combination point${selection.points === 1 ? "" : "s"}.`,
    explanation: `${selection.reasons.length ? `Scoring: ${selection.reasons.join(", ")}.` : "No fifteen, 31, pair or run is made."} ${selection.after === 31 ? "31 earns two and resets the count, without another last-card point." : alternative ? pegComparison(selection, alternative) : "The count stays here unless go or the last card ends it. Any extra go/last-card point is shown after playing, not assumed from hidden cards."}` }
    : { result: `The count is ${position.count}. Add a card without exceeding 31. An ace adds 1; a jack, queen or king adds 10. Other cards add their number.`,
      explanation: `Suggested: ${labels(cribbageSuggestion(session))}. Suits do not matter. Bringing the count to 15 or 31 earns two points, separate from the count itself. Matching ranks and consecutive runs can also score.` };
}

export function cribbageGuidedRecommendation(state: Pick<CribbageGuidedSession, "moments">) {
  const action = cribbageLearningRecommendation(state);
  const summaries = { "peg-choice": "A legal alternative would earn more immediate combination points. Practise comparing cards without assuming what your opponent holds.",
    "keep-choice": "Another discard leaves a higher average kept-hand count across possible starters. Compare this potential separately from crib ownership and pegging.",
    go: "This deal included go, last card or 31. Practise when the count resets and why 31 gets no extra point.",
    pegging: "You made a pegging combination. Practise keeping the running count separate from points earned.",
    discard: "You contributed to your opponent's crib. Practise balancing four useful kept cards against the dealer's extra hand.",
    hand: "Connect your four kept cards and the starter to the counted combinations, separate from pegging." };
  return { action, summary: summaries[action] };
}

export function cribbageGuidedRecap(state: Pick<CribbageGuidedSession, "moments">) {
  const discard = state.moments.find(moment => moment.kind === "discard");
  const peg = state.moments.filter(moment => moment.kind === "peg").sort((a, b) =>
    (b.alternative ? b.alternative.points - b.choice.points : 0) - (a.alternative ? a.alternative.points - a.choice.points : 0) || b.earned - a.earned)[0];
  return [discard, peg].flatMap(moment => moment ? [{ title: moment.kind === "discard" ? "Your kept hand" : "A pegging decision", ...cribbageMoveReview(moment),
    cards: cribbageCards(moment.kind === "discard" ? moment.choice.kept : [...moment.run, moment.choice.card]) }] : []);
}
