<script lang="ts">
  import GameLearning from "../GameLearning.svelte";
  import { cardCountingDef, cardCountingExercises, memoryChallenges } from "../../games/cardCounting";
  import type { CountingExercise } from "../../domain/cardCountingQuestions";
  import type { FeatureServices } from "../featureServices";
  import type { TableMode } from "../../games/tableFactory";
  import CountTrumps from "./CountTrumps.svelte";
  import MemoryHand from "./MemoryHand.svelte";
  import MemorySkill from "./MemorySkill.svelte";
  import MemoryChallenge from "./MemoryChallenge.svelte";
  import { isMemoryChallengeAction } from "../../domain/cardMemoryChallenge";
  import { memorySkills, type MemorySkillAction } from "../../lessons/card-counting/skills";
  let { ...services }: FeatureServices = $props();
  let tab = $state<TableMode>("learn");
</script>

<GameLearning {...services} definition={cardCountingDef} gameName="Card Counting" {tab} resources={[]}
  onTab={next => { tab = next; }}
  loadExercise={(action, seed) => {
    if (!isMemoryChallengeAction(action) && !cardCountingExercises.some(exercise => exercise.action === action) && !memorySkills.some(skill => skill.action === action)) throw Error("Unknown memory exercise.");
    return { seed: seed() };
  }} exerciseTitle={action => isMemoryChallengeAction(action) ? memoryChallenges[action].title : memorySkills.find(skill => skill.action === action)?.title ?? cardCountingExercises.find(exercise => exercise.action === action)?.title ?? "Memory"}
  drillTitle={() => "Memory"} resultMessage={(clean) => clean ? "Take this technique into a memory hand." : "Review the answers, then try the technique again."}>
  {#snippet customExercise(context)}
    {#key context.action}
      {#if isMemoryChallengeAction(context.action)}
        <MemoryChallenge action={context.action} initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} />
      {:else if memorySkills.some(skill => skill.action === context.action)}
        <MemorySkill action={context.action as MemorySkillAction} onBack={context.onBack} onComplete={context.onComplete} />
      {:else if context.action === "trump-count"}
        <CountTrumps initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} />
      {:else}
        <MemoryHand exercise={context.action as Exclude<CountingExercise, "trump-count">} initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} />
      {/if}
    {/key}
  {/snippet}
</GameLearning>
