import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { MatchMilestone, OpponentMatchRecord, OpponentMatchRecords } from "../../domain/matchRecords";
import type { bridgeBoardPerformance } from "../../domain/bridgeAchievements";
import { formatSignedScore } from "../../presentation/scorePresentation";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

const challenges: readonly (MatchChallenge & { title: string; detail?: string })[] = [
  { id: "jack-board", profile: "jack", goal: { kind: "match" }, title: "Finish a board against Jack" },
  { id: "jack-contract", profile: "jack", goal: { kind: "highlight", key: "contracts" }, title: "Make a contract against Jack" },
  { id: "lady-defense", profile: "dame", goal: { kind: "highlight", key: "defenses" }, title: "Defeat a contract against Black Lady" },
  { id: "game", goal: { kind: "highlight", key: "games" }, title: "Make a game contract" },
  { id: "slam", goal: { kind: "highlight", key: "slams" }, title: "Make a slam" },
  { id: "barbu-success", profile: "barbu", goal: { kind: "win" }, title: "Make or defeat a contract against Barbu" }
];
export const bridgeChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(challenges, records);
export const bridgeNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(challenges, before, after);

export function bridgePersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [
    { label: "Boards played", value: record.matches }, { label: "Successful boards", value: record.wins },
    { label: "Contracts made", value: record.highlights.contracts ?? 0 }, { label: "Contracts defeated", value: record.highlights.defenses ?? 0 },
    { label: "Games made", value: record.highlights.games ?? 0 }, { label: "Slams made", value: record.highlights.slams ?? 0 }
  ];
}

type Board = NonNullable<ReturnType<typeof bridgeBoardPerformance>>;
export function bridgeBoardAchievements(board: Board) {
  return { title: "Board achievements", score: formatSignedScore(board.nsScore), stars: board.stars,
    goals: [
      { label: "Finish the board", detail: "13 tricks", earned: true },
      { label: board.declaring ? "Make the contract" : "Defeat the contract", detail: board.declaring ? `${board.tricks}/${board.target}` : `${13 - board.tricks}/${14 - board.target}`, earned: board.success },
      { label: board.declaring ? "Make game or an overtrick" : "Defeat by two or more", detail: board.game ? "Game made" : !board.success ? "Not yet" : board.declaring ? `${board.margin} over` : `${board.margin + 1} down`, earned: board.strong }
    ],
    highlights: [
      ...(board.slam ? [{ label: "Slam made", detail: `${board.target} tricks` }] : []),
      ...(board.game ? [{ label: "Game made", detail: "Game bonus" }] : []),
      ...(board.overtrick ? [{ label: "Overtricks", detail: String(board.margin) }] : []),
      ...(board.defeated ? [{ label: "Contract defeated", detail: `${board.margin + 1} down` }] : [])
    ] };
}

export function bridgeBoardReaction(board: Board) {
  return board.slam ? "A slam made. Well played."
    : board.game ? "Game made. A fine board."
    : board.contractMade ? "Contract made. Keep building those tricks."
    : board.defeated ? "The defense did its job. Contract defeated!"
    : "A difficult board. Review the auction and card choices before the next deal.";
}

export function bridgeMilestonePresentation(milestone: MatchMilestone, profile: unknown) {
  return milestone.kind === "first-place"
    ? { title: "First successful board", detail: `You made or defeated a contract against ${opponentProfilePresentation(profile).title}.` }
    : { title: "New best rating", detail: `${milestone.kind === "best-score" ? milestone.score : milestone.stars} stars, up from ${milestone.previous}.` };
}
