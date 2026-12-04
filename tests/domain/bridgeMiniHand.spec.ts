import { test, expect } from "@playwright/test";
import { bridgeEntryGoalMet, createBridgeMiniHand, createBridgeBothHandsMiniHand, transitionBridgeMiniHand } from "../../src/domain/bridgeMiniHand";
import { bridgeActivePlay } from "../../src/domain/bridgeControl";

test("North declares in a three-trick teaching hand; learner directs all six plays", () => {
  let session = createBridgeBothHandsMiniHand();
  const seats: string[] = [];
  expect(session.fullHand.currentTrick).toHaveLength(1);
  expect(session.fullHand.currentTrick[0].seat).toBe("Right");
  for (let n = 0; n < 9 && (session.fullHand.status !== "complete" || session.fullHandReviewTrickCount); n++) {
    if (session.fullHandReviewTrickCount) { session = transitionBridgeMiniHand(session, { type: "next-trick" }); continue; }
    const active = bridgeActivePlay(session.fullHand);
    seats.push(active.activeSeat);
    expect(active.legalCardIds.length).toBeGreaterThan(0);
    const other = session.fullHand.hands[active.activeSeat === "You" ? 0 : 2][0];
    if (other) expect(transitionBridgeMiniHand(session, { type: "play-card", cardId: other.id })).toBe(session);
    session = transitionBridgeMiniHand(session, { type: "play-card", cardId: active.legalCardIds[0] });
  }
  expect(seats.filter(seat => seat === "You")).toHaveLength(3);
  expect(seats.filter(seat => seat === "Tutor")).toHaveLength(3);
  expect(session.fullHand.completedTricks.filter(trick => trick.winnerIndex % 2 === 0)).toHaveLength(3);
  expect(session.fullHand.status).toBe("complete");
});

test("saving the diamond entry lets dummy cash either established club; spending it strands that club", () => {
  for (const save of [true, false]) for (const club of ["QC", "KC"]) {
    const other = club === "QC" ? "KC" : "QC";
    let session = createBridgeMiniHand();
    expect(session.fullHand.dummyLegalCardIds).toEqual(expect.arrayContaining(["AD", "2D"]));
    expect(transitionBridgeMiniHand(session, { type: "play-card", cardId: "QC" })).toBe(session);
    for (const [i, cards] of (save
      ? [["2D", "KD"], ["2C", club], ["AD", "3D"], [other, "2H"]]
      : [["AD", "3D"], [club, "2C"], ["2D", "KD"], ["2H", other]]).entries()) {
      for (const cardId of cards) {
        const next = transitionBridgeMiniHand(session, { type: "play-card", cardId });
        expect(next).not.toBe(session);
        session = next;
      }
      expect(session.fullHandReviewTrickCount).toBe(i + 1);
      expect(bridgeEntryGoalMet(session.fullHand.completedTricks)).toBe(save && i === 3);
      session = transitionBridgeMiniHand(session, { type: "next-trick" });
    }
    expect(session.fullHand.status).toBe("complete");
    expect(session.fullHand.completedTricks.at(-1)?.winner).toBe(save ? "Tutor" : "Right");
  }
});
