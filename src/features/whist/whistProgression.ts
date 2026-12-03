import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import type { whistHandPerformance, whistMatchPerformance } from "../../domain/whistAchievements";
import type { WhistSessionMode } from "../../domain/whistScoring";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

type WhistChallenge = MatchChallenge & { title: string; detail?: string };
function challenges(mode: WhistSessionMode): WhistChallenge[] {
  const scope = mode === "rubber" ? "rubber" : "game";
  return [
    { id: "jack-match", profile: "jack", goal: { kind: "match" }, title: `Finish a ${scope} against Jack` },
    { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: `Win a ${scope} against Jack` },
    { id: "lady-strong", profile: "dame", goal: { kind: "highlight", key: "strongHands" }, title: "Win 9+ tricks against Black Lady", detail: "Your partnership takes at least nine tricks in one hand." },
    { id: "lady-win", profile: "dame", goal: { kind: "win" }, title: `Win a ${scope} against Black Lady` },
    { id: "shutout", goal: { kind: "highlight", key: "shutouts" }, title: `Win a ${scope} without losing ${mode === "rubber" ? "a game" : "a point"}` },
    { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: `Win a ${scope} against Barbu` }
  ];
}
export const whistChallengeProgress = (mode: WhistSessionMode, records: OpponentMatchRecords) => matchChallengeProgress(challenges(mode), records);
export const whistNewChallenges = (mode: WhistSessionMode, before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges(mode), before, after);

export function whistPersonalRecords(record: OpponentMatchRecord, mode: WhistSessionMode) {
  if (!record.matches) return [];
  return [
    { label: mode === "rubber" ? "Rubbers completed" : "Games completed", value: record.matches },
    { label: "Wins", value: record.wins },
    { label: "Best winning margin", value: record.bestWinningScore === null ? "No win yet" : `${record.bestWinningScore} ${mode === "rubber" ? "games" : "pts"}` },
    { label: "Nine-trick hands", value: record.highlights.strongHands ?? 0 },
    { label: "All 13 tricks", value: record.highlights.sweeps ?? 0 },
    { label: "Shutouts", value: record.highlights.shutouts ?? 0 }
  ];
}

export function whistHandAchievements(result: NonNullable<ReturnType<typeof whistHandPerformance>>) {
  return { title: "Hand achievements", score: `${result.tricks} tricks`, stars: result.stars,
    goals: [
      { label: "Finish the hand", detail: "13 played", earned: true },
      { label: "Win at least 7 tricks", detail: `${result.tricks} tricks`, earned: result.won },
      { label: "Win at least 9 tricks", detail: `${result.tricks} tricks`, earned: result.strong }
    ], highlights: result.sweep ? [{ label: "Clean sweep", detail: "13 tricks", description: "Your partnership took every trick" }] : [] };
}

export function whistMatchAchievements(result: NonNullable<ReturnType<typeof whistMatchPerformance>>) {
  const scope = result.rubber ? "rubber" : "game";
  const score = `${result.scores.playerSide} - ${result.scores.opponentSide}`;
  return { title: "Match achievements", score, stars: result.stars,
    goals: [
      { label: `Finish the ${scope}`, detail: `${result.handCount} ${result.handCount === 1 ? "hand" : "hands"}`, earned: true },
      { label: `Win the ${scope}`, detail: score, earned: result.won },
      { label: result.rubber ? "Win both games" : "Win without conceding a point", detail: score, earned: result.shutout }
    ], highlights: [
      ...(result.shutout ? [{ label: "Shutout", detail: score }] : []),
      ...(result.strongHands ? [{ label: "Nine-trick hands", detail: String(result.strongHands) }] : []),
      ...(result.sweeps ? [{ label: "Clean sweeps", detail: String(result.sweeps) }] : [])
    ] };
}

export function whistMilestonePresentation(milestone: MatchMilestone, profile: unknown, mode: WhistSessionMode) {
  const difficulty = opponentProfilePresentation(profile).difficulty;
  const scope = mode === "rubber" ? "rubber" : "game";
  if (milestone.kind === "first-place") return { title: "First victory", detail: `Your partnership won its first ${scope} on ${difficulty}.` };
  if (milestone.kind === "best-score") return { title: "New personal best", detail: `Winning margin ${milestone.score}, up from ${milestone.previous}.` };
  return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous}.` };
}
