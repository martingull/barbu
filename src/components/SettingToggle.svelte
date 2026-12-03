<script lang="ts">
  let { enabled, label, ariaLabel = label, onChange }: {
    enabled: boolean; label: string; ariaLabel?: string; onChange: (value: boolean) => void;
  } = $props();
</script>

<button class="setting-toggle" role="switch" aria-checked={enabled}
  aria-label={ariaLabel} onclick={() => onChange(!enabled)} type="button">
  <span>{label}</span>
  <span class="switch-track" class:enabled aria-hidden="true"><span></span></span>
</button>

<style>
  .setting-toggle { display: flex; width: 100%; min-height: 40px; gap: 8px; align-items: center; justify-content: space-between; padding: 6px 10px; background: #203b30; color: #f5f1cf; border: 1px solid #829587; border-radius: 6px; font-size: .8rem; font-weight: 700; text-align: left; }
  .switch-track { display: flex; width: 32px; height: 18px; flex: none; align-items: center; padding: 2px; background: #486255; border: 1px solid #a6b5a7; border-radius: 10px; }
  .switch-track.enabled { background: #e7c766; border-color: #e7c766; justify-content: flex-end; }
  .switch-track > span { width: 12px; height: 12px; border-radius: 50%; background: #f5f1cf; }
  .switch-track.enabled > span { background: #203b30; }
  .setting-toggle:focus-visible { outline: 2px solid #f5f1cf; outline-offset: 2px; }
</style>
