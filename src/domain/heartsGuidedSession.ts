import { heartsAvoidanceExample } from "./heartsLearning";
import { createHeartsSession, transitionHeartsSession, type HeartsSessionEvent } from "./heartsSession";

export function createHeartsGuidedSession(seed: number) {
  return { session: createHeartsSession(seed), example: null as ReturnType<typeof heartsAvoidanceExample> };
}

export function transitionHeartsGuidedSession(state: ReturnType<typeof createHeartsGuidedSession>, event: HeartsSessionEvent): ReturnType<typeof createHeartsGuidedSession> {
  if (event.type === "next-hand") return state;
  const session = transitionHeartsSession(state.session, event);
  if (session === state.session) return state;
  if (event.type === "replay") return { session, example: null };
  const example = event.type === "play-card" && state.session.fullHand !== session.fullHand
    ? heartsAvoidanceExample(state.session.fullHand, event.cardId) : null;
  return { session, example: example && (!state.example || (example.action === "queen" && state.example.action !== "queen"))
    ? example : state.example };
}
