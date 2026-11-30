import { expect, test } from "@playwright/test";
import { createEuchreMiniHand, euchreDrawGoalMet, transitionEuchreMiniHand } from "../../src/domain/euchreMiniHand";
import { legalEuchreCards } from "../../src/domain/euchreRules";

test("a trump lead protects the side ace; an early ace is trumped and cannot earn credit", () => {
  const initial = createEuchreMiniHand();
  for (const lead of initial.hand.hands[2]) {
    const first = transitionEuchreMiniHand(initial, { type: "play-card", cardId: lead.id });
    expect(first.hand.phase).toBe("review");
    if (lead.id === "AC") expect(first.hand.completedTricks[0]).toMatchObject({ winner: 1, cards: expect.arrayContaining([{ seat: 1, card: expect.objectContaining({ id: "KH" }) }]) });
    const next = transitionEuchreMiniHand(first, { type: "next-trick" });
    for (const card of legalEuchreCards(next.hand.hands[2], next.hand.currentTrick, "H")) {
      const end = transitionEuchreMiniHand(next, { type: "play-card", cardId: card.id });
      expect(end.hand.completedTricks).toHaveLength(2);
      expect(euchreDrawGoalMet(end.hand)).toBe(lead.id === "JH" && card.id === "AC");
      expect(transitionEuchreMiniHand(end, { type: "next-trick" })).toBe(end);
    }
    expect(initial.hand.completedTricks).toHaveLength(0);
  }
});
