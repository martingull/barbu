import { countChallengeAction, memoryChallengeAction, memoryChallengeLength, voidChallengeAction, type MemoryChallengeAction, type MemoryChallengeRecords } from "../domain/cardMemoryChallenge";
import { opponentProfiles } from "../domain/opponentProfiles";
import { natural, record } from "./handSaveValidation";
import { createSaveStore, type SaveStorage } from "./saveStore";

export const cardMemoryChallengeKey = "barbu.cardMemoryChallenge.v1";
export const voidMemoryChallengeKey = "barbu.voidMemoryChallenge.v1";
export const countMemoryChallengeKey = "barbu.countMemoryChallenge.v1";
const challengeKeys: Record<MemoryChallengeAction, string> = {
  [memoryChallengeAction]: cardMemoryChallengeKey,
  [voidChallengeAction]: voidMemoryChallengeKey,
  [countChallengeAction]: countMemoryChallengeKey
};
export function normalizeMemoryChallengeRecords(value: unknown): MemoryChallengeRecords | null {
  if (!record(value)) return null;
  const result: MemoryChallengeRecords = {};
  for (const profile of opponentProfiles) {
    const item = value[profile];
    if (record(item) && natural(item.best) && item.best <= memoryChallengeLength && natural(item.rounds) && item.rounds > 0
      && natural(item.perfect) && item.perfect <= item.rounds && (item.perfect > 0) === (item.best === memoryChallengeLength)) {
      result[profile] = { best: item.best, rounds: item.rounds, perfect: item.perfect };
    }
  }
  return result;
}
export const createMemoryChallengeStore = (storage: () => SaveStorage | undefined, action: MemoryChallengeAction = memoryChallengeAction) =>
  createSaveStore(challengeKeys[action], normalizeMemoryChallengeRecords, storage);
