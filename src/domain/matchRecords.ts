import { opponentProfiles, type OpponentProfile } from "./opponentProfiles";

export type CompletedMatchRecord = {
  id: string;
  profile: OpponentProfile;
  stars: number;
  score: number;
  won: boolean;
  highlights: Record<string, number>;
};

export type OpponentMatchRecord = {
  matches: number;
  wins: number;
  bestStars: number;
  bestWinningScore: number | null;
  highlights: Record<string, number>;
};
export type OpponentMatchRecords = Record<OpponentProfile, OpponentMatchRecord>;

export type MatchMilestone =
  | { kind: "first-place" }
  | { kind: "best-score"; previous: number; score: number }
  | { kind: "best-stars"; previous: number; stars: number };

export function matchMilestone(matches: readonly CompletedMatchRecord[], match: CompletedMatchRecord, scoreOrder: "low" | "high"): MatchMilestone | null {
  if (matches.some(previous => previous.id === match.id)) return null;
  const prior = opponentMatchRecords(matches, scoreOrder)[match.profile];
  if (match.won && !prior.wins) return { kind: "first-place" };
  const previousScore = prior.bestWinningScore;
  if (match.won && previousScore !== null && (scoreOrder === "low" ? match.score < previousScore : match.score > previousScore)) {
    return { kind: "best-score", previous: previousScore, score: match.score };
  }
  if (prior.matches && match.stars > prior.bestStars) return { kind: "best-stars", previous: prior.bestStars, stars: match.stars };
  return null;
}

export function opponentMatchRecords(matches: readonly CompletedMatchRecord[], scoreOrder: "low" | "high") {
  const empty = (): OpponentMatchRecord => ({ matches: 0, wins: 0, bestStars: 0, bestWinningScore: null, highlights: {} });
  const records = Object.fromEntries(opponentProfiles.map(profile => [profile, empty()])) as OpponentMatchRecords;
  for (const match of matches) {
    const result = records[match.profile];
    result.matches++;
    result.bestStars = Math.max(result.bestStars, match.stars);
    if (match.won) {
      result.wins++;
      result.bestWinningScore = result.bestWinningScore === null ? match.score
        : scoreOrder === "low" ? Math.min(result.bestWinningScore, match.score) : Math.max(result.bestWinningScore, match.score);
    }
    for (const [key, count] of Object.entries(match.highlights)) {
      result.highlights[key] = (Object.prototype.hasOwnProperty.call(result.highlights, key) ? result.highlights[key] : 0) + count;
    }
  }
  return records;
}
