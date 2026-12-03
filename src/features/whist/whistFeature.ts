import { derived, get, writable } from "svelte/store";
import { createReviewedMatchFeature, type FeatureOptions } from "../reviewedMatchFeature";
import { createWhistSession, transitionWhistSession, whistSessionComplete } from "../../domain/whistSession";
import { createWhistSaveStore, restoreWhistSession, saveWhistSession } from "../../persistence/whistSave";
import type { WhistSessionMode } from "../../domain/whistScoring";
import { whistDef } from "../../games/whist";
import { createMatchProgression } from "../matchProgressionFeature";
import { whistCompletedMatchRecord } from "../../domain/whistAchievements";
import { createHapticFeedback } from "../hapticFeedback";
import { createTrickPacePreference } from "../trickPacePreference";
import { withWhistHaptics } from "./whistHaptics";

export function createWhistFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage),
  trickPace = createTrickPacePreference(options.storage, "whist")) {
  const mode = writable<WhistSessionMode>("game");
  const progression = createMatchProgression(options.storage, "whist", "high", whistCompletedMatchRecord, session => session.fullHand.id, session => session.mode);
  const { opponentPreference } = progression;
  const records = { game: progression.records("game"), rubber: progression.records("rubber") };
  const feature = createReviewedMatchFeature({
    ...options, defaultTab: whistDef.table.defaultTab, store: createWhistSaveStore(options.storage),
    create: seed => progression.begin(createWhistSession(seed, get(mode), get(opponentPreference))), transition: transitionWhistSession, complete: whistSessionComplete,
    save: saveWhistSession, restore: saved => progression.restore(restoreWhistSession(saved), saved.savedAt), onAccepted: progression.accept
  });
  const state = derived([feature, mode], ([match, mode]) => ({ ...match, mode }));
  const feedback = (action: () => void) => withWhistHaptics(haptics, () => get(feature), action);
  return {
    ...feature, subscribe: state.subscribe, setMode: mode.set, records, opponentPreference, haptics, trickPace,
    select: (cardId: string) => feedback(() => feature.select(cardId)),
    play: (cardId?: string) => feedback(() => feature.play(cardId)),
    resume() {
      feature.resume();
      const session = get(feature).session;
      if (session) mode.set(session.mode);
    }
  };
}
export type WhistFeature = ReturnType<typeof createWhistFeature>;
