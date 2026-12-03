import { writable } from "svelte/store";
import { defaultOpponentProfile, isOpponentProfile, type OpponentProfile } from "../domain/opponentProfiles";
import { createSaveStore, type SaveStorage } from "../persistence/saveStore";

export function createOpponentProfilePreference(storage: () => SaveStorage | undefined, game: string) {
  const saved = createSaveStore<OpponentProfile>(`barbu.opponentProfile.${game}.v1`,
    value => isOpponentProfile(value) ? value : null, storage);
  const preference = writable(saved.load() ?? defaultOpponentProfile);
  return {
    subscribe: preference.subscribe,
    set(profile: OpponentProfile) {
      preference.set(profile);
      try { saved.write(profile); }
      catch { /* The next match can still use the chosen opponent. */ }
    }
  };
}
