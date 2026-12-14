<script lang="ts">
  import ArrowUp from "@lucide/svelte/icons/arrow-up";
  import Hash from "@lucide/svelte/icons/hash";
  import Layers from "@lucide/svelte/icons/layers";
  import Search from "@lucide/svelte/icons/search";
  import ShieldAlert from "@lucide/svelte/icons/shield-alert";
  import Target from "@lucide/svelte/icons/target";
  import CardFace from "../../components/CardFace.svelte";
  import CountingMenuRow from "./CountingMenuRow.svelte";
  import type { Card } from "../../domain/types";
  import type { PracticeEntry } from "../../games/tableFactory";

  let { entry, onOpen }: { entry: PracticeEntry; onOpen: () => void } = $props();

  const techniqueIcons: Partial<Record<string, typeof Hash>> = {
    "count-suit": Hash, "count-remaining": Layers, "remember-danger": ShieldAlert,
    "highest-remaining": ArrowUp, "find-voids": Search, "apply-memory": Target
  };
  const exerciseArt: Partial<Record<string, { card: Card; detail: string }>> = {
    "heart-memory": { card: { id: "QH", rank: "Q", suit: "H" }, detail: "Hearts \u00b7 13 tricks" },
    "high-card-memory": { card: { id: "KC", rank: "K", suit: "C" }, detail: "Whist \u00b7 13 tricks" },
    "danger-count": { card: { id: "QS", rank: "Q", suit: "S" }, detail: "Barbu \u00b7 13 tricks" },
    "whist-memory": { card: { id: "AC", rank: "A", suit: "C" }, detail: "Whist \u00b7 13 tricks" }
  };
  let illustration = $derived(exerciseArt[entry.action]);
  let Icon = $derived(techniqueIcons[entry.action] ?? Target);
</script>

<CountingMenuRow title={entry.title} summary={entry.summary} detail={illustration?.detail} illustrated={!!illustration} {onOpen}>
  {#snippet art()}
    {#if illustration}<span class="exercise-card"><CardFace card={illustration.card} decorative /></span>
    {:else}<span class="exercise-icon"><Icon size={18} strokeWidth={2} /></span>{/if}
  {/snippet}
</CountingMenuRow>

<style>
  .exercise-icon {
    display: grid; place-items: center; width: 34px; aspect-ratio: 1; background: #295044;
    color: #c1e9dd; border: 1px solid #88aa9780; border-radius: 7px;
  }
  .exercise-card { width: 34px; aspect-ratio: 5/7; }
</style>
