import { matchChallengeProgress, newlyCompletedChallenges, type MatchChallenge } from "../../domain/matchChallenges";
import type { OpponentMatchRecords } from "../../domain/matchRecords";

type HeartsChallenge = MatchChallenge & { title: string; detail?: string };

export const heartsMatchChallenges: readonly HeartsChallenge[] = [
  { id: "jack-match", profile: "jack", goal: { kind: "match" }, title: "Finish a match against Jack" },
  { id: "jack-win", profile: "jack", goal: { kind: "win" }, title: "Win a match against Jack" },
  { id: "lady-clean", profile: "dame", goal: { kind: "highlight", key: "cleanHands" }, title: "Play a clean hand against Black Lady", detail: "Score zero penalties in a hand without shooting the moon." },
  { id: "lady-win", profile: "dame", goal: { kind: "win" }, title: "Win a match against Black Lady" },
  { id: "moonshot", goal: { kind: "highlight", key: "moonShots" }, title: "Shoot the moon", detail: "Collect all 26 penalties in a hand against any opponent." },
  { id: "barbu-win", profile: "barbu", goal: { kind: "win" }, title: "Win a match against Barbu" }
];

export const heartsChallengeProgress = (records: OpponentMatchRecords) => matchChallengeProgress(heartsMatchChallenges, records);
export const heartsNewChallenges = (before: OpponentMatchRecords, after: OpponentMatchRecords) => newlyCompletedChallenges(heartsMatchChallenges, before, after);
