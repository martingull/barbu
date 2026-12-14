<script lang="ts">
  import Menu from "@lucide/svelte/icons/menu";
  import barbuLogo from "../../../src-tauri/icons/128x128@2x.png";
  import type { HomeTab } from "../../games/catalog";

  let { tabs, active, onSelect, onSettings }: {
    tabs: HomeTab[];
    active: string;
    onSelect: (id: string) => void;
    onSettings: () => void;
  } = $props();
  let tablist: HTMLDivElement;

  function moveTab(event: KeyboardEvent, index: number) {
    const last = tabs.length - 1;
    const next = event.key === "ArrowRight" ? (index + 1) % tabs.length
      : event.key === "ArrowLeft" ? (index + last) % tabs.length
      : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
    if (next < 0) return;
    event.preventDefault();
    onSelect(tabs[next].id);
    tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }
</script>

<header class="catalog-heading">
  <img class="brand-logo" src={barbuLogo} width="56" height="56" alt="" aria-hidden="true" />
  <div class="brand-wordmark"><h1>Barbu</h1><p>The king of cards</p></div>
  <button class="settings-menu" onclick={onSettings} aria-label="Settings" title="Settings" type="button"><Menu size={24} aria-hidden="true" /></button>
</header>
<div class="barbu-table-tabs home-tabs" role="tablist" aria-label="Home sections" style:--tab-count={tabs.length} bind:this={tablist}>
  {#each tabs as tab, index (tab.id)}
    <button id={`home-tab-${tab.id}`} aria-controls={`home-panel-${tab.id}`} aria-selected={active === tab.id}
      class:active={active === tab.id} tabindex={active === tab.id ? 0 : -1}
      onclick={() => onSelect(tab.id)} onkeydown={event => moveTab(event, index)} role="tab" type="button">{tab.label}</button>
  {/each}
</div>

<style>
  .catalog-heading { display: flex; align-items: center; gap: 16px; padding: 10px 4px 18px; }
  .brand-logo {
    display: block; width: 56px; height: 56px; flex: none; object-fit: contain;
    border-radius: 50%; outline: 1px solid #d5c79180; outline-offset: 3px;
    box-shadow: 0 3px 10px #08130d33;
  }
  .brand-wordmark { min-width: 0; }
  h1 { margin: 0; color: #f5f1cf; font-family: Georgia, "Times New Roman", serif; font-size: 2rem; font-weight: 700; line-height: 1.08; }
  .brand-wordmark p { margin: 3px 0 0; color: #c8d8ca; font-size: 0.8rem; line-height: 1.4; }
  .settings-menu { display: grid; place-items: center; flex: none; width: 44px; height: 44px; margin-left: auto; color: #f5f1cf; border: 1px solid #728a70; border-radius: 6px; background: #ffffff0d; }
  .settings-menu:hover { background: #ffffff18; }
  .home-tabs { margin-bottom: 16px; }
  .home-tabs button { min-height: 44px; padding-block: 6px; }
  button { cursor: pointer; }
  button:focus-visible { outline: 2px solid #f5f1cf; outline-offset: 2px; }
</style>
