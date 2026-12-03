import { spadesStrongWinningMargin, type spadesHandPerformance, type spadesMatchPerformance } from "../../domain/spadesAchievements";
import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
import { formatSignedScore } from "../../presentation/scorePresentation";

type SpadesChallenge = MatchChallenge & { title: string; detail?: string };
const challenges: readonly SpadesChallenge[] = [
  { id: "jack-match", profile: "jack", goal: { kind: "match" }, title: "Finish a match against Jack" },
  { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: "Win a match against Jack" },
  { id: "lady-exact", profile: "dame", goal: { kind: "highlight", key: "exactHands" }, title: "Make an exact bid against Black Lady", detail: "Your partnership makes its bid and any nils without taking bags." },
  { id: "lady-win", profile: "dame", goal: { kind: "win" }, title: "Win a match against Black Lady" },
  { id: "nil", goal: { kind: "highlight", key: "nils" }, title: "Make a nil bid", detail: "Bid nil yourself and take no tricks." },
  { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: "Win a match against Barbu" }
];
export const spadesChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(challenges, records);
export const spadesNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges, before, after);

export function spadesPersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [
    { label: "Matches completed", value: record.matches }, { label: "Wins", value: record.wins },
    { label: "Best winning margin", value: record.bestWinningScore === null ? "No win yet" : `${record.bestWinningScore} pts` },
    { label: "Contracts made", value: record.highlights.contractHands ?? 0 },
    { label: "Exact bids", value: record.highlights.exactHands ?? 0 },
    { label: "Successful nils", value: record.highlights.nils ?? 0 },
    { label: "Opponents set", value: record.highlights.sets ?? 0 }
  ];
}

export function spadesHandAchievements(result: NonNullable<ReturnType<typeof spadesHandPerformance>>) {
  return { title: "Hand achievements", score: formatSignedScore(result.points), stars: result.stars,
    goals: [
      { label: "Finish the hand", detail: "13 played", earned: true },
      { label: "Make your side's bid and nils", detail: `${result.books}/${result.bid} books`, earned: result.contractMade },
      { label: "Make the exact bid", detail: `${result.bags} bags`, earned: result.exact }
    ], highlights: [
      ...(result.exact ? [{ label: "Exact bid", detail: "0 bags" }] : []),
      ...(result.nil ? [{ label: "Nil made", detail: "0 tricks" }] : []),
      ...(result.setOpponents ? [{ label: "Set the opponents", detail: "Bid missed" }] : [])
    ] };
}

export function spadesMatchAchievements(result: NonNullable<ReturnType<typeof spadesMatchPerformance>>) {
  const score = `${result.scores.playerSide} - ${result.scores.opponentSide}`;
  return { title: "Match achievements", score, stars: result.stars,
    goals: [
      { label: "Finish the match", detail: `${result.handCount} ${result.handCount === 1 ? "hand" : "hands"}`, earned: true },
      { label: "Win the match", detail: score, earned: result.won },
      { label: `Win by ${spadesStrongWinningMargin}+ points`, detail: `${result.margin} pts`, earned: result.strongWin }
    ], highlights: [
      ...(result.contractHands ? [{ label: "Contracts made", detail: String(result.contractHands) }] : []),
      ...(result.exactHands ? [{ label: "Exact bids", detail: String(result.exactHands) }] : []),
      ...(result.nils ? [{ label: "Successful nils", detail: String(result.nils) }] : []),
      ...(result.sets ? [{ label: "Opponents set", detail: String(result.sets) }] : [])
    ] };
}

export function spadesMilestonePresentation(milestone: MatchMilestone, profile: unknown) {
  const name = opponentProfilePresentation(profile).title;
  if (milestone.kind === "first-place") return { title: "First victory", detail: `Your partnership won its first match against ${name}.` };
  if (milestone.kind === "best-score") return { title: "New personal best", detail: `Winning margin ${milestone.score}, up from ${milestone.previous}.` };
  return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous}.` };
}
