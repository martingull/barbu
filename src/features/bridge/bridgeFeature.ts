import { get, writable } from "svelte/store";
import { createReviewedMatchFeature, type FeatureOptions } from "../reviewedMatchFeature";
import { createBridgeSession, transitionBridgeSession } from "../../domain/bridgeSession";
import { createBridgeSaveStore, saveBridgeSession, restoreBridgeSession } from "../../persistence/bridgeSave";
import { bridgeAuctionStatus, type BridgeCallOption } from "../../domain/bridgeAuction";
import { bridgeDefinitionFor } from "../../games/bridge";
import { bridgeActiveHand, bridgeDealerIndex } from "./bridgePresentation";
import { createSaveStore } from "../../persistence/saveStore";
import { newBridgeSystem, isBridgeSystem, type BridgeBiddingSystemId } from "../../domain/bridgeSystems";
import { createMatchProgression } from "../matchProgressionFeature";
import { bridgeCompletedBoardRecord } from "../../domain/bridgeAchievements";
import { createHapticFeedback } from "../hapticFeedback";
import { createTrickPacePreference } from "../trickPacePreference";
import { withBridgeHaptics } from "./bridgeHaptics";

export function createBridgeFeature(options: FeatureOptions, haptics = createHapticFeedback(options.storage),
  trickPace = createTrickPacePreference(options.storage, "bridge")) {
  const preference = createSaveStore("barbu.bridgeBiddingSystem.v1", value => isBridgeSystem(value) ? value : null, options.storage);
  const biddingSystem = writable(preference.load() ?? newBridgeSystem);
  const progression = createMatchProgression(options.storage, "bridge", "high", bridgeCompletedBoardRecord,
    session => `${session.fullHand.id}:${session.fullHand.bridgeBoardNumber}`, session => session.biddingSystem);
  const { opponentPreference } = progression;
  const records = { "barbu-natural": progression.records("barbu-natural"), "acol-foundation": progression.records("acol-foundation"),
    "standard-american": progression.records("standard-american") };
  const feature = createReviewedMatchFeature({
    ...options, defaultTab: bridgeDefinitionFor(newBridgeSystem).table.defaultTab, store: createBridgeSaveStore(options.storage),
    create: seed => progression.begin(createBridgeSession(seed, 1, get(biddingSystem), get(opponentPreference))),
    transition(session, event) {
      const next = transitionBridgeSession(session, event);
      return event.type === "next-hand" && next !== session ? progression.begin(next) : next;
    }, complete: () => false,
    save: saveBridgeSession, restore: saved => progression.restore(restoreBridgeSession(saved), saved.savedAt),
    onAccepted: progression.accept,
    canPlay: session => session.view === "fullHand", activeHand: session => bridgeActiveHand(session.fullHand)
  });
  const feedback = <T>(action: () => T) => withBridgeHaptics(haptics, () => get(feature), action);
  return {
    ...feature,
    biddingSystem, opponentPreference, records, haptics, trickPace,
    select: (cardId: string) => feedback(() => feature.select(cardId)),
    play: (cardId?: string) => feedback(() => feature.play(cardId)),
    selectSystem(system: BridgeBiddingSystemId) {
      if (!isBridgeSystem(system) || get(feature).view !== "table") return;
      biddingSystem.set(system);
      try { preference.write(system); }
      catch { feature.reportError("Bidding system selected, but the preference could not be saved."); }
    },
    selectCall: (call: BridgeCallOption) => feedback(() => feature.change(session => transitionBridgeSession(session, { type: "select-call", call }))),
    confirmAuction() {
      const session = get(feature).session;
      if (!session || session.view !== "bridgeAuction") return;
      const status = bridgeAuctionStatus(session.auctionCalls, bridgeDealerIndex(session.fullHand));
      if (status.passedOut) return feature.start(true);
      feedback(() => feature.change(current => transitionBridgeSession(current, { type: status.complete ? "start-play" : "make-call" })));
    }
  };
}
export type BridgeFeature = ReturnType<typeof createBridgeFeature>;
