import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import { beloteStrongCardPoints, beloteStrongWinningMargin, type beloteHandPerformance, type beloteMatchPerformance } from "../../domain/beloteAchievements";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

const challenges: readonly (MatchChallenge & { title: string; detail?: string })[] = [
  { id: "jack-game", profile: "jack", goal: { kind: "match" }, title: "Finish a game against Jack" },
  { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: "Win a game against Jack" },
  { id: "lady-set", profile: "dame", goal: { kind: "highlight", key: "sets" }, title: "Set Black Lady's partnership", detail: "Defeat the opponents' contract." },
  { id: "capot", goal: { kind: "highlight", key: "capots" }, title: "Make a capot", detail: "Win all eight tricks with your partner." },
  { id: "belote", goal: { kind: "highlight", key: "belotes" }, title: "Announce Belote and Rebelote", detail: "Play both the king and queen of trump from your own hand." },
  { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: "Win a game against Barbu" }
];
export const beloteChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(challenges, records);
export const beloteNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges, before, after);
export function belotePersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [
    { label: "Games completed", value: record.matches }, { label: "Wins", value: record.wins },
    { label: "Best winning margin", value: record.bestWinningScore === null ? "No win yet" : `${record.bestWinningScore} pts` },
    { label: "Contracts made", value: record.highlights.contracts ?? 0 }, { label: "Opponents set", value: record.highlights.sets ?? 0 },
    { label: "Capots", value: record.highlights.capots ?? 0 }, { label: "Personal Belote pairs", value: record.highlights.belotes ?? 0 }
  ];
}
type Hand = NonNullable<ReturnType<typeof beloteHandPerformance>>;
type Match = NonNullable<ReturnType<typeof beloteMatchPerformance>>;
export function beloteHandAchievements(result: Hand) {
  return { title: "Hand achievements", score: String(result.points), stars: result.stars,
    goals: [
      { label: "Finish the deal", detail: "8 tricks", earned: true },
      { label: "Make or defeat the contract", detail: result.won ? "Success" : result.tied ? "Litige" : "Missed", earned: result.won },
      { label: `Capture ${beloteStrongCardPoints}+ card points or capot`, detail: result.earned.capots ? "Capot" : `${result.cardPoints} pts`, earned: result.strong }
    ],
    highlights: [
      ...(result.earned.capots ? [{ label: "Capot", detail: "8 tricks" }] : []),
      ...(result.earned.sets ? [{ label: "Opponents set", detail: "Contract defeated" }] : []),
      ...(result.earned.belotes ? [{ label: "Belote and Rebelote", detail: "20 points" }] : [])
    ] };
}
export function beloteMatchAchievements(result: Match) {
  const score = result.scores.join(" - ");
  const labels = { contracts: "Contracts made", sets: "Opponents set", capots: "Capots", belotes: "Personal Belote pairs" } as const;
  return { title: "Match achievements", score, stars: result.stars, goals: [
    { label: "Finish the game", detail: `${result.handCount} ${result.handCount === 1 ? "deal" : "deals"}`, earned: true },
    { label: "Win the game", detail: score, earned: result.won },
    { label: `Win by ${beloteStrongWinningMargin}+ points`, detail: `${result.margin} pts`, earned: result.strong }
  ], highlights: (Object.keys(labels) as (keyof typeof labels)[]).filter(key => result.highlights[key] > 0)
    .map(key => ({ label: labels[key], detail: String(result.highlights[key]) })) };
}
export function beloteHandReaction(result: Hand) {
  return result.earned.capots ? "Capot! Your partnership took all eight tricks."
    : result.earned.sets ? "The opponents' contract is defeated."
    : result.won ? "Contract made. Well played."
    : result.tied ? "Litige. There are points waiting in the next decided deal." : "The other side took this deal. Make the next one count.";
}
export function beloteMilestonePresentation(milestone: MatchMilestone, profile: unknown) {
  if (milestone.kind === "first-place") return { title: "First victory", detail: `Your partnership won its first game against ${opponentProfilePresentation(profile).title}.` };
  if (milestone.kind === "best-score") return { title: "New personal best", detail: `Winning margin ${milestone.score}, up from ${milestone.previous}.` };
  return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous}.` };
}
