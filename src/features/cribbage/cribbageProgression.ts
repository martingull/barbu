import type { cribbageDealPerformance, cribbageMatchPerformance } from "../../domain/cribbageAchievements";
import type { CribbageHighlights } from "../../domain/cribbage";
import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

const challenges: readonly (MatchChallenge & { title: string; detail?: string })[] = [
  { id: "jack-match", profile: "jack", goal: { kind: "match" }, title: "Finish a match against Jack" },
  { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: "Win a match against Jack" },
  { id: "thirty-one", goal: { kind: "highlight", key: "thirtyOnes" }, title: "Peg exactly 31" },
  { id: "high-hand", goal: { kind: "highlight", key: "highHands" }, title: "Count a hand worth 12 or more points" },
  { id: "lady-win", profile: "dame", goal: { kind: "win" }, title: "Win a match against Black Lady" },
  { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: "Win a match against Barbu" }
];
export const cribbageChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(challenges, records);
export const cribbageNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges, before, after);
const labels = { fifteens: "Fifteens pegged", thirtyOnes: "Thirty-ones pegged", bigPegs: "Pegging plays worth 4+ points", highHands: "Hands counted for 12+ points" } as const;
function highlights(counts: CribbageHighlights) {
  return (Object.keys(labels) as (keyof CribbageHighlights)[]).filter(key => counts[key] > 0).map(key => ({ label: labels[key], detail: String(counts[key]) }));
}
export function cribbagePersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [{ label: "Matches completed", value: record.matches }, { label: "Wins", value: record.wins },
    { label: "Best winning margin", value: record.bestWinningScore === null ? "No win yet" : `${record.bestWinningScore} pts` },
    ...Object.entries(labels).map(([key, label]) => ({ label, value: record.highlights[key] ?? 0 }))];
}
export function cribbageDealAchievements(result: NonNullable<ReturnType<typeof cribbageDealPerformance>>) {
  return { title: "Hand achievements", score: `${result.points[0]} pts`, stars: result.stars, goals: [
    { label: "Finish the deal", detail: "Complete", earned: true },
    { label: "Outscore your opponent", detail: `${result.margin} pts`, earned: result.won },
    { label: "Win the deal by 10+ points", detail: `${result.margin} pts`, earned: result.strong }
  ], highlights: highlights(result.highlights) };
}
export function cribbageMatchAchievements(result: NonNullable<ReturnType<typeof cribbageMatchPerformance>>) {
  return { title: "Match achievements", score: result.scores.join(" - "), stars: result.stars, goals: [
    { label: "Finish the match", detail: "Complete", earned: true },
    { label: "Reach 121 first", detail: result.scores.join(" - "), earned: result.won },
    { label: "Win before your opponent reaches 91", detail: `${result.scores[1]} opponent points`, earned: result.strong }
  ], highlights: highlights(result.highlights) };
}
export function cribbageMilestonePresentation(milestone: MatchMilestone, profile: unknown) {
  if (milestone.kind === "first-place") return { title: "First victory", detail: `You won your first match against ${opponentProfilePresentation(profile).title}.` };
  if (milestone.kind === "best-score") return { title: "New personal best", detail: `Winning margin ${milestone.score}, up from ${milestone.previous}.` };
  return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous}.` };
}
