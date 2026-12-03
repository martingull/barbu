<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createBridgeSession, transitionBridgeSession, type BridgeSession, type BridgeSessionEvent } from "../../domain/bridgeSession";
  import { bridgeAuctionStatus } from "../../domain/bridgeAuction";
  import { bridgeDealerIndex } from "./bridgePresentation";
  import BridgeAuction from "./BridgeAuction.svelte";
  import BridgeHandView from "./BridgeHandView.svelte";
  import { defaultBridgeSystem, type BridgeBiddingSystemId } from "../../domain/bridgeSystems";
  import { bridgeDefinitionFor } from "../../games/bridge";
  import { bridgeBoardRecommendation } from "./bridgeGuidance";
  import { bridgeCompletedReview } from "../../domain/bridgeDecisionReview";
  import { get } from "svelte/store";
  import { withBridgeHaptics } from "./bridgeHaptics";
  import type { HapticFeedback } from "../hapticFeedback";
  let { seed, system = defaultBridgeSystem, haptics, onBack, onIndependentPlay, onSurfaceChange, onLesson }: {
    haptics: HapticFeedback;
    system?: BridgeBiddingSystemId;
    seed: number; onBack: () => void; onIndependentPlay: () => void; onSurfaceChange: (fixed: boolean) => void;
    onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => {
    const selectedSystem = system;
    const create = (dealSeed: number): BridgeSession => ({
      ...createBridgeSession(dealSeed, 1, selectedSystem), selectedCall: "Pass"
    });
    return createGuidedHandFeature(seed, { create, replay: () => create(seed),
      transition: (session, event: BridgeSessionEvent) => {
        const next = transitionBridgeSession(session, event);
        return event.type === "make-call" && next !== session ? { ...next, selectedCall: "Pass" } : next;
      }
    });
  });
  const feedback = (action: () => void) => withBridgeHaptics(haptics, () => get(feature), action);
  let boardReview = $derived(bridgeCompletedReview($feature.session));
  let recommendation = $derived(guidedLessonRecommendation(bridgeDefinitionFor(system).learnSteps,
    bridgeBoardRecommendation($feature.session, boardReview), onLesson));
  $effect(() => { onSurfaceChange($feature.session.view === "fullHand"); });
  function confirm() {
    const status = bridgeAuctionStatus($feature.session.auctionCalls, bridgeDealerIndex($feature.session.fullHand));
    feedback(() => feature.dispatch({ type: status.complete ? "start-play" : "make-call" }));
  }
</script>

{#if $feature.session.view === "bridgeAuction"}
  <BridgeAuction session={$feature.session} error={$feature.error} dealing={false} guided {onBack}
    onSelectCall={call => feedback(() => feature.dispatch({ type: "select-call", call }))} onConfirm={confirm}
    onReplay={feature.replay} {onIndependentPlay} {recommendation} {boardReview} />
{:else}
  <BridgeHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    dealing={false} guided {onBack} {recommendation} {boardReview} onSelect={id => feedback(() => feature.select(id))}
    onPlay={() => feedback(() => feature.dispatch({ type: "play-card", cardId: $feature.selectedCardId }))}
    onNextTrick={() => feature.dispatch({ type: "next-trick" })} onNextHand={onIndependentPlay} onReplay={feature.replay} />
{/if}
