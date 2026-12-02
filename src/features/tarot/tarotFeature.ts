import { get } from "svelte/store";
import { createSavedSessionFeature, type FeatureOptions } from "../savedSessionFeature";
import { createTarotSession, replayTarotDeal, tarotLegalPlays, transitionTarotSession, type TarotAction } from "../../domain/tarotSession";
import { advanceTarotOpponents } from "../../domain/tarotPolicy";
import { createTarotSaveStore, restoreTarotSession, saveTarotSession } from "../../persistence/tarotSave";

export function createTarotFeature(options: FeatureOptions) {
  const feature = createSavedSessionFeature({ ...options, defaultTab: "learn", store: createTarotSaveStore(options.storage),
    create: seed => advanceTarotOpponents(createTarotSession(seed)),
    next: (session, seed) => advanceTarotOpponents(transitionTarotSession(session, { type: "next-deal", seed })),
    save: saveTarotSession, restore: saved => advanceTarotOpponents(restoreTarotSession(saved)) });
  function act(action: TarotAction) {
    feature.change(session => action.type === "next-trick" || action.type === "take-dog" || session.hand.turn === "You"
      ? advanceTarotOpponents(transitionTarotSession(session, action)) : session);
  }
  return { ...feature, act,
    select(cardId: string) {
      const hand = get(feature).session?.hand;
      if (!hand || hand.phase !== "playing" || hand.turn !== "You") return;
      feature.selectCard(cardId, hand.hands.You.filter(card => tarotLegalPlays(hand).includes(card.id)), id => act({ type: "play-card", cardId: id }));
    },
    replay() { feature.change(session => advanceTarotOpponents(replayTarotDeal(session))); }
  };
}
export type TarotFeature = ReturnType<typeof createTarotFeature>;
