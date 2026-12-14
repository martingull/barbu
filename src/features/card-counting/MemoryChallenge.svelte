<script lang="ts">
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardFace from "../../components/CardFace.svelte";
  import CardBack from "../../components/CardBack.svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import CharacterPortrait from "../../components/CharacterPortrait.svelte";
  import MatchStars from "../../components/MatchStars.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import { opponentProfiles, type OpponentProfile } from "../../domain/opponentProfiles";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { formatCardLabel, formatCardList } from "../../presentation/cardDisplay";
  import { scoreSeatLabel } from "../../presentation/scorePresentation";
  import { advanceMemoryChallenge, chooseMemoryLead, memoryChallengeLength, memoryChallengeScore, memoryChallengeStars,
    memoryChallengeTricks, outstandingHigherCards, playedHigherCards, recordMemoryChallenge, startMemoryChallenge, type MemoryChallenge } from "../../domain/cardMemoryChallenge";
  import { createMemoryChallengeStore } from "../../persistence/cardMemoryChallengeSave";
  import { untrack } from "svelte";

  let { initialSeed, nextSeed, onBack }: { initialSeed: number; nextSeed: () => number; onBack: () => void } = $props();
  const store = createMemoryChallengeStore(() => typeof localStorage === "undefined" ? undefined : localStorage);
  let records = $state(untrack(() => store.load() ?? {}));
  let profile = $state<OpponentProfile>("jack");
  let session = $state<MemoryChallenge | null>(null);
  let seed = untrack(() => initialSeed);
  let newBest = $state(false);
  let score = $derived(session ? memoryChallengeScore(session) : 0);
  let position = $derived(session?.positions[session.index]);
  let feedback = $derived(session?.phase === "feedback");
  let complete = $derived(session?.phase === "complete");
  let correct = $derived.by(() => {
    const current = position;
    return current && feedback ? current.choices.find(card => outstandingHigherCards(current, card).length === 0) : undefined;
  });
  let risky = $derived(correct ? position?.choices.find(card => card.id !== correct?.id) : undefined);
  let evidence = $derived(position && correct ? playedHigherCards(position, correct) : []);
  let missing = $derived(position && risky ? outstandingHigherCards(position, risky) : []);
  let observedTrick = $derived(position && session ? correct
    ? position.tricks.find(trick => trick.some(play => evidence.some(card => card.id === play.card.id))) ?? position.tricks[session.observation]
    : position.tricks[session.observation] : []);
  let chosen = $derived(session?.answers.at(-1)?.cardId);
  let roundRecord = $derived(records[profile]);
  let nextLevel = $derived(complete && score === memoryChallengeLength
    ? opponentProfiles[opponentProfiles.indexOf(profile) + 1] : undefined);
  let replayLabel = $derived(roundRecord && roundRecord.best < memoryChallengeLength
    ? `Beat your ${roundRecord.best}/${memoryChallengeLength}` : "Play again");

  function start(level = profile) {
    profile = level;
    session = startMemoryChallenge(seed, level);
    seed = nextSeed();
    newBest = false;
  }
  function advance() {
    if (!session) return;
    const next = advanceMemoryChallenge(session);
    if (session.phase !== "complete" && next.phase === "complete") {
      newBest = memoryChallengeScore(next) > (records[profile]?.best ?? 0);
      records = recordMemoryChallenge(records, next);
      try { store.write(records); } catch { /* Keep the result available for this visit. */ }
    }
    session = next;
  }
</script>

<TablePlaySurface flowLayout showTable={false} mode={!session || complete ? "result" : "play"}
  surfaceClassName="counting-surface read-table" ariaLabel="Read the Table challenge" title="Read the Table"
  eyebrow="Card Counting I" statusLabel={session ? "Score" : "Challenge"} statusValue={session ? `${score} / ${memoryChallengeLength}` : `${memoryChallengeLength} rounds`}
  tableAriaLabel="Memory observation" tableCards={[]} panelAriaLabel="Memory challenge game" {onBack}>
  {#snippet panel()}
    {#if !session}
      <section class="challenge-setup">
        <h2>Find the winning lead</h2>
        <p>Watch the tricks. Remember which high cards have gone, then choose the lead that cannot be beaten. There are no trumps.</p>
        <fieldset>
          <legend>Difficulty</legend>
          <div class="difficulty-grid">
            {#each opponentProfiles as level}
              {@const persona = opponentProfilePresentation(level)}
              <label class:chosen={profile === level}>
                <input type="radio" name="memory-difficulty" value={level} checked={profile === level} onchange={() => { profile = level; }} />
                <CharacterPortrait character={persona.character} size={48} />
                <strong>{persona.title}</strong><small>{persona.difficulty} · {memoryChallengeTricks[level]} {level === "jack" ? "trick" : "tricks"}</small>
                <MatchStars stars={records[level] ? memoryChallengeStars(records[level]!.best) : 0} />
                <small>{records[level] ? `Best ${records[level]!.best}/${memoryChallengeLength}` : "Not played"}</small>
              </label>
            {/each}
          </div>
        </fieldset>
      </section>
      <div class="action-row"><button class="secondary-action" type="button" onclick={onBack}>Table</button><button class="primary-action" type="button" onclick={() => start()}>Start challenge</button></div>
    {:else if complete}
      <section class="challenge-result" aria-label="Memory challenge result">
        <GameResult game="Read the Table" title={score === memoryChallengeLength ? "Perfect memory" : "Challenge complete"}
          summary={nextLevel ? `Ready to track ${memoryChallengeTricks[nextLevel]} tricks at ${opponentProfilePresentation(nextLevel).difficulty.toLowerCase()} level?`
            : newBest ? "New personal best!" : `Another ${memoryChallengeLength} fresh positions are ready.`} />
        <MatchStars stars={memoryChallengeStars(score)} size={32} />
        <div class="challenge-stats"><div><small>Correct</small><strong>{score} / {memoryChallengeLength}</strong></div><div><small>Personal best</small><strong>{roundRecord?.best ?? score} / {memoryChallengeLength}</strong></div><div><small>Perfect runs</small><strong>{roundRecord?.perfect ?? 0}</strong></div></div>
        <div class="round-track" aria-label="Round results">{#each session.answers as answer, i}<span class:good={answer.correct} class:missed={!answer.correct} aria-label={`Round ${i + 1}: ${answer.correct ? "correct" : "missed"}`}>{i + 1}</span>{/each}</div>
      </section>
      <div class="action-row">
        <button class="secondary-action" type="button" onclick={() => { session = null; }}>Change level</button>
        {#if nextLevel}
          <button class="secondary-action" type="button" onclick={() => start()}>Play again</button>
          <button class="primary-action" type="button" onclick={() => start(nextLevel)}>Try {opponentProfilePresentation(nextLevel).title}</button>
        {:else}
          <button class="primary-action" type="button" onclick={() => start()}>{replayLabel}</button>
        {/if}
      </div>
    {:else if position}
      <div class="round-track" aria-label={`Round ${session.index + 1} of ${memoryChallengeLength}`}>
        {#each session.positions as _, i}<span class:current={i === session.index} class:good={session.answers[i]?.correct} class:missed={session.answers[i] && !session.answers[i].correct}>{i + 1}</span>{/each}
      </div>
      <div class="observation" aria-label="Memory observation">
        <h2>{session.phase === "observe" ? `Trick ${session.observation + 1} of ${position.tricks.length}` : correct ? `What made ${formatCardLabel(correct)} safe` : "Tricks hidden"}</h2>
        <div class="observed-row">
          {#each observedTrick as play}
            <figure><div class:played-evidence={evidence.some(card => card.id === play.card.id)}>{#if session.phase === "choose"}<CardBack decorative />{:else}<CardFace card={play.card} />{/if}</div><figcaption>{scoreSeatLabel(play.seat)}</figcaption></figure>
          {/each}
        </div>
      </div>
      <div class="challenge-copy" aria-live="polite">
        {#if correct && risky}
          <strong class:success={session.answers.at(-1)?.correct}>{session.answers.at(-1)?.correct ? "Good read!" : "Not guaranteed"}</strong>
          <p><b>{formatCardList(evidence)}</b> {evidence.length === 1 ? "is" : "are"} already out, so {formatCardLabel(correct)} is safe. <b>{formatCardList(missing)}</b> can still beat {formatCardLabel(risky)}.</p>
        {:else if session.phase === "observe"}
          <strong>Watch the high cards</strong><p>Which higher cards are already out? Keep these two possible leads in mind.</p>
        {:else}
          <strong>Which lead is a sure winner?</strong><p>South won the last trick. There are no trumps. Choose your lead.</p>
        {/if}
      </div>
      <div class="challenge-evidence-slot">
        {#if feedback}
          <details class="challenge-evidence"><summary>Review played cards</summary><div class="evidence-cards">{#each position.tricks.flat() as play}<CardFace card={play.card} />{/each}</div></details>
        {/if}
      </div>
      <CardChoiceHand cards={position.choices} ariaLabel="Possible leads" className="challenge-choices" cardClassName="challenge-card"
        readonly={session.phase !== "choose"} isPressed={card => feedback && card.id === chosen}
        getCardClasses={card => ({ "correct-choice": feedback && card.id === correct?.id, "missed-choice": feedback && card.id === chosen && card.id !== correct?.id })}
        onSelect={card => { if (session) session = chooseMemoryLead(session, card.id); }} />
      <div class="action-row">
        <button class="secondary-action" type="button" onclick={onBack}>Table</button>
        {#if session.phase === "observe"}<button class="primary-action" type="button" onclick={advance}>{session.observation + 1 === position.tricks.length ? "Choose lead" : "Next trick"}</button>
        {:else if feedback}<button class="primary-action" type="button" onclick={advance}>{session.index + 1 === memoryChallengeLength ? "Results" : "Next round"}</button>
        {:else}<button class="primary-action" type="button" disabled>Choose a card</button>{/if}
      </div>
    {/if}
  {/snippet}
</TablePlaySurface>

<style>
  .challenge-setup, .challenge-result { display: grid; gap: 12px; min-width: 0; }
  h2, p { margin: 0; line-height: 1.3; }
  h2 { font-size: 1rem; }
  p { font-size: .85rem; color: #e7eee1; }
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-size: .8rem; font-weight: 700; margin-bottom: 8px; }
  .difficulty-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 6px; }
  .difficulty-grid label { display: grid; justify-items: center; align-content: start; gap: 5px; position: relative; padding: 10px 4px; border: 1px solid #829587; border-radius: 6px; background: #203b30; cursor: pointer; text-align: center; }
  .difficulty-grid label.chosen { border-color: #e7c766; box-shadow: inset 0 0 0 1px #e7c766; background: #354b37; }
  .difficulty-grid input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  label:focus-within { outline: 2px solid #f5f1cf; }
  .difficulty-grid strong { min-height: 2.4em; display: grid; place-items: center; font-size: .82rem; }
  small { font-size: .73rem; color: #c1d1bf; }
  .round-track { display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 6px; }
  .round-track span { display: grid; place-items: center; height: 26px; border: 1px solid #829587; border-radius: 4px; color: #c1d1bf; font-weight: 700; font-size: .82rem; }
  .round-track .current { border-color: #e7c766; color: #e7c766; }
  .round-track .good { background: #e7c766; color: #18332a; border-color: #e7c766; }
  .round-track .missed { background: #60382f; color: #f5c2b6; border-color: #f0b3a8; }
  .observation { display: grid; gap: 8px; padding: 10px; background: #386652; border: 1px solid #7f9c86; border-radius: 6px; }
  .observation h2 { font-size: .82rem; }
  .observed-row { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 6px; max-width: 340px; margin-inline: auto; width: 100%; }
  figure { display: grid; gap: 4px; margin: 0; text-align: center; min-width: 0; }
  figure div { aspect-ratio: 5/7; width: 100%; max-width: 68px; margin-inline: auto; }
  figure div.played-evidence { outline: 2px solid #f5d77d; outline-offset: 1px; border-radius: 3px; }
  figcaption { font-size: .7rem; }
  .challenge-copy { display: grid; align-content: start; gap: 4px; min-height: 88px; }
  .challenge-copy strong { font-size: .94rem; color: #f5f1cf; }
  .challenge-copy strong.success { color: #e7c766; }
  .challenge-copy b { color: #f5f1cf; }
  :global(.challenge-choices) { display: flex; justify-content: center; gap: 14px; min-height: 100px; }
  :global(.app-shell.fixed-play-screen .read-table.flow-play .challenge-choices) { margin-top: auto; }
  :global(.app-shell.fixed-play-screen .read-table.flow-play .action-row) { margin-top: 0; }
  :global(.challenge-card) { width: 73px; height: 103px; padding: 3px; border: 2px solid #f5f1cf80; background: transparent; border-radius: 6px; }
  :global(button.challenge-card) { border-color: #f5f1cf; cursor: pointer; }
  :global(.challenge-card.correct-choice) { border-color: #e7c766; background: #e7c766; }
  :global(.challenge-card.missed-choice) { border-color: #f0b3a8; background: #60382f; }
  .challenge-evidence-slot { min-height: 26px; }
  .challenge-evidence { font-size: .8rem; }
  .challenge-evidence summary { cursor: pointer; padding-block: 6px; }
  .evidence-cards { display: grid; grid-template-columns: repeat(6,minmax(0,1fr)); gap: 4px; padding-block: 6px; }
  .evidence-cards :global(.card-face) { aspect-ratio: 5/7; max-width: 42px; height: auto; }
  .challenge-stats { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px; padding-block: 8px; border-block: 1px solid #ffffff26; }
  .challenge-stats div { display: grid; gap: 5px; }
</style>
