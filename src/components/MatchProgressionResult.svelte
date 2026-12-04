<script lang="ts">
  import type { ComponentProps } from "svelte";
  import AchievementSummary from "./AchievementSummary.svelte";
  import MatchMilestoneNotice from "./MatchMilestoneNotice.svelte";
  import TableReaction from "./TableReaction.svelte";
  import { opponentProfilePresentation } from "../presentation/opponentProfiles";

  let { profile, guided = false, achievement, celebration, completedChallenges = [], reaction }: {
    profile: unknown; guided?: boolean;
    achievement?: Omit<ComponentProps<typeof AchievementSummary>, "difficulty">;
    celebration?: { title: string; detail: string };
    completedChallenges?: readonly string[];
    reaction?: string;
  } = $props();
  const opponent = $derived(opponentProfilePresentation(profile));
</script>

{#if !guided}
  {#if celebration}
    <MatchMilestoneNotice {...celebration} note={completedChallenges.length ? `${completedChallenges.length} ${completedChallenges.length === 1 ? "challenge" : "challenges"} completed` : undefined} />
  {:else if completedChallenges.length}
    <MatchMilestoneNotice title={completedChallenges.length === 1 ? "Challenge complete" : "Challenges complete"} detail={completedChallenges.join(". ")} ariaLabel="Challenge complete" />
  {/if}
  {#if reaction}<TableReaction character={opponent.character} name={opponent.name} message={reaction} />{/if}
{/if}
{#if achievement}<AchievementSummary {...achievement} difficulty={guided ? undefined : opponent.difficulty} />{/if}
