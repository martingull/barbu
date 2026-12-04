import { get } from "svelte/store";
import { createSavedSessionFeature, type FeatureOptions } from "../savedSessionFeature";
import { createBeloteSession, transitionBeloteSession, replayBeloteHand, beloteComplete, type BeloteAction } from "../../domain/beloteSession";
import { advanceBeloteOpponents } from "../../domain/belotePolicy";
import { legalBeloteCards } from "../../domain/beloteRules";
import { createBeloteSaveStore, saveBeloteSession, restoreBeloteSession } from "../../persistence/beloteSave";
import { createMatchProgression } from "../matchProgressionFeature";
import { beloteCompletedMatchRecord } from "../../domain/beloteAchievements";
import { createHapticFeedback } from "../hapticFeedback";
import { createTrickPacePreference } from "../trickPacePreference";
import { withBeloteHaptics } from "./beloteHaptics";

export function createBeloteFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage),
  trickPace = createTrickPacePreference(options.storage, "belote")) {
  const progression = createMatchProgression(options.storage, "belote", "high", beloteCompletedMatchRecord,
    session => `${session.initialSeed}:${session.initialDealer}`);
  const { opponentPreference } = progression;
  const records = progression.records();
  const feature = createSavedSessionFeature({ ...options, defaultTab: "learn", store: createBeloteSaveStore(options.storage),
    create: seed => progression.begin(advanceBeloteOpponents(createBeloteSession(seed, undefined, get(opponentPreference)))),
    next: (session, seed) => advanceBeloteOpponents(transitionBeloteSession(session, { type: "next-hand", seed })),
    save: saveBeloteSession, restore: saved => progression.restore(advanceBeloteOpponents(restoreBeloteSession(saved)), saved.savedAt),
    onAccepted: progression.accept });
  function act(action: BeloteAction) {
    feature.change(session => !beloteComplete(session) && (action.type === "next-trick" || session.hand.turn === 2)
      ? advanceBeloteOpponents(transitionBeloteSession(session, action)) : session);
  }
  const feedback = <T>(action: () => T) => withBeloteHaptics(haptics, () => get(feature), action);
  return { ...feature, records, opponentPreference, haptics, trickPace,
    act: (action: BeloteAction) => feedback(() => act(action)),
    select(cardId: string) {
      const hand = get(feature).session?.hand;
      if (!hand || hand.phase !== "playing" || !hand.contract || hand.turn !== 2) return;
      const cards = legalBeloteCards(hand.hands[2], hand.currentTrick, hand.contract.trump, 2);
      feedback(() => feature.selectCard(cardId, cards, id => act({ type: "play-card", cardId: id })));
    }, replay() { feature.change(session => beloteComplete(session) ? session : advanceBeloteOpponents(replayBeloteHand(session))); }
  };
}
export type BeloteFeature = ReturnType<typeof createBeloteFeature>;
