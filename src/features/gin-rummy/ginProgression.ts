import { ginStrongWinningMargin, type ginHandPerformance, type ginMatchPerformance } from "../../domain/ginAchievements";
import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

type GinChallenge = MatchChallenge & { title: string; detail?: string };
const challenges: readonly GinChallenge[] = [
  { id: "jack-match", profile: "jack", goal: { kind: "match" }, title: "Finish a game against Jack" },
  { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: "Win a game against Jack" },
  { id: "lady-gin", profile: "dame", goal: { kind: "highlight", key: "ginHands" }, title: "Go gin against Black Lady", detail: "Finish a hand with no deadwood and score the gin bonus." },
  { id: "lady-win", profile: "dame", goal: { kind: "win" }, title: "Win a game against Black Lady" },
  { id: "undercut", goal: { kind: "highlight", key: "undercuts" }, title: "Undercut an opponent", detail: "After their knock, tie or beat their deadwood after layoffs." },
  { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: "Win a game against Barbu" }
];
export const ginChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(challenges, records);
export const ginNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges, before, after);

export function ginPersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [
    { label: "Games completed", value: record.matches }, { label: "Wins", value: record.wins },
    { label: "Best hand-point margin", value: record.bestWinningScore === null ? "No win yet" : `${record.bestWinningScore} pts` },
    { label: "Gin hands", value: record.highlights.ginHands ?? 0 },
    { label: "Successful knocks", value: record.highlights.knockWins ?? 0 },
    { label: "Undercuts", value: record.highlights.undercuts ?? 0 },
    { label: "Shutouts", value: record.highlights.shutouts ?? 0 }
  ];
}

export function ginHandAchievements(result: NonNullable<ReturnType<typeof ginHandPerformance>>) {
  const bonus = result.gin || result.undercut;
  return { title: "Hand achievements", score: `${result.points} pts`, stars: result.stars,
    goals: [
      { label: "Finish the hand", detail: `${result.deadwood} deadwood`, earned: true },
      { label: "Win the hand", detail: `${result.points} pts`, earned: result.won },
      { label: "Go gin or undercut", detail: result.gin ? "Gin" : result.undercut ? "Undercut" : "No bonus", earned: bonus }
    ], highlights: result.gin ? [{ label: "Gin", detail: "0 deadwood" }] : result.undercut ? [{ label: "Undercut", detail: `${result.points} pts` }] : [] };
}

export function ginMatchAchievements(result: NonNullable<ReturnType<typeof ginMatchPerformance>>) {
  const score = `${result.scores[0]} - ${result.scores[1]}`;
  const handScore = `${result.handPoints[0]} - ${result.handPoints[1]}`;
  return { title: "Match achievements", score, stars: result.stars,
    goals: [
      { label: "Finish the game", detail: `${result.handCount} ${result.handCount === 1 ? "hand" : "hands"}`, earned: true },
      { label: "Win the game", detail: handScore, earned: result.won },
      { label: `Win by ${ginStrongWinningMargin}+ hand points`, detail: `${result.margin} pts`, earned: result.strongWin }
    ], highlights: [
      ...(result.shutout ? [{ label: "Shutout", detail: handScore }] : []),
      ...(result.highlights.ginHands ? [{ label: "Gin hands", detail: String(result.highlights.ginHands) }] : []),
      ...(result.highlights.knockWins ? [{ label: "Successful knocks", detail: String(result.highlights.knockWins) }] : []),
      ...(result.highlights.undercuts ? [{ label: "Undercuts", detail: String(result.highlights.undercuts) }] : [])
    ] };
}

export function ginMilestonePresentation(milestone: MatchMilestone, profile: unknown) {
  const name = opponentProfilePresentation(profile).title;
  if (milestone.kind === "first-place") return { title: "First victory", detail: `You won your first game against ${name}.` };
  if (milestone.kind === "best-score") return { title: "New personal best", detail: `Hand-point margin ${milestone.score}, up from ${milestone.previous}.` };
  return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous}.` };
}
