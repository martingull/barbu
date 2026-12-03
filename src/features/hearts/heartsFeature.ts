import { get } from "svelte/store";
import { createReviewedMatchFeature, type FeatureOptions } from "../reviewedMatchFeature";
import { createHeartsSession, transitionHeartsSession, heartsSessionSettlement } from "../../domain/heartsSession";
import { createHeartsSaveStore, restoreHeartsSession, saveHeartsSession } from "../../persistence/heartsSave";
import { heartsDef } from "../../games/hearts";
import { createTrickPacePreference } from "../trickPacePreference";
import { createOpponentProfilePreference } from "../opponentProfilePreference";
import { createMatchRecordsFeature, newMatchRecordId } from "../matchRecordsFeature";
import { heartsCompletedMatchRecord } from "../../domain/heartsAchievements";
import { createHapticFeedback } from "../hapticFeedback";
import { withHeartsHaptics } from "./heartsHaptics";

export function createHeartsFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage)) {
  const opponentPreference = createOpponentProfilePreference(options.storage, "hearts");
  const records = createMatchRecordsFeature(options.storage, "hearts", "low");
  const feature = createReviewedMatchFeature({
    ...options, defaultTab: heartsDef.table.defaultTab, store: createHeartsSaveStore(options.storage),
    create: seed => ({ ...createHeartsSession(seed, get(opponentPreference)), matchId: newMatchRecordId() }), transition: transitionHeartsSession, complete: session => heartsSessionSettlement(session).complete,
    save: saveHeartsSession, restore: saved => {
      const session = restoreHeartsSession(saved);
      return { ...session, matchId: session.matchId ?? `legacy:${session.fullHand.id}:${saved.savedAt}` };
    }, canPlay: session => session.phase === "playing",
    onAccepted(session) {
      const completed = heartsCompletedMatchRecord(session);
      if (completed) records.record(completed);
    }
  });
  const feedback = (action: () => void) => withHeartsHaptics(haptics, () => get(feature), action);
  return {
    ...feature, records, opponentPreference, haptics, trickPace: createTrickPacePreference(options.storage, "hearts"),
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
