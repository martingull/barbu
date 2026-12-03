import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import { euchreStrongWinningMargin, type euchreHandPerformance, type euchreMatchPerformance } from "../../domain/euchreAchievements";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

const challenges: readonly (MatchChallenge & { title: string; detail?: string })[] = [
  { id: "jack-game", profile: "jack", goal: { kind: "match" }, title: "Finish a game against Jack" },
  { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: "Win a game against Jack" },
  { id: "lady-euchre", profile: "dame", goal: { kind: "highlight", key: "euchres" }, title: "Euchre Black Lady's partnership", detail: "Hold their makers to fewer than three tricks." },
  { id: "march", goal: { kind: "highlight", key: "marches" }, title: "Make a march", detail: "Win all five tricks as the makers." },
  { id: "lone", goal: { kind: "highlight", key: "loneHands" }, title: "Win a lone hand", detail: "Call alone yourself and take at least three tricks." },
  { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: "Win a game against Barbu" }
];
export const euchreChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(challenges, records);
export const euchreNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges, before, after);
export function euchrePersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [
    { label: "Games completed", value: record.matches }, { label: "Wins", value: record.wins },
    { label: "Best winning margin", value: record.bestWinningScore === null ? "No win yet" : `${record.bestWinningScore} pts` },
    { label: "Contracts made", value: record.highlights.contracts ?? 0 }, { label: "Opponents euchred", value: record.highlights.euchres ?? 0 },
    { label: "Marches", value: record.highlights.marches ?? 0 }, { label: "Lone hands won", value: record.highlights.loneHands ?? 0 },
    { label: "Lone marches", value: record.highlights.loneMarches ?? 0 }
  ];
}
type Hand = NonNullable<ReturnType<typeof euchreHandPerformance>>;
type Match = NonNullable<ReturnType<typeof euchreMatchPerformance>>;
export function euchreHandAchievements(result: Hand) {
  return { title: "Hand achievements", score: String(result.points), stars: result.stars,
    goals: [
      { label: "Finish the hand", detail: "5 tricks", earned: true },
      { label: "Win the hand", detail: `${result.tricks}/5 tricks`, earned: result.won },
      { label: "Score at least 2 points", detail: `${result.points} pts`, earned: result.points >= 2 }
    ],
    highlights: [
      ...(result.earned.euchres ? [{ label: "Opponents euchred", detail: "2 points" }] : []),
      ...(result.earned.loneMarches ? [{ label: "Lone march", detail: "4 points" }] : result.earned.marches ? [{ label: "March", detail: "5 tricks" }] : []),
      ...(result.earned.loneHands && !result.earned.loneMarches ? [{ label: "Lone hand made", detail: `${result.tricks} tricks` }] : [])
    ] };
}
export function euchreMatchAchievements(result: Match) {
  const score = result.scores.join(" - ");
  return { title: "Match achievements", score, stars: result.stars, goals: [
    { label: "Finish the game", detail: `${result.handCount} ${result.handCount === 1 ? "hand" : "hands"}`, earned: true },
    { label: "Win the game", detail: score, earned: result.won },
    { label: `Win by ${euchreStrongWinningMargin}+ points`, detail: `${result.margin} pts`, earned: result.strong }
  ], highlights: [
    ...Object.entries({ contracts: "Contracts made", euchres: "Opponents euchred", marches: "Marches", loneHands: "Personal lone hands won", loneMarches: "Personal lone marches" })
      .filter(([key]) => result.highlights[key as keyof Match["highlights"]] > 0)
      .map(([key, label]) => ({ label, detail: String(result.highlights[key as keyof Match["highlights"]]) }))
  ] };
}
export function euchreHandReaction(result: Hand) {
  return result.earned.loneMarches ? "A lone march! All five tricks and four points."
    : result.earned.euchres ? "You euchred the makers. Two points for your side."
    : result.earned.marches ? "A clean sweep. Well played."
    : result.won ? "Contract made. Keep going." : "The other side took this hand. Another deal awaits.";
}
export function euchreMilestonePresentation(milestone: MatchMilestone, profile: unknown) {
  if (milestone.kind === "first-place") return { title: "First victory", detail: `Your partnership won its first game against ${opponentProfilePresentation(profile).title}.` };
  if (milestone.kind === "best-score") return { title: "New personal best", detail: `Winning margin ${milestone.score}, up from ${milestone.previous}.` };
  return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous}.` };
}
