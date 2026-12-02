import type { Card } from "./types";
import { advanceCanastaOpponents, canastaObservation, type CanastaObservation } from "./canastaPolicy";
import { completedCanastas, canastaTeam, canastaValue, isCanastaWild, deadCanastaRank, canastaSideScoring } from "./canastaRules";
import { canastaMeldChanges, type CanastaMeldChange } from "./canastaMeldPreview";
import { createCanastaSession, transitionCanastaSession, replayCanastaHand, canastaNeedsThrees, legalCanastaDiscards,
  type CanastaAction, type CanastaSession } from "./canastaSession";

type PlayerAction = Exclude<CanastaAction, { type: "next" }>;
export type CanastaGuidedEvent = PlayerAction | { type: "continue" };
export type CanastaGuidedMoment = {
  action: PlayerAction; cards: Card[]; before: number; after: number;
  canastasBefore: number; canastasAfter: number; opened: boolean; pileCount: number;
  nextPhase: CanastaSession["hand"]["phase"]; needsThrees: boolean; exposedThree: boolean; endedHand: boolean;
  meldChanges: CanastaMeldChange[];
  discard: ReturnType<typeof canastaDiscardLearning>;
  comparison?: CanastaDiscardComparison;
};
export type CanastaGuidedSession = { session: CanastaSession; review: CanastaGuidedMoment | null; moments: CanastaGuidedMoment[] };

export function createCanastaGuidedSession(seed: number): CanastaGuidedSession {
  return { session: advanceCanastaOpponents(createCanastaSession(seed)), review: null, moments: [] };
}

export function transitionCanastaGuidedSession(state: CanastaGuidedSession, event: CanastaGuidedEvent): CanastaGuidedSession {
  if (event.type === "continue") return state.review ? { ...state, review: null } : state;
  if (state.review || state.session.hand.phase === "complete") return state;
  if (state.session.hand.turn !== 0) throw Error("Wait for your turn.");
  const played = transitionCanastaSession(state.session, event);
  const session = advanceCanastaOpponents(played);
  const moment = canastaLearningMoment(state.session, played, session);
  return { session, review: session.hand.phase === "complete" ? null : moment, moments: [...state.moments, moment] };
}

function canastaLearningMoment(previous: CanastaSession, played: CanastaSession, session: CanastaSession): CanastaGuidedMoment {
  const before = previous.hand, after = played.hand, event = played.events.at(-1) as PlayerAction;
  const visible = event.type === "draw" || event.type === "expose"
    ? after.hands[0].filter(card => !before.hands[0].some(old => old.id === card.id))
    : before.hands[0].filter(card => !after.hands[0].some(next => next.id === card.id));
  const observation = event.type === "discard" ? canastaObservation(previous) : null;
  return {
    action: event, cards: visible, before: before.hands[0].length, after: after.hands[0].length,
    canastasBefore: completedCanastas(before.sides[0]), canastasAfter: completedCanastas(after.sides[0]),
    opened: !before.sides[0].opened && after.sides[0].opened, pileCount: before.discards.length,
    nextPhase: session.hand.phase,
    needsThrees: session.hand.phase !== "complete" && canastaNeedsThrees(session.hand),
    exposedThree: after.sides[0].threes.length > before.sides[0].threes.length,
    endedHand: after.phase === "complete",
    meldChanges: event.type === "meld" || event.type === "pickup" ? canastaMeldChanges(before.sides[0], after.sides[0]) : [],
    discard: event.type === "discard" && observation ? canastaDiscardLearning(observation, event.cardId) : null,
    comparison: event.type === "discard" && observation ? canastaDiscardComparison(observation, event.cardId) : undefined
  };
}

// Use accepted actions, not a fresh run of the computer policy. Review only the
// completed hand, even when the match save contains earlier deals.
export function canastaCompletedMoments(session: CanastaSession): CanastaGuidedMoment[] {
  if (session.hand.phase !== "complete") return [];
  let replay = replayCanastaHand(session);
  const moments: CanastaGuidedMoment[] = [];
  let pending: { before: CanastaSession; played: CanastaSession } | undefined;
  for (const event of session.events.slice(replay.events.length)) {
    if (replay.hand.turn === 0 && pending) {
      moments.push(canastaLearningMoment(pending.before, pending.played, replay));
      pending = undefined;
    }
    const next = transitionCanastaSession(replay, event);
    if (replay.hand.turn === 0) pending = { before: replay, played: next };
    replay = next;
  }
  if (pending) moments.push(canastaLearningMoment(pending.before, pending.played, replay));
  return moments;
}

export function replayCanastaGuidedSession(state: CanastaGuidedSession) {
  return createCanastaGuidedSession(state.session.initialSeed);
}

// Only the acting player's cards and public melds inform a proposed discard.
export function canastaDiscardLearning(observation: CanastaObservation, selectedId: string) {
  const hand = observation.hand, cards = hand.hands[hand.turn], team = canastaTeam(hand.turn), side = hand.sides[team];
  const card = cards.find(card => card.id === selectedId);
  if (hand.phase !== "play" || !card) return null;
  const legal = legalCanastaDiscards(hand).some(legal => legal.id === card.id);
  const remaining = cards.filter(held => held.id !== card.id);
  let meldChanges: CanastaMeldChange[] = [];
  if (side.melds.some(meld => meld.rank === (isCanastaWild(card) ? "Wild" : card.rank))) {
    try {
      const melded = transitionCanastaSession(observation, { type: "meld", groups: [
        { rank: isCanastaWild(card) ? "Wild" : card.rank, cardIds: [card.id] }
      ] });
      meldChanges = canastaMeldChanges(side, melded.hand.sides[team]);
    } catch { /* A matching meld alone does not guarantee a legal addition. */ }
  }
  const heldPenalty = (held: Card[]) => canastaSideScoring(side, [held], false).items
    .filter(item => item.reason === "held_danger").reduce((sum, item) => sum - item.points, 0);
  return { card, legal, points: canastaValue(card), matchingLeft: remaining.filter(held => held.rank === card.rank).length,
    closedRank: deadCanastaRank(hand.sides, card.rank), meldChanges,
    heldPenaltyBefore: heldPenalty(cards), heldPenaltyAfter: heldPenalty(remaining) };
}

type DiscardFacts = NonNullable<ReturnType<typeof canastaDiscardLearning>>;
export type CanastaDiscardComparison = { kind: "held-danger" | "closed-rank" | "keep-support"; actual: DiscardFacts; alternative: DiscardFacts };
export type CanastaDiscardGoal = CanastaDiscardComparison["kind"];

export function canastaDiscardComparison(observation: CanastaObservation, selectedId: string): CanastaDiscardComparison | undefined {
  const actual = canastaDiscardLearning(observation, selectedId);
  if (!actual?.legal) return;
  const alternatives = legalCanastaDiscards(observation.hand).filter(card => card.id !== selectedId)
    .map(card => canastaDiscardLearning(observation, card.id)!).sort((a,b) => a.card.id.localeCompare(b.card.id));
  const danger = alternatives.filter(choice => choice.heldPenaltyAfter < actual.heldPenaltyAfter)
    .sort((a,b) => a.heldPenaltyAfter - b.heldPenaltyAfter)[0];
  if (danger) return { kind: "held-danger", actual, alternative: danger };
  const supported = (choice: DiscardFacts) => !choice.closedRank && (choice.matchingLeft > 0 || choice.meldChanges.length > 0);
  const equallyExposed = alternatives.filter(choice => choice.heldPenaltyAfter <= actual.heldPenaltyAfter);
  const closed = equallyExposed.find(choice => choice.closedRank);
  if (!actual.closedRank && closed) return { kind: "closed-rank", actual, alternative: closed };
  const isolated = equallyExposed.find(choice => !supported(choice) && !isCanastaWild(choice.card));
  if (supported(actual) && isolated) return { kind: "keep-support", actual, alternative: isolated };
}

export function canastaDiscardGoalMet(facts: DiscardFacts, goal: CanastaDiscardGoal) {
  return facts.legal && (goal === "held-danger" ? facts.heldPenaltyAfter < facts.heldPenaltyBefore
    : goal === "closed-rank" ? facts.closedRank : !isCanastaWild(facts.card) && !facts.matchingLeft && !facts.meldChanges.length);
}

function supportedDiscard(moment: CanastaGuidedMoment) {
  const discard = moment.discard;
  return discard?.legal && !discard.closedRank && (discard.matchingLeft > 0 || discard.meldChanges.length > 0);
}

export function canastaLearningRecommendation(moments: readonly CanastaGuidedMoment[]) {
  if (moments.some(moment => moment.action.type === "special")) return "special";
  if (moments.some(moment => moment.comparison)) return "discard-plan";
  if (moments.some(moment => moment.meldChanges.some(change => change.penaltyBefore || change.penaltyAfter)
    || moment.discard?.heldPenaltyBefore)) return "risk";
  if (moments.some(supportedDiscard)) return "discard";
  if (moments.some(moment => moment.action.type === "pickup")) return "pile";
  if (moments.some(moment => moment.canastasAfter > moment.canastasBefore)) return "finish";
  if (moments.some(moment => moment.opened)) return "opening";
  return "score";
}

export function canastaGuidedRecap(moments: CanastaGuidedMoment[]) {
  const selected = new Set([moments.find(moment => moment.comparison?.kind === "held-danger")
    ?? moments.find(moment => moment.comparison?.kind === "closed-rank")
    ?? moments.find(moment => moment.comparison)
    ?? moments.find(moment => moment.meldChanges.some(change => change.penaltyAfter || change.penaltyBefore)
    || moment.discard?.heldPenaltyBefore)
    ?? moments.find(supportedDiscard)
    ?? moments.find(moment => moment.opened || moment.action.type === "pickup") ?? moments[0],
    moments.find(moment => moment.canastasAfter > moment.canastasBefore), moments.at(-1)]);
  return moments.flatMap((moment, index) => selected.has(moment) ? [{ moment, decision: index + 1 }] : []);
}
