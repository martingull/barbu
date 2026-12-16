<script lang="ts">
  import { untrack } from "svelte";
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardFace from "../../components/CardFace.svelte";
  import LearningCoach from "../../components/LearningCoach.svelte";
  import MemoryPrompt from "./MemoryPrompt.svelte";
  import { memorySkills, memorySkillSteps, evaluateMemorySkill, type MemorySkillAction } from "../../lessons/card-counting/skills";
  import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../domain/learningSession";
  import type { MemoryAnswer } from "../../domain/cardCountingQuestions";
  import type { CustomExerciseContext } from "../featureServices";
  import { teachingLabels } from "../../lessons/learningPresentation";
  import { scoreSeatLabel } from "../../presentation/scorePresentation";
  import type { HapticFeedback } from "../hapticFeedback";

  let { action, onBack, onComplete, haptics }: {
    action: MemorySkillAction; onBack: () => void; onComplete: CustomExerciseContext["onComplete"]; haptics: HapticFeedback;
  } = $props();
  let session = $state(untrack(() => createLearningSession<ReturnType<typeof memorySkillSteps>[number], ReturnType<typeof evaluateMemorySkill>["result"], ReturnType<typeof evaluateMemorySkill>["review"]>(memorySkillSteps(action))));
  let observing = $state(true);
  let groupIndex = $state(0);
  let answer = $state<MemoryAnswer | null>(null);
  let position = $derived(session.steps[session.index]);
  let skill = $derived(memorySkills.find(skill => skill.action === action)!);
  let checked = $derived(session.phase === "feedback");
  function select(value: MemoryAnswer) {
    if (observing || checked || value === answer) return;
    answer = value;
    haptics.emit("selection");
  }
  function check() {
    if (answer === null || observing || checked) return;
    const { result, review } = evaluateMemorySkill(action, position, answer);
    const next = checkLearningAnswer(session, result, review);
    if (next === session) return;
    session = next;
    haptics.emit(result.clean ? "success" : "play");
  }
  function next() {
    session = advanceLearningSession(session);
    if (session.phase === "complete") onComplete(session.results, session.reviews);
    else { observing = true; groupIndex = 0; answer = null; }
  }
  function nextGroup() { if (groupIndex + 1 < position.tricks.length) groupIndex++; else observing = false; }
</script>

<TablePlaySurface flowLayout showTable={false} surfaceClassName="counting-surface memory-skill" title={skill.screenTitle}
  ariaLabel="Memory technique" eyebrow="Card Counting I" statusLabel="Decision" statusValue={`${session.index + 1} of ${session.steps.length}`}
  tableAriaLabel="Memory observation" tableCards={[]} panelAriaLabel="Memory technique decision" {onBack}>
  {#snippet panel()}
    {#if position.ownCards.length}
      <section class="memory-own" aria-label="Your known cards">
        <h2>Your {action === "count-remaining" ? "cards of this suit" : "card"}</h2>
        <div class="memory-cards">{#each position.ownCards as card}<CardFace {card} />{/each}</div>
      </section>
    {/if}
    {#if observing}
      <section class="memory-observation" aria-label="Observed cards">
        <p class="stage">{teachingLabels[position.teaching.stage]}</p>
        <LearningCoach character="jack" compact message={position.teaching.guidance ?? "Study the cards, then answer from memory."} />
        <p>{position.question.prompt}</p>
          <div class="memory-group">
            <h2>{action === "find-voids" ? "Clue from the trick" : `Group ${groupIndex + 1} of ${position.tricks.length}`}</h2>
            <div class="memory-cards">{#each position.tricks[groupIndex] as play, i}<figure><CardFace card={play.card} />
              {#if action === "find-voids"}<figcaption>{scoreSeatLabel(play.seat)}{i === 0 ? " · led" : ""}</figcaption>{/if}</figure>{/each}</div>
          </div>
      </section>
    {:else}
      <MemoryPrompt question={position.question} {answer} {checked} heading="" caption={teachingLabels[position.teaching.stage]}
        feedback={`${session.results.at(-1)?.clean ? "Correct. " : ""}${position.explanation}`}
        labels={{ target: "Target card", count: "Memory count answers", specific: "Memory card answers", seen: "Observed cards" }}
        cards={position.tricks.flat().map(play => play.card)}
        captions={action === "find-voids" ? Object.fromEntries(position.tricks[0].map((play, i) => [play.card.id, `${scoreSeatLabel(play.seat)}${i === 0 ? " · led" : ""}`])) : undefined}
        onAnswer={select} />
    {/if}
    <div class="action-row">
      <button class="secondary-action" type="button" onclick={onBack}>Table</button>
      {#if observing}<button class="primary-action" type="button" onclick={nextGroup}>{groupIndex + 1 < position.tricks.length ? "Next group" : "Answer memory"}</button>
      {:else if !checked}<button class="primary-action" type="button" disabled={answer === null} onclick={check}>Check memory</button>
      {:else}<button class="primary-action" type="button" onclick={next}>{position.followUp && !session.results.at(-1)?.clean ? "Try another example" : session.index === session.steps.length - 1 ? "Finish topic" : "Next decision"}</button>{/if}
    </div>
  {/snippet}
</TablePlaySurface>

<style>
  .memory-own, .memory-observation, .memory-group { display: grid; gap: 8px; min-width: 0; }
  .memory-own { grid-template-columns: minmax(0, 84px) minmax(0, 1fr); align-items: center; padding-bottom: 8px; border-bottom: 1px solid #ffffff26; }
  .memory-own .memory-cards { grid-template-columns: repeat(3, minmax(0, 1fr)); max-width: 180px; }
  .memory-own .memory-cards :global(.card-face) { max-width: 48px; }
  .memory-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; max-width: 280px; }
  .memory-cards :global(.card-face) { width: min(100%, 54px); height: auto; aspect-ratio: 5 / 7; }
  .memory-cards figure { margin: 0; min-width: 0; }
  .memory-cards figcaption { font-size: 0.7rem; line-height: 1.2; margin-top: 4px; overflow-wrap: anywhere; }
  h2, p { margin: 0; font-size: 0.85rem; line-height: 1.35; }
  .stage { color: #e7c766; font-weight: 700; }
</style>
