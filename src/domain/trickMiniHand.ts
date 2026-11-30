import type { ReviewedHand, ReviewedHandEvent } from "./reviewedHand";

export function createTrickMiniHandFlow<Session extends ReviewedHand>(
  length: number,
  advance: (session: Session, event: ReviewedHandEvent) => Session,
  priorTricks: (session: Session) => number = () => 0
) {
  const played = (session: Session) => session.fullHand.completedTricks.length - priorTricks(session);
  return {
    complete: (session: Session) => played(session) === length && !session.fullHandReviewTrickCount,
    transition: (session: Session, event: ReviewedHandEvent) =>
      event.type === "play-card" && played(session) >= length ? session : advance(session, event)
  };
}
