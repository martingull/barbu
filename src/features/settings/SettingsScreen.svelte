<script lang="ts">
  import { untrack } from "svelte";
  import SettingToggle from "../../components/SettingToggle.svelte";
  import PaceToggle from "./PaceToggle.svelte";
  import type { AppSettings } from "./appSettings";

  let { settings, onBack }: { settings: AppSettings; onBack: () => void } = $props();
  const { haptics, pacePreferences } = untrack(() => settings);
</script>

<header class="settings-header">
  <button class="back-button" onclick={onBack} type="button">Games</button>
  <h1>Settings</h1>
</header>

<section class="settings-section" aria-labelledby="feedback-heading">
  <h2 id="feedback-heading">Feedback</h2>
  <SettingToggle enabled={$haptics} label="Haptic feedback" onChange={haptics.set} />
  <p>Feel card selections and successful plays on supported devices. Currently used in Hearts, Whist, Gin Rummy, Spades, Bridge, Euchre and Belote.</p>
</section>

<section class="settings-section" aria-labelledby="pace-heading">
  <h2 id="pace-heading">Trick pacing</h2>
  {#each pacePreferences as game (game.id)}
    <PaceToggle {game} />
  {/each}
  <p>Automatically continue after reviewing a trick in independent play. Guided hands always wait for you.</p>
</section>

<style>
  .settings-header { display: flex; align-items: center; gap: 16px; padding: 4px 0 18px; }
  h1 { margin: 0; font-size: 1.7rem; color: #f7faf3; }
  .settings-section { display: grid; gap: 10px; padding: 18px 0; border-top: 1px solid #ffffff26; color: #f7faf3; }
  h2 { margin: 0; font-size: 1rem; }
  p { margin: 0; color: #c8d8ca; font-size: .875rem; line-height: 1.45; }
</style>
