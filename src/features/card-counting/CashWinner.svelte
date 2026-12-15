<script lang="ts">
  import { untrack } from "svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import CardFace from "../../components/CardFace.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardBack from "../../components/CardBack.svelte";
  import { advanceCashWinner, answerCashRecall, cashWinnerAction, cashWinnerLegalCards, cashWinnerLength, judgeCashWinner, playCashWinner, startCashWinner, type CashRecallAnswer } from "../../domain/cashWinner";
  import type { Seat } from "../../domain/types";
  import { memoryChallenges } from "../../games/cardCounting";
  import { formatCardLabel, formatCardList } from "../../presentation/cardDisplay";
  import { scoreSeatLabel } from "../../presentation/scorePresentation";
  import { suitNames } from "./countingPresentation";
  import { cashWinnerFeedback } from "./cashWinnerPresentation";

  let { initialSeed, nextSeed, best, onBack, onComplete }: {
    initialSeed: number; nextSeed: () => number; best?: number; onBack: () => void; onComplete: (score: number) => void;
  } = $props();
  const title = memoryChallenges[cashWinnerAction].title;
  const seatOrder: Seat[] = ["You", "Left", "Tutor", "Right"];
  const recallChoices: { id: CashRecallAnswer; label: string }[] = [
    { id: "safe", label: "Nothing" }, { id: "higher", label: "Higher card" }, { id: "trump", label: "Trump" }
  ];
  let run = $state.raw(untrack(() => startCashWinner(initialSeed)));
  let selected = $state("");
  let proofTrick = $state(1);
  let position = $derived(run.positions[run.index]);
  let legal = $derived(cashWinnerLegalCards(run));
  let judging = $derived(run.phase === "judge");
  let reviewing = $derived(run.phase === "review");
  let finished = $derived(run.phase === "complete");
  let tricks = $derived(run.history.length);
  let score = $derived(run.results.filter(Boolean).length);
  let remembered = $derived(position.kind === "recall" && run.phase !== "recall"
    ? position.observations[reviewing ? proofTrick : run.observation] : undefined);
  let shownProof = $derived(reviewing ? position.kind === "sweep" ? run.history[proofTrick] : remembered : undefined);
  let targetCards = $derived(shownProof?.cards ?? remembered?.cards ?? run.trick);
  let winner = $derived(shownProof?.winner ?? remembered?.winner ?? (reviewing ? run.history.at(-1)?.winner : undefined));
  let feedback = $derived(finished ? null : cashWinnerFeedback(run));

  function advance() {
    const next = advanceCashWinner(run);
    if (run.phase !== "complete" && next.phase === "complete") onComplete(score);
    run = next;
    selected = "";
  }

  function play() {
    run = playCashWinner(run, selected);
    selected = "";
  }

  function judge(guaranteed: boolean) {
    proofTrick = 1;
    run = judgeCashWinner(run, guaranteed);
  }

  function recall(choice: CashRecallAnswer) {
    proofTrick = 0;
    run = answerCashRecall(run, choice);
  }
</script>

<TablePlaySurface {title} flowLayout showTable={false} surfaceClassName="counting-surface cash-winner"
  mode={finished ? "result" : "play"} ariaLabel="Cash your winner challenge" statusLabel={finished ? "Solved" : "Round"}
  statusValue={`${finished ? score : run.index + 1} / ${cashWinnerLength}`} tableAriaLabel="Cash your winner table"
  tableCards={[]} panelAriaLabel="Cash your winner game" {onBack}>
  {#snippet panel()}
    {#if finished}
      <section class="cash-result" aria-label="Cash your winner result">
        <GameResult game={title} title={score === cashWinnerLength ? "All winners cashed" : "Challenge complete"}
          summary={`${score} of ${cashWinnerLength} endings solved. Personal best: ${best ?? score} of ${cashWinnerLength}.`} />
        <div class="cash-rounds" aria-label="Round results">
          {#each run.results as solved, index}
            <span class:solved aria-label={`Round ${index + 1}: ${solved ? "solved" : "missed"}`}>{index + 1}</span>
          {/each}
        </div>
      </section>
      <div class="action-row"><button class="secondary-action" type="button" onclick={onBack}>Table</button>
        <button class="primary-action" type="button" onclick={() => { run = startCashWinner(nextSeed()); selected = ""; }}>Play again</button></div>
    {:else}
      <div class="cash-context">
        <strong>Whist · Trump: {suitNames[position.trump]}</strong>
        <span>{position.kind === "promote" ? "Win both tricks" : position.kind === "ruff" ? "Win all three tricks"
          : position.kind === "recall" ? "Remember the threats" : position.kind === "entry" ? "Partner's winner" : "Judge the sweep"}</span>
      </div>
      <div class="cash-clues" aria-label="Cards to track">
        {#if position.kind === "promote"}
          <span>Only {suitNames[position.high.suit].slice(0, -1)} outside your hand: <b>{formatCardLabel(position.blocked)}</b></span>
          <span>All trumps are gone.</span>
        {:else if position.kind === "ruff"}
          <span>West holds the last outside trump: <b>{formatCardLabel(position.outsideTrump)}</b></span>
          <span>West is out of {suitNames[position.sideWinner.suit]}. <b>{formatCardLabel(position.higherSide)}</b> is gone.</span>
        {:else if position.kind === "sweep"}
          <span>Outside trumps: <b>{formatCardList(position.outside)}</b>. North is out of trumps.</span>
          <span><b>{formatCardLabel({ rank: "A", suit: position.sideWinner.suit })}</b> is gone.</span>
          <span>{position.knownPlain.Left && position.knownPlain.Right
            ? `West holds ${formatCardLabel(position.knownPlain.Left)}; East holds ${formatCardLabel(position.knownPlain.Right)}.`
            : "No other hands are known."}</span>
        {:else if position.kind === "recall"}
          <span>Before these tricks, two cards could stop <b>{formatCardLabel(position.sideWinner)}</b>:</span>
          <span>Higher card: <b>{formatCardLabel(position.higherSide)}</b> · Outside trump: <b>{formatCardLabel(position.outsideTrump)}</b></span>
        {:else}
          <span>North is your partner. North holds <b>{formatCardLabel(position.partnerEntry)}</b> and the highest remaining {suitNames[position.sideWinner.suit].slice(0, -1)}, <b>{formatCardLabel(position.sideWinner)}</b>.</span>
          <span>West and East each hold one low trump.</span>
        {/if}
      </div>
      {#if !judging}
      <section class="cash-observation" aria-label="Cash your winner cards">
        <h2>{position.kind === "recall" ? run.phase === "recall" ? "Tricks hidden"
          : `${reviewing ? "Review" : "Watch"}: trick ${(reviewing ? proofTrick : run.observation) + 1} of 2`
          : shownProof ? `Example: trick ${proofTrick + 1} of 2` : `Trick ${reviewing ? tricks : tricks + 1} of ${position.hands.You.length}`}</h2>
        <div class="cash-slots">
          {#each seatOrder as seat}
            {@const card = targetCards.find(play => play.seat === seat)?.card}
            <figure>
              <div class:won={seat === winner && position.kind !== "recall"}
                class:clue-card={position.kind === "recall" && reviewing && (card?.id === position.higherSide.id || card?.id === position.outsideTrump.id)}>
                {#if card}<CardFace {card} />{:else if run.phase === "recall"}<CardBack decorative />{/if}
              </div>
              <figcaption>{scoreSeatLabel(seat)}{seat === targetCards[0]?.seat ? " · led" : ""}</figcaption>
            </figure>
          {/each}
        </div>
      </section>
      {/if}
      {#if feedback}<div class="cash-feedback" aria-live="polite"><strong>{feedback.title}</strong><p>{feedback.detail}</p></div>{/if}
      {#if shownProof}
        <div class="cash-proof" role="group" aria-label="Example trick">
          <button class="secondary-action" type="button" aria-pressed={proofTrick === 0} onclick={() => { proofTrick = 0; }}>{position.kind === "recall" ? "First trick" : "Trump lead"}</button>
          <button class="secondary-action" type="button" aria-pressed={proofTrick === 1} onclick={() => { proofTrick = 1; }}>{position.kind === "recall" ? "Second trick" : "Side lead"}</button>
        </div>
      {:else if run.phase === "recall"}
        <div class="cash-recall-choices" role="group" aria-label="Remaining threat">
          {#each recallChoices as choice}<button class="secondary-action" type="button" onclick={() => recall(choice.id)}>{choice.label}</button>{/each}
        </div>
      {:else}
        <CardChoiceHand cards={run.hands.You} ariaLabel="Your ending hand" className="cash-hand" cardClassName="cash-hand-card"
          readonly={run.phase !== "play"} isPressed={card => selected === card.id} onSelect={card => {
            if (legal.some(allowed => allowed.id === card.id)) selected = card.id;
          }} />
      {/if}
      <div class="action-row">
        <button class="secondary-action" type="button" onclick={onBack}>Table</button>
        {#if judging}
          <button class="secondary-action" type="button" onclick={() => judge(false)}>Not guaranteed</button>
          <button class="primary-action" type="button" onclick={() => judge(true)}>Guaranteed</button>
        {:else if run.phase === "play"}
          <button class="primary-action" type="button" disabled={!legal.some(card => card.id === selected)} onclick={play}>Play card</button>
        {:else if run.phase === "observe"}
          <button class="primary-action" type="button" onclick={advance}>{run.observation === 0 ? "Next trick" : "Answer from memory"}</button>
        {:else if run.phase !== "recall"}
          <button class="primary-action" type="button" onclick={advance}>
            {position.kind !== "recall" && run.hands.You.length ? "Next trick" : run.index + 1 === cashWinnerLength ? "Results" : "Next round"}
          </button>
        {/if}
      </div>
    {/if}
  {/snippet}
</TablePlaySurface>

<style>
  .cash-context { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; font-size: .8rem; }
  .cash-clues { display: grid; gap: 4px; font-size: .8rem; color: #ecf3e6; }
  .cash-observation { display: grid; gap: 6px; padding: 8px; background: #386652; border: 1px solid #7f9c86; border-radius: 6px; }
  h2, p { margin: 0; line-height: 1.25; }
  h2 { font-size: .85rem; }
  .cash-slots { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; width: 100%; max-width: 400px; margin-inline: auto; }
  figure { display: grid; gap: 4px; justify-items: center; margin: 0; min-width: 0; }
  figure div { width: min(100%, 62px); aspect-ratio: 5/7; border-radius: 3px; }
  figure div:empty { border: 1px dashed #c2d7c780; }
  figure div:is(.won, .clue-card) { outline: 2px solid #e7c766; outline-offset: 1px; }
  :global(.cash-slots .card-face) { width: 100%; height: auto; aspect-ratio: 5/7; }
  figcaption { font-size: .72rem; }
  .cash-feedback { display: grid; gap: 4px; min-height: 72px; align-content: start; }
  .cash-feedback strong { color: #f5f1cf; font-size: .94rem; }
  .cash-feedback p { font-size: .83rem; }
  :global(.cash-hand) { display: flex; justify-content: center; gap: 8px; min-height: 92px; }
  :global(.cash-hand-card) { width: 62px; height: 87px; padding: 0; background: transparent; border: 1px solid transparent; border-radius: 4px; }
  :global(button.cash-hand-card) { cursor: pointer; border-color: #829587; }
  :global(.cash-hand-card:focus-visible) { outline: 2px solid #f5f1cf; outline-offset: 2px; }
  :global(.cash-hand-card[aria-pressed="true"]) { outline: 3px solid #e7c766; outline-offset: 2px; }
  :global(.cash-hand.has-selection .cash-hand-card[aria-pressed="false"]) { opacity: .55; }
  :global(.cash-hand-card .card-face) { width: 100%; height: auto; aspect-ratio: 5/7; }
  :global(.app-shell.fixed-play-screen .table-play-surface.cash-winner.flow-play.compact-play.table-hidden .table-play-panel) { justify-content: flex-start; }
  :global(.app-shell.fixed-play-screen .table-play-surface.cash-winner.compact-result.table-hidden),
  :global(.app-shell.fixed-play-screen .table-play-surface.cash-winner.compact-result.table-hidden .table-play-panel) { flex: 1 0 auto; }
  :global(.app-shell.fixed-play-screen .table-play-surface.cash-winner.compact-result.table-hidden .action-row) { margin-top: auto; }
  .cash-result { display: grid; gap: 12px; }
  .cash-rounds { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 6px; }
  .cash-rounds span { display: grid; place-items: center; padding: 6px; border: 1px solid #a3857c; border-radius: 4px; }
  .cash-rounds .solved { color: #18332a; background: #e7c766; border-color: #e7c766; }
  .cash-proof { display: flex; justify-content: center; gap: 8px; }
  .cash-proof button { min-height: 44px; }
  .cash-proof button[aria-pressed="true"] { background: #e7c766; border-color: #e7c766; color: #18332a; }
  .cash-recall-choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .cash-recall-choices button { min-height: 44px; padding-inline: 4px; }
  @media (max-height: 640px) {
    figure div { max-width: 48px; }
    .cash-feedback { min-height: 58px; }
    :global(.cash-hand) { min-height: 80px; }
    :global(.cash-hand-card) { width: 55px; height: 77px; }
    :global(.app-shell.fixed-play-screen .table-play-surface.cash-winner.flow-play.compact-play .table-play-panel) { gap: 6px; }
  }
</style>
