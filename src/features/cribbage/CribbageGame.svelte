<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import CribbageHandView from "./CribbageHandView.svelte";
  import CribbageGuidedHand from "./CribbageGuidedHand.svelte";
  import CribbageExercise from "./CribbageExercise.svelte";
  import CribbagePointsSheet from "./CribbagePointsSheet.svelte";
  import { cribbageDef, cribbagePegMiniHand } from "../../games/cribbage";
  import CribbageMiniHand from "./CribbageMiniHand.svelte";
  import { cribbageReviewAdapter } from "../../lessons/cribbage/review";
  import { compareCribbageCardsForDisplay } from "../../presentation/cardOrdering";
  import type { CribbageFeature } from "./cribbageFeature";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  import type { FeatureServices } from "../featureServices";
  import { untrack } from "svelte";
  import { cribbageComplete } from "../../domain/cribbage";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { cribbageChallengeProgress, cribbageNewChallenges, cribbagePersonalRecords } from "./cribbageProgression";
  let { feature, ...services }: FeatureServices & { feature: CribbageFeature } = $props();
  let learningFixed = $state(false);
  const guided = createGuidedLearningNavigation(() => services.nextSeed(), tab => { learningFixed = false; feature.openTable(tab); });
  let pointsOpen = $state(false);
  let savedDiscards = $derived(feature.discards);
  const { records, opponentPreference, haptics } = untrack(() => feature);
  const latestCompletion = records.latestCompletion;
  let completion = $derived($latestCompletion?.matchId === $feature.session?.matchId ? $latestCompletion : null);
  let completedChallenges = $derived(completion ? cribbageNewChallenges(completion.before, $records).map(challenge => challenge.title) : []);
  let result = $derived($feature.session && (cribbageComplete($feature.session) ||
    $feature.session.review && $feature.session.review.index === $feature.session.review.rows.length - 1));
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" && !result || learningFixed); });
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <CribbageGuidedHand seed={$guided.seed} {haptics} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <CribbageHandView session={$feature.session} selectedCardId={$feature.selectedCardId} discards={$savedDiscards} error={$feature.error}
    milestone={completion?.milestone ?? undefined} {completedChallenges} onSelect={feature.select} onAction={feature.act} onBack={() => feature.openTable()} onNew={() => void feature.start()} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={cribbageDef} gameName="Cribbage" tab={$feature.tab}
    reviewAdapter={cribbageReviewAdapter} compareCards={compareCribbageCardsForDisplay}
    entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    onGuidedPlay={guided.start} onTab={feature.openTable}
    onSurfaceChange={fixed => { learningFixed = fixed; }} loadExercise={() => ({ seed: 0 })} exerciseTitle={() => "Cribbage"} drillTitle={step => step.trick.title}
    resources={[
      { id: "reference", title: cribbageDef.table.learn.referenceTitle, summary: cribbageDef.table.learn.referenceSummary, onClick: services.onReference },
      { id: "points", title: "Points sheet", summary: "A short guide to combinations and their points.", onClick: () => { pointsOpen = true; } }
    ]}
    resultMessage={(clean, action) => action === cribbagePegMiniHand.action ? "Fifteen and thirty-one each score two. Only thirty-one resets the count immediately." : clean ? "Try the next skill or a guided deal." : "Review the combinations, then try another example."}>
    {#snippet customExercise(context)}
      {#if context.action === cribbagePegMiniHand.action}<CribbageMiniHand {context} />{:else}<CribbageExercise {context} onPoints={() => { pointsOpen = true; }} />{/if}
    {/snippet}
    {#snippet play()}<PlayTabPanel table={cribbageDef.table} {...cribbageDef.playTabConfig} primaryWarning={$feature.error} primaryDisabled={$feature.dealing}
      onPrimary={() => void feature.start()} resumeLabel={$feature.saved ? "Continue Cribbage" : undefined} onResume={$feature.saved ? feature.resume : undefined}
      resumeNote={$feature.saved ? `Hand ${$feature.saved.handNumber}, ${$feature.saved.scores.join(" - ")} · ${opponentProfilePresentation($feature.saved.opponentProfile).difficulty}` : undefined}
      progression={{ selected: $opponentPreference, onChange: opponentPreference.set, records: $records, challenges: cribbageChallengeProgress($records),
        entries: cribbagePersonalRecords($records[$opponentPreference]) }} />{/snippet}
  </GameLearning>
{/if}

{#if pointsOpen}<CribbagePointsSheet onClose={() => { pointsOpen = false; }} />{/if}
