import { writable } from "svelte/store";
import type { LearningEntry } from "./featureServices";
import type { LearnPathStep, TableMode } from "../games/tableFactory";
import type { GuidedHandRecommendation, GuidedLessonSuggestion } from "../presentation/guidedLearning";

export function createGuidedLearningNavigation(nextSeed: () => number, onTable: (tab: TableMode) => void) {
  const store = writable<{ seed: number | null; entry?: LearningEntry }>({ seed: null });
  function route(tab: TableMode, entry?: LearningEntry) {
    store.set({ seed: null, entry });
    onTable(tab);
  }
  return { subscribe: store.subscribe,
    start: () => store.set({ seed: nextSeed() }),
    back: () => route("guided"), play: () => route("play"),
    lesson: (action: string) => route("learn", { kind: "exercise", action }),
    consumeEntry: () => store.update(state => ({ ...state, entry: undefined })) };
}

export function guidedLessonRecommendation(steps: readonly LearnPathStep[], suggestion: GuidedLessonSuggestion,
  onLesson?: (action: string) => void): GuidedHandRecommendation | undefined {
  const step = steps.find(step => (step.exerciseAction ?? step.action) === suggestion.action || step.lessonId === suggestion.action);
  return step && onLesson ? { label: suggestion.followUp ? "Try a fresh trick" : `Practise ${step.title}`, summary: suggestion.summary,
    onOpen: () => onLesson(suggestion.followUp ?? suggestion.action) } : undefined;
}

// Guided hands deliberately have no persistence or course-completion callbacks.
export function createGuidedHandFeature<Session, Event>(seed: number, adapter: {
  create: (seed: number) => Session;
  transition: (session: Session, event: Event) => Session;
  replay: (session: Session) => Session;
}) {
  let state = { session: adapter.create(seed), selectedCardId: "", error: "" };
  const store = writable(state);
  function change(update: (session: Session) => Session) {
    try { state = { session: update(state.session), selectedCardId: "", error: "" }; }
    catch (error) { state = { ...state, error: error instanceof Error ? error.message : "Unable to play this card." }; }
    store.set(state);
  }
  return {
    subscribe: store.subscribe,
    select(id: string) { state = { ...state, selectedCardId: id, error: "" }; store.set(state); },
    dispatch(event: Event) { change(session => adapter.transition(session, event)); },
    replay() { change(adapter.replay); }
  };
}
