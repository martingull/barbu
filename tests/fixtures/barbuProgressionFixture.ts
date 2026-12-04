import { barbuSessionComplete, createBarbuSession, transitionBarbuSession, type BarbuSession } from "../../src/domain/barbuSession";
import { chooseBarbuCard } from "../../src/domain/barbuPolicy";
import { chooseDominoCard, dominoObservation } from "../../src/domain/dominoPolicy";
import type { BarbuTrickContract } from "../../src/domain/barbuRules";
import type { OpponentProfile } from "../../src/domain/opponentProfiles";

export function advanceBarbuForProgression(session: BarbuSession) {
  if (session.view === "runContractIntro") return transitionBarbuSession(session, { type: "start-hand" });
  const hand = session.fullHand ?? session.dominoHand!;
  if (hand.status === "complete") return transitionBarbuSession(session, { type: "next-contract" });
  if (session.fullHandReviewTrickCount) return transitionBarbuSession(session, { type: "next-trick" });
  const card = session.fullHand ? chooseBarbuCard(session.fullHand.contract as BarbuTrickContract,
    session.fullHand.playerHand, session.fullHand.currentTrick, "You", session.fullHand.completedTricks.length)
    : chooseDominoCard(dominoObservation(session.dominoHand!));
  return transitionBarbuSession(session, card ? { type: "play-card", cardId: card.id } : { type: "pass" });
}

export function finishBarbuForProgression(seed: number, profile: OpponentProfile) {
  let session = createBarbuSession(seed, profile), before = session;
  for (let i = 0; i < 500 && !barbuSessionComplete(session); i++) {
    before = session;
    session = advanceBarbuForProgression(session);
  }
  if (!barbuSessionComplete(session)) throw Error("Incomplete Barbu training session.");
  return { session, before };
}
