<script lang="ts">
  import { untrack } from "svelte";
  import SettingToggle from "../../components/SettingToggle.svelte";
  import type { AppSettings } from "./appSettings";
  let { game }: { game: AppSettings["pacePreferences"][number] } = $props();
  const preference = untrack(() => game.preference);
</script>

<SettingToggle enabled={$preference} label={`Auto advance ${game.title} tricks`} ariaLabel={game.ariaLabel} onChange={preference.set} />
