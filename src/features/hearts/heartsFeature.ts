import { get } from "svelte/store";
import { createReviewedMatchFeature, type FeatureOptions } from "../reviewedMatchFeature";
import { createHeartsSession, transitionHeartsSession, heartsSessionSettlement } from "../../domain/heartsSession";
import { createHeartsSaveStore, restoreHeartsSession, saveHeartsSession } from "../../persistence/heartsSave";
import { heartsDef } from "../../games/hearts";
import { createTrickPacePreference } from "../trickPacePreference";
import { createMatchProgression } from "../matchProgressionFeature";
import { heartsCompletedMatchRecord } from "../../domain/heartsAchievements";
import { createHapticFeedback } from "../hapticFeedback";
import { withHeartsHaptics } from "./heartsHaptics";

export function createHeartsFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage),
  trickPace = createTrickPacePreference(options.storage, "hearts")) {
  const progression = createMatchProgression(options.storage, "hearts", "low", heartsCompletedMatchRecord, session => session.fullHand.id);
  const { opponentPreference } = progression;
  const records = progression.records();
  const feature = createReviewedMatchFeature({
    ...options, defaultTab: heartsDef.table.defaultTab, store: createHeartsSaveStore(options.storage),
    create: seed => progression.begin(createHeartsSession(seed, get(opponentPreference))), transition: transitionHeartsSession, complete: session => heartsSessionSettlement(session).complete,
    save: saveHeartsSession, restore: saved => progression.restore(restoreHeartsSession(saved), saved.savedAt),
    canPlay: session => session.phase === "playing", onAccepted: progression.accept
  });
  const feedback = (action: () => void) => withHeartsHaptics(haptics, () => get(feature), action);
  return {
    ...feature, records, opponentPreference, haptics, trickPace,
    select: (cardId: string) => feedback(() => feature.select(cardId)),
    play: (cardId?: string) => feedback(() => feature.play(cardId)),
    selectPass(cardId: string) {
      const session = get(feature).session;
      if (session?.phase !== "passing") return;
      const ids = session.selectedPassCardIds;
      if (ids.length >= 3 && !ids.includes(cardId)) { feature.reportError("Remove one card before choosing another."); return; }
      feedback(() => feature.change(session => transitionHeartsSession(session, { type: "select-pass", cardId })));
    },
    pass() {
      const session = get(feature).session;
      if (session?.phase !== "passing") return;
      if (session.selectedPassCardIds.length !== 3) { feature.reportError("Choose exactly three cards to pass."); return; }
      feedback(() => feature.change(session => transitionHeartsSession(session, { type: "pass" })));
    }
  };
}
export type HeartsFeature = ReturnType<typeof createHeartsFeature>;
