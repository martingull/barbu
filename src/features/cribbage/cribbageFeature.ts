import { get, writable } from "svelte/store";
import { createSavedSessionFeature, type FeatureOptions } from "../savedSessionFeature";
import { advanceCribbageOpponent, createCribbageSession, cribbageCards, cribbageLegalCards, transitionCribbageSession, type CribbageAction } from "../../domain/cribbage";
import { createCribbageSaveStore, saveCribbageSession, restoreCribbageSession } from "../../persistence/cribbageSave";
import { cribbageCompletedMatchRecord } from "../../domain/cribbageAchievements";
import { createMatchProgression } from "../matchProgressionFeature";
import { createHapticFeedback } from "../hapticFeedback";
import { withCribbageHaptics } from "./cribbageHaptics";

export function createCribbageFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage)) {
  const progression = createMatchProgression(options.storage, "cribbage", "high", cribbageCompletedMatchRecord, session => String(session.seed));
  const { opponentPreference } = progression, records = progression.records();
  const feature = createSavedSessionFeature({ ...options, defaultTab: "learn", store: createCribbageSaveStore(options.storage),
    create: seed => progression.begin(advanceCribbageOpponent(createCribbageSession(seed, get(opponentPreference)))), save: saveCribbageSession,
    restore: saved => progression.restore(advanceCribbageOpponent(restoreCribbageSession(saved)), saved.savedAt), onAccepted: progression.accept });
  const discards = writable<string[]>([]);
  const snapshot = () => ({ ...get(feature), discards: get(discards) });
  function act(action: CribbageAction) {
    const session = get(feature).session;
    if (!session || action.type !== "continue" && session.game.toPlay !== session.player) return;
    if (feature.change(current => advanceCribbageOpponent(transitionCribbageSession(current, action)))) discards.set([]);
  }
  return { ...feature, discards, records, opponentPreference, haptics,
    act: (action: CribbageAction) => withCribbageHaptics(haptics, snapshot, () => act(action)),
    select: (id: string) => withCribbageHaptics(haptics, snapshot, () => {
      const session = get(feature).session;
      if (!session || !cribbageLegalCards(session).includes(id)) return;
      if (session.game.phase === "crib") discards.update(ids => ids.includes(id) ? ids.filter(card => card !== id) : ids.length < 2 ? [...ids, id] : ids);
      else feature.selectCard(id, cribbageCards(session.game.hands[session.player]), card => act({ type: "play", card }));
    }),
    async start() { discards.set([]); await feature.start(); },
    resume() { discards.set([]); feature.resume(); }
  };
}
export type CribbageFeature = ReturnType<typeof createCribbageFeature>;
