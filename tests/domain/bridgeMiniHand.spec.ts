import { test, expect } from "@playwright/test";
import { bridgeEntryGoalMet, createBridgeMiniHand, transitionBridgeMiniHand } from "../../src/domain/bridgeMiniHand";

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
