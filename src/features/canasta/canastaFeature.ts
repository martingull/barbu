import { createSavedSessionFeature, type FeatureOptions } from "../savedSessionFeature";
import { createCanastaSession, replayCanastaHand, transitionCanastaSession, type CanastaAction } from "../../domain/canastaSession";
import { advanceCanastaOpponents } from "../../domain/canastaPolicy";
import { createCanastaSaveStore, saveCanastaSession, restoreCanastaSession } from "../../persistence/canastaSave";
import { get } from "svelte/store";
import { canastaComplete } from "../../domain/canastaSession";
import { canastaCompletedMatchRecord } from "../../domain/canastaAchievements";
import { createMatchProgression } from "../matchProgressionFeature";
import { createHapticFeedback } from "../hapticFeedback";
import { withCanastaHaptics } from "./canastaHaptics";

export function createCanastaFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage)) {
  const progression = createMatchProgression(options.storage, "canasta", "high", canastaCompletedMatchRecord, session => String(session.initialSeed));
  const { opponentPreference } = progression, records = progression.records();
  const feature = createSavedSessionFeature({ ...options, defaultTab: "play", store: createCanastaSaveStore(options.storage),
    create: seed => progression.begin(advanceCanastaOpponents(createCanastaSession(seed, get(opponentPreference)))),
    next: (session, seed) => advanceCanastaOpponents(transitionCanastaSession(session, { type: "next", seed })),
    save: saveCanastaSession, restore: saved => progression.restore(advanceCanastaOpponents(restoreCanastaSession(saved)), saved.savedAt), onAccepted: progression.accept });
  return { ...feature, records, opponentPreference, haptics,
    act(action: CanastaAction) { return withCanastaHaptics(haptics, () => get(feature).session, () => feature.change(session => session.hand.turn === 0
      ? advanceCanastaOpponents(transitionCanastaSession(session, action)) : session)); },
    replay() { feature.change(session => canastaComplete(session) ? session : advanceCanastaOpponents(replayCanastaHand(session))); }
  };
}
export type CanastaFeature = ReturnType<typeof createCanastaFeature>;
