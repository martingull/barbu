import type { SaveStorage } from "../../persistence/saveStore";
import { createHapticFeedback } from "../hapticFeedback";
import { createTrickPacePreference } from "../trickPacePreference";

const paceGames = [
  { id: "barbu", title: "Barbu", ariaLabel: "Automatically advance Barbu tricks" },
  { id: "hearts", title: "Hearts", ariaLabel: "Automatically continue tricks" },
  { id: "whist", title: "Whist", ariaLabel: "Automatically advance Whist tricks" },
  { id: "spades", title: "Spades", ariaLabel: "Automatically advance Spades tricks" },
  { id: "bridge", title: "Bridge", ariaLabel: "Automatically advance Bridge tricks" },
  { id: "euchre", title: "Euchre", ariaLabel: "Automatically advance Euchre tricks" },
  { id: "belote", title: "Belote", ariaLabel: "Automatically advance Belote tricks" }
] as const;
type PaceGame = typeof paceGames[number]["id"];

export function createAppSettings(storage: () => SaveStorage | undefined) {
  const pace = Object.fromEntries(paceGames.map(game => [game.id, createTrickPacePreference(storage, game.id)])) as Record<PaceGame, ReturnType<typeof createTrickPacePreference>>;
  return { haptics: createHapticFeedback(storage), pace,
    pacePreferences: paceGames.map(game => ({ ...game, preference: pace[game.id] })) };
}

export type AppSettings = ReturnType<typeof createAppSettings>;
