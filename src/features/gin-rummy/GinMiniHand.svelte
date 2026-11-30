<script lang="ts">
  import { untrack } from "svelte";
  import { createGinMiniHand, ginMiniHandComplete, ginMiniHandTurns, ginMiniTargetRun, transitionGinMiniHand } from "../../domain/ginMiniHand";
  import type { GinSettings } from "../../domain/ginRummyRules";
  import type { GinAction } from "../../domain/ginRummySession";
  import { ginMiniHandFeedback } from "../../lessons/gin-rummy/miniHand";
  import type { CustomExerciseContext } from "../featureServices";
  import { createGuidedHandFeature } from "../guidedHandFeature";
  import GinHandView from "./GinHandView.svelte";

  let { context, settings }: { context: CustomExerciseContext; settings: GinSettings } = $props();
  const feature = untrack(() => createGuidedHandFeature(context.seed, {
    create: () => createGinMiniHand(settings), transition: transitionGinMiniHand, replay: state => createGinMiniHand(state.session.settings)
  }));
  let state = $derived($feature.session);
  let feedback = $derived(ginMiniHandFeedback(state));
  let reviewing = $derived(Boolean(state.review));
  let done = $derived(ginMiniHandComplete(state));
  let goalMet = $derived(done && !!ginMiniTargetRun(state.session.hand.hands[0]));
  let turn = $derived(state.turnsPlayed + (reviewing ? 0 : 1));

  function act(action: GinAction) {
    if (action.type === "draw") feature.dispatch(action);
    else if (action.type === "discard") feature.dispatch({ type: "discard", cardId: action.cardId });
  }

  function continueTurn() {
    if (!done) feature.dispatch({ type: "continue" });
    else if (goalMet) context.onComplete();
    else feature.replay();
  }
</script>

<GinHandView session={state.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
  miniHand={{ title: "Build a run", turn: `${turn} of ${ginMiniHandTurns}`, reviewing, done, goalMet, ...feedback }}
  onSelect={feature.select} onAction={act} onContinue={continueTurn} onBack={context.onBack} />
