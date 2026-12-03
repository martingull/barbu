import { get, writable } from "svelte/store";
import { createSavedSessionFeature, type FeatureOptions } from "../savedSessionFeature";
import { createGinSession, ginComplete, replayGinHand, transitionGinSession, type GinAction } from "../../domain/ginRummySession";
import { advanceGinOpponent } from "../../domain/ginRummyPolicy";
import { createGinSaveStore, restoreGinSession, saveGinSession } from "../../persistence/ginRummySave";
import { createSaveStore } from "../../persistence/saveStore";
import { defaultGinSettings, isGinSettings, type GinSettings } from "../../domain/ginRummyRules";
import { createMatchProgression } from "../matchProgressionFeature";
import { ginCompletedMatchRecord } from "../../domain/ginAchievements";
import { createHapticFeedback } from "../hapticFeedback";
import { withGinHaptics } from "./ginHaptics";

export const ginSettingsKey = "barbu.ginSettings.v1";

export function createGinRummyFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage)) {
  const preference = createSaveStore(ginSettingsKey, value => isGinSettings(value) ? { profile: value.profile } : null, options.storage);
  const settings = writable(preference.load() ?? { ...defaultGinSettings });
  const progression = createMatchProgression(options.storage, "gin-rummy", "high", ginCompletedMatchRecord,
    session => `${session.initialSeed}:${session.settings.profile}`, session => session.settings.profile);
  const { opponentPreference } = progression;
  const records = { classic: progression.records("classic"), american: progression.records("american") };
  const feature = createSavedSessionFeature({ ...options, defaultTab: "play", store: createGinSaveStore(options.storage),
    create: seed => progression.begin(advanceGinOpponent(createGinSession(seed, get(settings), get(opponentPreference)))),
    next: (session, seed) => advanceGinOpponent(transitionGinSession(session, { type: "next", seed })),
    save: saveGinSession, restore: saved => progression.restore(advanceGinOpponent(restoreGinSession(saved)), saved.savedAt), onAccepted: progression.accept });
  const feedback = (action: () => void) => withGinHaptics(haptics, () => get(feature), action);
  return { ...feature,
    settings, records, opponentPreference, haptics,
    selectSettings(value: GinSettings) {
      if (!isGinSettings(value) || get(feature).view !== "table") return;
      const selected = { profile: value.profile };
      settings.set(selected);
      try { preference.write(selected); }
      catch { feature.reportError("Scoring selected, but the preference could not be saved."); }
    },
    select(cardId: string) { const session = get(feature).session; if (session && session.hand.phase !== "complete") feedback(() => feature.focusCard(cardId, session.hand.hands[0])); },
    act(action: GinAction) { feedback(() => feature.change(session => {
      if (session.hand.turn !== 0 || action.type === "next") return session;
      return advanceGinOpponent(transitionGinSession(session, action));
    })); },
    replay() { feature.change(session => ginComplete(session) ? session : advanceGinOpponent(replayGinHand(session))); }
  };
}
export type GinRummyFeature = ReturnType<typeof createGinRummyFeature>;
