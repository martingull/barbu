import { get } from "svelte/store";
import { createReviewedMatchFeature, type FeatureOptions } from "../reviewedMatchFeature";
import { createSpadesSession, transitionSpadesSession, spadesSessionComplete } from "../../domain/spadesSession";
import { createSpadesSaveStore, saveSpadesSession, restoreSpadesSession } from "../../persistence/spadesSave";
import { spadesDef } from "../../games/spades";
import { createMatchProgression } from "../matchProgressionFeature";
import { spadesCompletedMatchRecord } from "../../domain/spadesAchievements";
import { createHapticFeedback } from "../hapticFeedback";
import { createTrickPacePreference } from "../trickPacePreference";
import { withSpadesHaptics } from "./spadesHaptics";

export function createSpadesFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage),
  trickPace = createTrickPacePreference(options.storage, "spades")) {
  const progression = createMatchProgression(options.storage, "spades", "high", spadesCompletedMatchRecord, session => session.fullHand.id);
  const { opponentPreference } = progression;
  const records = progression.records();
  const feature = createReviewedMatchFeature({
    ...options, defaultTab: spadesDef.table.defaultTab, store: createSpadesSaveStore(options.storage),
    create: seed => progression.begin(createSpadesSession(seed, undefined, get(opponentPreference))), transition: transitionSpadesSession, complete: spadesSessionComplete,
    save: saveSpadesSession, restore: saved => progression.restore(restoreSpadesSession(saved), saved.savedAt), canPlay: session => session.playStarted,
    onAccepted: progression.accept
  });
  const feedback = <T>(action: () => T) => withSpadesHaptics(haptics, () => get(feature), action);
  return {
    ...feature, records, opponentPreference, haptics, trickPace,
    select: (cardId: string) => feedback(() => feature.select(cardId)),
    play: (cardId?: string) => feedback(() => feature.play(cardId)),
    setBid: (bid: number) => feedback(() => feature.change(session => transitionSpadesSession(session, { type: "set-bid", bid }))),
    toggleBids: () => feature.change(session => transitionSpadesSession(session, { type: "toggle-bids" })),
    startPlay: () => feedback(() => feature.change(session => transitionSpadesSession(session, { type: "start-play" })))
  };
}
export type SpadesFeature = ReturnType<typeof createSpadesFeature>;
