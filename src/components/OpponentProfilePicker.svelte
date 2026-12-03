<script lang="ts">
  import CharacterPortrait from "./CharacterPortrait.svelte";
  import MatchStars from "./MatchStars.svelte";
  import { opponentProfiles, type OpponentProfile } from "../domain/opponentProfiles";
  import type { OpponentMatchRecord } from "../domain/matchRecords";
  import { opponentProfilePresentation } from "../presentation/opponentProfiles";
  let { selected, onChange, records, unit = "match" }: { selected: OpponentProfile; onChange: (profile: OpponentProfile) => void;
    unit?: "match" | "board";
    records?: Record<OpponentProfile, OpponentMatchRecord> } = $props();
</script>

<fieldset class="opponent-picker">
  <legend>New {unit} opponents</legend>
  <div class="opponents">
    {#each opponentProfiles as profile}
      {@const persona = opponentProfilePresentation(profile)}
      <label class:chosen={selected === profile}>
        <input type="radio" name="opponent-profile" value={profile} checked={selected === profile}
          aria-label={`${persona.title}, ${persona.difficulty}`} onchange={() => onChange(profile)} />
        <span class="selection-dot" aria-hidden="true"></span>
        <CharacterPortrait character={persona.character} size={48} />
        <strong>{persona.title}</strong>
        <small>{persona.difficulty}</small>
        {#if records}
          {@const record = records[profile]}
          <span class="opponent-progress" aria-label={`${persona.title} progress`}>
            <MatchStars stars={record.bestStars} size={15} label={`Best ${unit}: ${record.bestStars} of 3 stars`} />
            <small class:beaten={record.wins > 0}>{record.wins ? unit === "board" ? "Successful board" : "Beaten" : record.matches ? unit === "board" ? "Keep practising" : "Not beaten" : "Not played"}</small>
          </span>
        {/if}
      </label>
    {/each}
  </div>
</fieldset>

<style>
  .opponent-picker { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { margin-bottom: 8px; font-size: .8rem; font-weight: 700; color: #f5f1cf; }
  .opponents { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  label { display: grid; position: relative; justify-items: center; align-content: center; gap: 4px; min-width: 0; padding: 11px 3px 9px; border: 1px solid #829587; border-radius: 6px; background: #203b30; color: #f5f1cf; cursor: pointer; }
  label.chosen { border-color: #e7c766; background: #354b37; box-shadow: inset 0 0 0 1px #e7c766; }
  input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  label:focus-within { outline: 2px solid #f5f1cf; outline-offset: 2px; }
  .selection-dot { position: absolute; top: 6px; right: 6px; width: 12px; height: 12px; border-radius: 50%; border: 1px solid #a6b5a7; }
  .chosen .selection-dot { background: #e7c766; border-color: #e7c766; box-shadow: inset 0 0 0 2px #354b37; }
  strong { display: grid; place-items: center; width: 100%; min-height: 2.4em; text-align: center; font-size: .9rem; line-height: 1.2; overflow-wrap: anywhere; }
  small { color: #cedaca; font-size: .75rem; }
  .opponent-progress { display: grid; justify-items: center; gap: 3px; margin-top: 4px; }
  .opponent-progress small { font-size: .67rem; line-height: 1.2; text-align: center; }
  .opponent-progress .beaten { color: #e7c766; font-weight: 700; }
</style>
