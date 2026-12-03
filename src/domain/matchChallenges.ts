import type { OpponentMatchRecords } from "./matchRecords";
import { opponentProfiles, type OpponentProfile } from "./opponentProfiles";

export type MatchChallenge = {
  id: string;
  profile?: OpponentProfile;
  goal: { kind: "match" } | { kind: "win" } | { kind: "highlight"; key: string };
};

export function isMatchChallengeComplete(challenge: MatchChallenge, records: OpponentMatchRecords) {
  const profiles = challenge.profile ? [challenge.profile] : opponentProfiles;
  const goal = challenge.goal;
  return profiles.some(profile => {
    const record = records[profile];
    return goal.kind === "match" ? record.matches > 0 : goal.kind === "win" ? record.wins > 0
      : (record.highlights[goal.key] ?? 0) > 0;
  });
}

export function matchChallengeProgress<T extends MatchChallenge>(challenges: readonly T[], records: OpponentMatchRecords) {
  const items = challenges.map(challenge => ({ ...challenge, complete: isMatchChallengeComplete(challenge, records) }));
  return { items, completed: items.filter(challenge => challenge.complete).length, total: items.length };
}

export function newlyCompletedChallenges<T extends MatchChallenge>(challenges: readonly T[], before: OpponentMatchRecords, after: OpponentMatchRecords) {
  return challenges.filter(challenge => !isMatchChallengeComplete(challenge, before) && isMatchChallengeComplete(challenge, after));
}
