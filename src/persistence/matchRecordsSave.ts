import type { CompletedMatchRecord } from "../domain/matchRecords";
import { isOpponentProfile } from "../domain/opponentProfiles";
import { natural, record } from "./handSaveValidation";
import { createSaveStore, type SaveStorage } from "./saveStore";

export function matchRecordsSaveKey(game: string) { return `barbu.matchRecords.${game}.v1`; }

export function normalizeMatchRecords(value: unknown): CompletedMatchRecord[] | null {
  if (!Array.isArray(value)) return null;
  const matches = new Map<string, CompletedMatchRecord>();
  for (const item of value) {
    if (!record(item) || typeof item.id !== "string" || !item.id || matches.has(item.id)
      || !isOpponentProfile(item.profile) || !natural(item.stars) || item.stars < 1 || item.stars > 3
      || typeof item.score !== "number" || !Number.isSafeInteger(item.score) || typeof item.won !== "boolean") continue;
    const highlights = record(item.highlights) ? Object.fromEntries(Object.entries(item.highlights)
      .filter(([key, count]) => /^[a-z][a-zA-Z0-9]*$/.test(key) && natural(count))) as Record<string, number> : {};
    matches.set(item.id, { id: item.id, profile: item.profile, stars: item.stars, score: item.score, won: item.won, highlights });
  }
  return [...matches.values()];
}

export function createMatchRecordsStore(storage: () => SaveStorage | undefined, game: string) {
  return createSaveStore(matchRecordsSaveKey(game), normalizeMatchRecords, storage);
}
