<script lang="ts">
  import TrickMiniHand from "../../components/TrickMiniHand.svelte";
  import { createBridgeMiniHand, transitionBridgeMiniHand, bridgeMiniLength, bridgeEntryGoalMet } from "../../domain/bridgeMiniHand";
  import type { ReviewedHandEvent } from "../../domain/reviewedHand";
  import { bridgeEntryMiniHand } from "../../games/bridge";
  import { bridgeEntryPrompt, bridgeEntryReview } from "../../lessons/bridge/miniHand";
  import type { CustomExerciseContext } from "../featureServices";
  import { bridgeActiveHand } from "./bridgePresentation";
  import BridgeTable from "./BridgeTable.svelte";

  let { context }: { context: CustomExerciseContext } = $props();
  let session = $state.raw(createBridgeMiniHand());
  let hand = $derived(session.fullHand);
  let active = $derived(bridgeActiveHand(hand));
  let reviewing = $derived(session.fullHandReviewTrickCount > 0);
  let met = $derived(bridgeEntryGoalMet(hand.completedTricks));
  function transition(event: ReviewedHandEvent) {
    session = transitionBridgeMiniHand(session, event);
    if (met && session.fullHand.status === "complete" && !session.fullHandReviewTrickCount) context.onComplete();
  }
</script>

<TrickMiniHand {session} title={bridgeEntryMiniHand.title} eyebrow="No trump" gameName="Bridge" coach={context.coach}
  total={bridgeMiniLength} highlightLegal activeHand={reviewing ? undefined : active} handLabel={!reviewing && active.isDummyTurn ? "North dummy hand" : "South declarer hand"}
  surfaceClassName="bridge-play-surface learning-play-surface" prompt={bridgeEntryPrompt} correctionFor={() => "Follow the led suit from the hand whose turn it is."}
  explain={(trick, n) => bridgeEntryReview(hand, trick, n)} onRetry={met ? undefined : () => { session = createBridgeMiniHand(); }}
  onBack={context.onBack} onTransition={transition}>
  {#snippet tableView(tableCards, reviewing, winningCardId)}
    <BridgeTable ariaLabel="Bridge mini-hand table" {tableCards} {winningCardId} dummyHand={hand.dummyHand} playerHand={hand.playerHand}
      isDummyTurn={active.isDummyTurn} isReviewing={reviewing} />
  {/snippet}
</TrickMiniHand>
