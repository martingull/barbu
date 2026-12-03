<script lang="ts">
  import CharacterPortrait from "./CharacterPortrait.svelte";
  import { learningCharacters, type LearningCharacterId } from "../presentation/learningCharacters";
  let { character = "barbu", name, message }: { character?: LearningCharacterId; name?: string; message: string } = $props();
  let speaker = $derived(name ?? learningCharacters[character].name);
</script>

<div class="table-reaction" role="group" aria-label={`${speaker}'s reaction`}>
  <CharacterPortrait {character} size={36} />
  <div><strong>{speaker}</strong><p>{message}</p></div>
</div>

<style>
  .table-reaction { display: flex; align-items: center; gap: 9px; padding: 8px 0; min-width: 0; }
  .table-reaction > div { min-width: 0; }
  strong { color: #e7c766; font-size: .75rem; }
  p { margin: 2px 0 0; color: #f1f1df; font-size: .9rem; line-height: 1.35; }
</style>
