import { get } from "svelte/store";
import { createSavedSessionFeature, type FeatureOptions } from "../savedSessionFeature";
import { advanceEuchreOpponents } from "../../domain/euchrePolicy";
import { legalEuchreCards } from "../../domain/euchreRules";
import { createEuchreSession, replayEuchreHand, transitionEuchreSession, euchreComplete, type EuchreAction } from "../../domain/euchreSession";
import { createEuchreSaveStore, restoreEuchreSession, saveEuchreSession } from "../../persistence/euchreSave";
import { createMatchProgression } from "../matchProgressionFeature";
import { euchreCompletedMatchRecord } from "../../domain/euchreAchievements";
import { createHapticFeedback } from "../hapticFeedback";
import { createTrickPacePreference } from "../trickPacePreference";
import { withEuchreHaptics } from "./euchreHaptics";

export function createEuchreFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage),
  trickPace = createTrickPacePreference(options.storage, "euchre")) {
  const progression = createMatchProgression(options.storage, "euchre", "high", euchreCompletedMatchRecord,
    session => `${session.initialSeed}:${session.initialDealer}`);
  const { opponentPreference } = progression;
  const records = progression.records();
  const feature = createSavedSessionFeature({ ...options, defaultTab: "learn", store: createEuchreSaveStore(options.storage),
    create: seed => progression.begin(advanceEuchreOpponents(createEuchreSession(seed, undefined, get(opponentPreference)))),
    next: (session, seed) => advanceEuchreOpponents(transitionEuchreSession(session, { type: "next-hand", seed })),
    save: saveEuchreSession, restore: saved => progression.restore(advanceEuchreOpponents(restoreEuchreSession(saved)), saved.savedAt),
    onAccepted: progression.accept });
  function act(action: EuchreAction) {
    feature.change(session => !euchreComplete(session) && (action.type === "next-trick" || session.hand.turn === 2)
      ? advanceEuchreOpponents(transitionEuchreSession(session, action)) : session);
  }
  const feedback = <T>(action: () => T) => withEuchreHaptics(haptics, () => get(feature), action);
  return { ...feature, records, opponentPreference, haptics, trickPace,
    act: (action: EuchreAction) => feedback(() => act(action)),
    select(cardId: string) {
      const hand = get(feature).session?.hand;
      if (!hand || hand.turn !== 2) return;
      const cards = hand.phase === "discard" ? hand.hands[2] : hand.phase === "playing" && hand.contract
        ? legalEuchreCards(hand.hands[2], hand.currentTrick, hand.contract.trump) : [];
      feedback(() => feature.selectCard(cardId, cards, id => act({ type: hand.phase === "discard" ? "discard" : "play-card", cardId: id })));
    },
    replay() { feature.change(session => euchreComplete(session) ? session : advanceEuchreOpponents(replayEuchreHand(session))); }
  };
}
export type EuchreFeature = ReturnType<typeof createEuchreFeature>;
