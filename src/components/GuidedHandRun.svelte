<script module lang="ts">
  export const nextGuidedHandContext = Symbol("nextGuidedHand");
</script>

<script lang="ts">
  import { setContext, type Snippet } from "svelte";
  let { seed, onNext, children }: { seed: number; onNext: () => void; children: Snippet } = $props();

  setContext(nextGuidedHandContext, () => onNext());
</script>

{#key seed}
  {@render children()}
{/key}
