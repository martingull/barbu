<script lang="ts">
  import GameLearning from "../GameLearning.svelte";
  import CardTable from "../../components/CardTable.svelte";
  import { tarotDef } from "../../games/tarot";
  import { tarotLesson, tarotLessons } from "../../lessons/tarot/learning";
  import type { CourseContent } from "../../lessons/courseTypes";
  import { tarotCardArt } from "../../presentation/tarotCardArt";
  import { compassSeatLabels } from "../../presentation/cardDisplay";
  import type { FeatureServices } from "../featureServices";
  import TarotExercise from "./TarotExercise.svelte";
  import TarotCardStrip from "./TarotCardStrip.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import TarotHandView from "./TarotHandView.svelte";
  import type { TarotFeature } from "./tarotFeature";
  import { tarotDealFinished } from "../../domain/tarotSession";

  let { feature, ...services }: FeatureServices & { feature: TarotFeature } = $props();
  let learningFixed = $state(false);
  $effect(() => services.onSurfaceChange($feature.view === "hand" && !!$feature.session
    ? !tarotDealFinished($feature.session.hand) : learningFixed));
  const courses = Object.values(tarotLessons).map(lesson => lesson.course);
  const exampleFor = (course: CourseContent) => course.practiceTarget.kind === "practice"
    ? tarotLesson(course.practiceTarget.action)?.example : undefined;
</script>

{#snippet workedExample(course: CourseContent)}
  {@const example = exampleFor(course)}
  {#if example?.kind === "trick"}
    <CardTable tableCards={example.plays.map(({ seat, card }) => ({ seat, card: tarotCardArt(card) }))}
      seatLabels={compassSeatLabels} ariaLabel={course.example.ariaLabel} />
  {:else if example?.kind === "cards"}
    <TarotCardStrip cards={example.cards} label={course.example.ariaLabel} />
  {/if}
{/snippet}

{#if $feature.view === "hand" && $feature.session}
  <TarotHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    onSelect={feature.select} onAction={feature.act} onBack={() => feature.openTable("play")}
    onNext={() => void feature.start(true)} onReplay={feature.replay} onNew={() => void feature.start()} />
{:else}
<GameLearning {...services} definition={tarotDef} gameName="French Tarot" tab={$feature.tab} onTab={feature.openTable}
  onSurfaceChange={fixed => { learningFixed = fixed; }}
  {courses} courseExampleFor={course => exampleFor(course) ? workedExample : undefined}
  loadExercise={action => {
    if (!tarotLesson(action)) throw Error("Unknown Tarot exercise.");
    return { seed: 0 };
  }}
  exerciseTitle={action => tarotLesson(action)?.course.title ?? "French Tarot"} drillTitle={step => step.title}
  resultMessage={clean => clean ? "You applied the rule in every decision." : "Review the explanations below, then try these decisions again."}>
  {#snippet customExercise(context)}
    {@const lesson = tarotLesson(context.action)}
    {#if lesson}
      {#key context.action}
        <TarotExercise {context} decisions={lesson.decisions} />
      {/key}
    {/if}
  {/snippet}
  {#snippet play()}
    <PlayTabPanel table={tarotDef.table} {...tarotDef.playTabConfig}
      primaryDisabled={$feature.dealing} primaryWarning={$feature.error} onPrimary={() => void feature.start()}
      resumeLabel={$feature.saved ? "Continue Tarot" : undefined}
      resumeNote={$feature.saved ? `Deal ${$feature.saved.dealNumber} · ${$feature.saved.scoredDeals} scored · You ${$feature.saved.scores.You} points` : undefined}
      onResume={$feature.saved ? feature.resume : undefined} />
  {/snippet}
</GameLearning>
{/if}
