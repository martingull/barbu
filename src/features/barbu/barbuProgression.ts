import type { barbuContractPerformance, barbuMatchPerformance } from "../../domain/barbuAchievements";
import { contractScoreMeta } from "../../domain/contractScoring";
import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import { formatOrdinal, formatSignedScore } from "../../presentation/scorePresentation";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

const challenges: readonly (MatchChallenge & { title: string; detail?: string })[] = [
  { id: "jack-match", profile: "jack", goal: { kind: "match" }, title: "Finish a match against Jack" },
  { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: "Win a match against Jack" },
  { id: "clean", goal: { kind: "highlight", key: "cleanContracts" }, title: "Finish an avoidance contract without penalties" },
  { id: "domino", goal: { kind: "highlight", key: "dominoFirst" }, title: "Finish first in Domino" },
  { id: "lady-win", profile: "dame", goal: { kind: "win" }, title: "Win a match against Black Lady" },
  { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: "Win a match against Barbu" }
];
export const barbuChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(challenges, records);
export const barbuNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges, before, after);
const labels = { cleanContracts: "Penalty-free contracts", noTricks: "No Tricks: zero tricks", trumpFive: "Hearts Trumps: 5+ tricks", dominoFirst: "Domino first finishes" };
type Hand = ReturnType<typeof barbuContractPerformance>;
type Match = NonNullable<ReturnType<typeof barbuMatchPerformance>>;
function highlightRows(counts: Hand["highlights"]) {
  return (Object.keys(labels) as (keyof typeof labels)[]).filter(key => counts[key] > 0).map(key => ({ label: labels[key], detail: String(counts[key]) }));
}
export function barbuPersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [{ label: "Sessions completed", value: record.matches }, { label: "First-place finishes", value: record.wins },
    { label: "Best winning score", value: record.bestWinningScore === null ? "No win yet" : formatSignedScore(record.bestWinningScore) },
    ...Object.entries(labels).map(([key, label]) => ({ label, value: record.highlights[key] ?? 0 }))];
}
export function barbuContractAchievements(result: Hand) {
  const meta = contractScoreMeta(result.contract);
  const goals = meta.kind === "avoidance" ? [`Take at most ${Math.floor(meta.totalValue / 4)} penalty points`, "Avoid every penalty"]
    : result.contract === "Hearts Trumps" ? ["Win at least four tricks", "Win at least five tricks"] : ["Finish first or second", "Finish first"];
  return { title: "Hand achievements", score: `${result.score} pts`, stars: result.stars, goals: [
    { label: "Finish the contract", detail: "Complete", earned: true },
    { label: goals[0], detail: `${result.score} pts`, earned: result.good },
    { label: goals[1], detail: `${result.score} pts`, earned: result.strong }
  ], highlights: highlightRows(result.highlights) };
}
export function barbuMatchAchievements(result: Match) {
  return { title: "Match achievements", score: formatSignedScore(result.score), stars: result.stars, goals: [
    { label: "Finish all seven contracts", detail: "Complete", earned: true },
    { label: "Finish in the top two", detail: formatOrdinal(result.place), earned: result.place <= 2 },
    { label: "Finish in first place", detail: formatOrdinal(result.place), earned: result.won }
  ], highlights: highlightRows(result.highlights) };
}
export function barbuMilestonePresentation(milestone: MatchMilestone, profile: unknown) {
  if (milestone.kind === "first-place") return { title: "First victory", detail: `You finished first against ${opponentProfilePresentation(profile).title}.` };
  if (milestone.kind === "best-score") return { title: "New personal best", detail: `Score ${formatSignedScore(milestone.score)}, up from ${formatSignedScore(milestone.previous)}.` };
  return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous}.` };
}
