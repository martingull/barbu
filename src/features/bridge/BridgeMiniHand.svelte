<script lang="ts">
  import TrickMiniHand from "../../components/TrickMiniHand.svelte";
  import { createBridgeMiniHand, createBridgeBothHandsMiniHand, transitionBridgeMiniHand, bridgeMiniLength, bridgeBothHandsLength, bridgeBothHandsGoalMet, bridgeEntryGoalMet } from "../../domain/bridgeMiniHand";
  import type { ReviewedHandEvent } from "../../domain/reviewedHand";
  import { bridgeEntryMiniHand, bridgeBothHandsMiniHand } from "../../games/bridge";
  import { bridgeEntryPrompt, bridgeEntryReview, bridgeBothHandsPrompt, bridgeBothHandsReview } from "../../lessons/bridge/miniHand";
  import type { CustomExerciseContext } from "../featureServices";
  import { bridgeActiveHand, bridgeSeatLabel } from "./bridgePresentation";
  import { untrack } from "svelte";
  import BridgeTable from "./BridgeTable.svelte";

  let { context }: { context: CustomExerciseContext } = $props();
  const both = untrack(() => context.action === bridgeBothHandsMiniHand.action);
  const create = both ? createBridgeBothHandsMiniHand : createBridgeMiniHand;
  let session = $state.raw(create());
  let hand = $derived(session.fullHand);
  let active = $derived(bridgeActiveHand(hand));
  let met = $derived(both ? bridgeBothHandsGoalMet(hand.completedTricks) : bridgeEntryGoalMet(hand.completedTricks));
  function transition(event: ReviewedHandEvent) {
    session = transitionBridgeMiniHand(session, event);
    if (met && session.fullHand.status === "complete" && !session.fullHandReviewTrickCount) context.onComplete();
  }
</script>

<TrickMiniHand {session} title={both ? bridgeBothHandsMiniHand.title : bridgeEntryMiniHand.title} eyebrow="No trump" gameName="Bridge" coach={context.coach}
  total={both ? bridgeBothHandsLength : bridgeMiniLength} highlightLegal activeHand={active} handLabel={`${bridgeSeatLabel(active.activeSeat)} ${active.isDummyTurn ? "dummy" : "declarer"} hand`}
  surfaceClassName="bridge-play-surface learning-play-surface" prompt={both ? bridgeBothHandsPrompt : bridgeEntryPrompt} correctionFor={() => "Follow the led suit from the hand whose turn it is."}
  explain={(trick, n) => both ? bridgeBothHandsReview(trick, n) : bridgeEntryReview(hand, trick, n)} onRetry={met ? undefined : () => { session = create(); }}
  onBack={context.onBack} onTransition={transition}>
  {#snippet tableView(tableCards, reviewing, winningCardId)}
    <BridgeTable ariaLabel="Bridge mini-hand table" {tableCards} {winningCardId} dummyHand={hand.dummyHand} playerHand={hand.playerHand} declarerHand={hand.bridgeDeclarerHand}
      dummySeat={active.dummySeat} declarerSeat={active.declarerSeat} isDummyTurn={active.isDummyTurn} isReviewing={reviewing} />
  {/snippet}
</TrickMiniHand>
