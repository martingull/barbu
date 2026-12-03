import { derived, get, writable } from "svelte/store";
import { matchMilestone, opponentMatchRecords, type CompletedMatchRecord, type MatchMilestone, type OpponentMatchRecords } from "../domain/matchRecords";
import { createMatchRecordsStore } from "../persistence/matchRecordsSave";
import type { SaveStorage } from "../persistence/saveStore";

export function newMatchRecordId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), part => part.toString(16).padStart(8, "0")).join("");
}

export function createMatchRecordsFeature(storage: () => SaveStorage | undefined, game: string, scoreOrder: "low" | "high") {
  const saved = createMatchRecordsStore(storage, game);
  const matches = writable(saved.load() ?? []);
  const totals = derived(matches, records => opponentMatchRecords(records, scoreOrder));
  const latestCompletion = writable<{ matchId: string; before: OpponentMatchRecords; milestone: MatchMilestone | null } | null>(null);
  const latestMilestone = derived(latestCompletion, result => result?.milestone ? { matchId: result.matchId, milestone: result.milestone } : null);
  return {
    subscribe: totals.subscribe,
    latestMilestone: { subscribe: latestMilestone.subscribe },
    latestCompletion: { subscribe: latestCompletion.subscribe },
    record(match: CompletedMatchRecord) {
      // Merge persisted results before appending, including a recovered terminal save.
      const merged = new Map([...get(matches), ...(saved.load() ?? [])].map(item => [item.id, item]));
      const previous = [...merged.values()];
      const completion = merged.has(match.id) ? null : { matchId: match.id,
        before: opponentMatchRecords(previous, scoreOrder), milestone: matchMilestone(previous, match, scoreOrder) };
      if (!merged.has(match.id)) merged.set(match.id, match);
      const next = [...merged.values()];
      matches.set(next);
      latestCompletion.set(completion);
      saved.write(next);
    }
  };
}
