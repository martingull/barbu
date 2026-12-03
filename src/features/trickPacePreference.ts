import { writable } from "svelte/store";
import { createSaveStore, type SaveStorage } from "../persistence/saveStore";

export function createTrickPacePreference(storage: () => SaveStorage | undefined, game: string) {
  const saved = createSaveStore<boolean>(`barbu.trickPace.${game}.v1`,
    value => typeof value === "boolean" ? value : null, storage);
  const preference = writable(saved.load() ?? false);
  return {
    subscribe: preference.subscribe,
    set(automatic: boolean) {
      preference.set(automatic);
      try { saved.write(automatic ? true : null); }
      catch { /* The current session can still use the chosen pace. */ }
    }
  };
}
