<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import { untrack } from "svelte";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import WhistHandView from "./WhistHandView.svelte";
  import WhistGuidedHand from "./WhistGuidedHand.svelte";
  import WhistMiniHand from "./WhistMiniHand.svelte";
  import { whistDef, whistReturnMiniHand, type WhistLearnPathAction } from "../../games/whist";
  import { whistGuidedFollowUpAction, whistGuidedFollowUpStep, whistLearningSteps, whistTakeaway } from "../../lessons/whist/learning";
  import { whistReviewAdapter } from "../../lessons/whist/review";
  import { whistMiniHandTakeaway } from "../../lessons/whist/miniHand";
  import { savedWhistRunSummary } from "../../persistence/whistSave";
  import type { FeatureServices } from "../featureServices";
  import type { WhistFeature } from "./whistFeature";

  let { feature, ...services }: FeatureServices & { feature: WhistFeature } = $props();
  let learningFixed = $state(false);
  const guided = untrack(() => createGuidedLearningNavigation(() => services.nextSeed(), tab => {
    learningFixed = false; feature.openTable(tab);
  }));
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" && $feature.session?.fullHand.status !== "complete" || learningFixed); });
  const names = Object.fromEntries(whistDef.learnSteps.map(step => [step.action, step.title.toLowerCase()]));
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <WhistGuidedHand seed={$guided.seed} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <WhistHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    dealing={$feature.dealing} onBack={() => feature.openTable()} onSelect={feature.select} onPlay={() => feature.play()}
    onNextTrick={feature.nextTrick} onNextHand={() => void feature.start(true)} onReplay={feature.replay} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={whistDef} gameName="Whist" tab={$feature.tab}
    reviewAdapter={whistReviewAdapter}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    onGuidedPlay={guided.start} entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    loadExercise={action => action === whistReturnMiniHand.action ? { seed: 0 }
      : action === whistGuidedFollowUpAction ? [whistGuidedFollowUpStep()] : whistLearningSteps(action as WhistLearnPathAction)}
    exerciseTitle={action => action === whistGuidedFollowUpAction ? "From your guided hand" : `Whist practice: ${names[action as WhistLearnPathAction]}`}
    drillTitle={step => step.scenarioId === whistGuidedFollowUpAction ? step.title : "Whist lesson"} drillEyebrow="Whist"
    resultMessage={(_clean, action) => action === whistReturnMiniHand.action ? whistMiniHandTakeaway
      : action === whistGuidedFollowUpAction ? "When you play last, check whether a legal card can win the trick for your partnership." : whistTakeaway(action)}>
    {#snippet customExercise(context)}<WhistMiniHand {context} />{/snippet}
    {#snippet play()}
      <PlayTabPanel table={whistDef.table} {...whistDef.playTabConfig}
        primaryDisabled={$feature.dealing} primaryWarning={$feature.error} onPrimary={() => void feature.start()}
        resumeLabel={$feature.saved ? "Continue Whist" : undefined} resumeNote={$feature.saved ? savedWhistRunSummary($feature.saved) : undefined}
        onResume={$feature.saved ? feature.resume : undefined}>
        <fieldset class="whist-session-options" role="radiogroup" aria-label="Whist session">
          <legend>Session</legend>
          <label><input type="radio" name="whist-session" value="game" checked={$feature.mode === "game"} onchange={() => feature.setMode("game")} /><span>Single game<small>First to 5 points</small></span></label>
          <label><input type="radio" name="whist-session" value="rubber" checked={$feature.mode === "rubber"} onchange={() => feature.setMode("rubber")} /><span>Rubber<small>Best of three games</small></span></label>
        </fieldset>
      </PlayTabPanel>
    {/snippet}
  </GameLearning>
{/if}
