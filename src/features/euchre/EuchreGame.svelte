<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import OpponentProfilePicker from "../../components/OpponentProfilePicker.svelte";
  import MatchChallengesPanel from "../../components/MatchChallengesPanel.svelte";
  import MatchRecordsPanel from "../../components/MatchRecordsPanel.svelte";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { euchreChallengeProgress, euchreNewChallenges, euchrePersonalRecords } from "./euchreProgression";
  import { untrack } from "svelte";
  import EuchreHandView from "./EuchreHandView.svelte";
  import EuchreExercise from "./EuchreExercise.svelte";
  import EuchreGuidedHand from "./EuchreGuidedHand.svelte";
  import { euchreDef, euchreDrawMiniHand } from "../../games/euchre";
  import EuchreMiniHand from "./EuchreMiniHand.svelte";
  import { euchreDrawTakeaway } from "../../lessons/euchre/miniHand";
  import { euchreReviewAdapter } from "../../lessons/euchre/review";
  import type { FeatureServices } from "../featureServices";
  import type { EuchreFeature } from "./euchreFeature";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  let { feature, ...services }: FeatureServices & { feature: EuchreFeature } = $props();
  const { records, opponentPreference, haptics, trickPace } = untrack(() => feature);
  const latestCompletion = records.latestCompletion;
  let completion = $derived($latestCompletion?.matchId === $feature.session?.matchId ? $latestCompletion : null);
  let completedChallenges = $derived(completion ? euchreNewChallenges(completion.before, $records).map(challenge => challenge.title) : []);
  let learningFixed = $state(false);
  let guidedFixed = $state(false);
  const guided = createGuidedLearningNavigation(() => services.nextSeed(), tab => { guidedFixed = false; learningFixed = false; feature.openTable(tab); });
  $effect(() => { services.onSurfaceChange($guided.seed !== null ? guidedFixed
    : $feature.view === "hand" ? !!$feature.session && !["complete", "passed_out"].includes($feature.session.hand.phase) : learningFixed); });
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <EuchreGuidedHand seed={$guided.seed} {haptics} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson}
      onSurfaceChange={fixed => { guidedFixed = fixed; }} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <EuchreHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    automatic={$trickPace} milestone={completion?.milestone ?? undefined} {completedChallenges}
    onSelect={feature.select} onAction={feature.act} onBack={() => feature.openTable()}
    onNext={() => void feature.start(true)} onReplay={feature.replay} onNew={() => void feature.start()} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={euchreDef} gameName="Euchre" tab={$feature.tab}
    reviewAdapter={euchreReviewAdapter}
    entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    onGuidedPlay={guided.start} onTab={feature.openTable}
    onSurfaceChange={fixed => { learningFixed = fixed; }} loadExercise={() => ({ seed: 0 })}
    exerciseTitle={() => "Euchre"} drillTitle={step => step.trick.title}
    resultMessage={(clean, action) => action === euchreDrawMiniHand.action ? euchreDrawTakeaway : clean ? "Take this skill into a guided hand, or continue learning." : "Review the choices, then try a different example."}>
    {#snippet customExercise(context)}
      {#if context.action === euchreDrawMiniHand.action}<EuchreMiniHand {context} />{:else}<EuchreExercise {context} />{/if}
    {/snippet}
    {#snippet play()}
      <PlayTabPanel table={euchreDef.table} {...euchreDef.playTabConfig} primaryWarning={$feature.error} primaryDisabled={$feature.dealing}
        onPrimary={() => void feature.start()} resumeLabel={$feature.saved ? "Continue Euchre" : undefined}
        resumeNote={$feature.saved ? `Hand ${$feature.saved.handNumber}, ${$feature.saved.scores.join(" - ")} · ${opponentProfilePresentation($feature.saved.opponentProfile).difficulty}` : undefined}
        onResume={$feature.saved ? feature.resume : undefined}>
        <OpponentProfilePicker selected={$opponentPreference} onChange={opponentPreference.set} records={$records} />
        <small class="saved-run-note">North remains your partner. East and West use the selected difficulty for calling and card play.</small>
        {#snippet afterActions()}
          <MatchChallengesPanel {...euchreChallengeProgress($records)} />
          <MatchRecordsPanel opponent={opponentProfilePresentation($opponentPreference).title} entries={euchrePersonalRecords($records[$opponentPreference])} />
        {/snippet}
      </PlayTabPanel>
    {/snippet}
  </GameLearning>
{/if}
