import { canastaStrongWinningMargin, type canastaHandPerformance, type canastaMatchPerformance } from "../../domain/canastaAchievements";
import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

const challenges: readonly (MatchChallenge & { title: string; detail?: string })[] = [
  { id: "jack-match", profile: "jack", goal: { kind: "match" }, title: "Finish a match against Jack" },
  { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: "Win a match against Jack" },
  { id: "natural", goal: { kind: "highlight", key: "naturalCanastas" }, title: "Make a natural canasta", detail: "Complete seven matching natural cards with your partner." },
  { id: "go-out", profile: "dame", goal: { kind: "highlight", key: "goOuts" }, title: "Go out against Black Lady", detail: "Your partnership goes out with two completed canastas." },
  { id: "lady-win", profile: "dame", goal: { kind: "win" }, title: "Win a match against Black Lady" },
  { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: "Win a match against Barbu" }
];
export const canastaChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(challenges, records);
export const canastaNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges, before, after);
const labels = { canastas: "Canastas", naturalCanastas: "Natural canastas", goOuts: "Partnership go-outs", specialHands: "Special hands", cleanHands: "Hands without danger penalties" } as const;
type Hand = NonNullable<ReturnType<typeof canastaHandPerformance>>;
type Match = NonNullable<ReturnType<typeof canastaMatchPerformance>>;
function highlights(counts: Hand["earned"]) {
  return (Object.keys(labels) as (keyof typeof labels)[]).filter(key => counts[key] > 0).map(key => ({ label: labels[key], detail: String(counts[key]) }));
}
export function canastaPersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [{ label: "Matches completed", value: record.matches }, { label: "Wins", value: record.wins },
    { label: "Best winning margin", value: record.bestWinningScore === null ? "No win yet" : `${record.bestWinningScore} pts` },
    ...Object.entries(labels).map(([key, label]) => ({ label, value: record.highlights[key] ?? 0 }))];
}
export function canastaHandAchievements(result: Hand) {
  return { title: "Hand achievements", score: `${result.points} pts`, stars: result.stars, goals: [
    { label: "Finish the hand", detail: "Complete", earned: true },
    { label: "Outscore the other partnership", detail: `${result.margin} pts`, earned: result.won },
    { label: "Win with two canastas or a special hand, without danger penalties", detail: result.earned.specialHands ? "Special hand" : `${result.earned.canastas} canastas`, earned: result.strong }
  ], highlights: highlights(result.earned) };
}
export function canastaMatchAchievements(result: Match) {
  const score = result.scores.join(" - ");
  return { title: "Match achievements", score, stars: result.stars, goals: [
    { label: "Finish the match", detail: `${result.handCount} ${result.handCount === 1 ? "hand" : "hands"}`, earned: true },
    { label: "Win the match", detail: score, earned: result.won },
    { label: `Win by ${canastaStrongWinningMargin}+ points`, detail: `${result.margin} pts`, earned: result.strong }
  ], highlights: highlights(result.highlights) };
}
export function canastaHandReaction(result: Hand) {
  return result.earned.specialHands ? "A special hand! Well spotted."
    : result.strong ? "A strong hand without danger penalties. Well played."
    : result.won ? "Your partnership won this hand."
    : result.margin === 0 ? "An even hand." : "The other partnership scored more. Make the next hand count.";
}
export function canastaMilestonePresentation(milestone: MatchMilestone, profile: unknown) {
  if (milestone.kind === "first-place") return { title: "First victory", detail: `Your partnership won its first match against ${opponentProfilePresentation(profile).title}.` };
  if (milestone.kind === "best-score") return { title: "New personal best", detail: `Winning margin ${milestone.score}, up from ${milestone.previous}.` };
  return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous}.` };
}
