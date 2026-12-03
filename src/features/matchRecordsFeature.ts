import { derived, get, writable } from "svelte/store";
import { matchMilestone, opponentMatchRecords, type CompletedMatchRecord, type MatchMilestone } from "../domain/matchRecords";
import { createMatchRecordsStore } from "../persistence/matchRecordsSave";
import type { SaveStorage } from "../persistence/saveStore";

export function newMatchRecordId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), part => part.toString(16).padStart(8, "0")).join("");
}

export function createMatchRecordsFeature(storage: () => SaveStorage | undefined, game: string, scoreOrder: "low" | "high") {
  const saved = createMatchRecordsStore(storage, game);
  const matches = writable(saved.load() ?? []);
  const totals = derived(matches, records => opponentMatchRecords(records, scoreOrder));
  const latestMilestone = writable<{ matchId: string; milestone: MatchMilestone } | null>(null);
  return {
    subscribe: totals.subscribe,
    latestMilestone: { subscribe: latestMilestone.subscribe },
    record(match: CompletedMatchRecord) {
      // Merge persisted results before appending, including a recovered terminal save.
      const merged = new Map([...get(matches), ...(saved.load() ?? [])].map(item => [item.id, item]));
      const milestone = matchMilestone([...merged.values()], match, scoreOrder);
      if (!merged.has(match.id)) merged.set(match.id, match);
      const next = [...merged.values()];
      matches.set(next);
      latestMilestone.set(milestone ? { matchId: match.id, milestone } : null);
      saved.write(next);
    }
  };
}
