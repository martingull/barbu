import { get, writable } from "svelte/store";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { createSaveStore, type SaveStorage } from "../persistence/saveStore";

export type HapticEvent = "selection" | "play" | "success";
type HapticSink = (event: HapticEvent) => void | Promise<void>;

export const hapticPreferenceKey = "barbu.hapticFeedback.v1";

async function platformHaptic(event: HapticEvent) {
  if (typeof navigator === "undefined") return;
  if (isTauri()) {
    if (event === "selection") await invoke("plugin:haptics|selection_feedback");
    else if (event === "play") await invoke("plugin:haptics|impact_feedback", { style: "light" });
    else await invoke("plugin:haptics|notification_feedback", { type: "success" });
  } else if (typeof navigator.vibrate === "function") {
    navigator.vibrate(event === "selection" ? 8 : event === "play" ? 15 : [20, 35, 25]);
  }
}

export function createHapticFeedback(storage: () => SaveStorage | undefined, sink: HapticSink = platformHaptic) {
  const saved = createSaveStore<"off">(hapticPreferenceKey, value => value === "off" ? value : null, storage);
  const enabled = writable(saved.load() !== "off");
  function emit(event: HapticEvent) {
    if (!get(enabled)) return;
    try { void Promise.resolve(sink(event)).catch(() => {}); }
    catch { /* Feedback must never interrupt a game. */ }
  }
  return {
    subscribe: enabled.subscribe,
    set(value: boolean) {
      enabled.set(value);
      try { saved.write(value ? null : "off"); }
      catch { /* The current session still respects the preference. */ }
      if (value) emit("selection");
    },
    emit
  };
}

export type HapticFeedback = ReturnType<typeof createHapticFeedback>;

// Observe accepted state changes, rather than taps, across game families.
export function withHapticFeedback<S, T>(feedback: HapticFeedback, snapshot: () => S, eventFor: (before: S, after: S) => HapticEvent | undefined, action: () => T): T {
  const before = snapshot();
  const result = action();
  const event = eventFor(before, snapshot());
  if (event) feedback.emit(event);
  return result;
}
