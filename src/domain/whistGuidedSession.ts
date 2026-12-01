import { whistLearningPosition, whistMissedLastSeatWin } from "./whistLearning";
import { createWhistSession, transitionWhistSession, type WhistSessionEvent } from "./whistSession";

export function createWhistGuidedSession(seed: number) {
  return { session: createWhistSession(seed), example: null as ReturnType<typeof whistMissedLastSeatWin> };
}

export function transitionWhistGuidedSession(state: ReturnType<typeof createWhistGuidedSession>, event: WhistSessionEvent): ReturnType<typeof createWhistGuidedSession> {
  if (event.type === "next-hand" || event.type === "replay") return state;
  const session = transitionWhistSession(state.session, event);
  if (session === state.session) return state;
  const example = !state.example && event.type === "play-card" && state.session.fullHand !== session.fullHand
    ? whistMissedLastSeatWin(whistLearningPosition(state.session.fullHand), event.cardId) : state.example;
  return { session, example };
}
