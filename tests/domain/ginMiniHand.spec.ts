import { expect, test } from "@playwright/test";
import { createGinMiniHand, ginMiniHandComplete, ginMiniTargetRun, transitionGinMiniHand as act } from "../../src/domain/ginMiniHand";
import { ginDiscardLayout } from "../../src/domain/ginRummySession";
import { defaultGinSettings } from "../../src/domain/ginRummyRules";
import { ginMiniHandFeedback } from "../../src/lessons/gin-rummy/miniHand";

test("the same visible draw has different value after two equal-deadwood discards", () => {
  const start = createGinMiniHand(defaultGinSettings);
  expect(start.session.hand).toMatchObject({ phase: "draw", turn: 0, forcedStock: false });
  expect(start.session.hand.discards.at(-1)?.id).toBe("KS");
  expect(ginMiniHandFeedback(start).message).not.toContain("J♠");
  const drawn = act(start, { type: "draw", source: "discard" });
  expect(() => act(drawn, { type: "discard", cardId: "KS" })).toThrow(/upcard/);
  for (const discard of ["KC", "QS"]) {
    const review = act(drawn, { type: "discard", cardId: discard });
    expect(review.review?.layout.points).toBe(37);
    expect(act(review, { type: "draw", source: "stock" })).toBe(review);
    const next = act(review, { type: "continue" });
    expect(next.session.hand.discards.at(-1)?.id).toBe("JS");
    expect(next.session.hand.hands[0].some(card => card.id === "QS")).toBe(discard === "KC");
    const final = act(act(next, { type: "draw", source: "discard" }), { type: "discard", cardId: "5H" });
    expect(ginMiniHandComplete(final)).toBe(true);
    expect(final.review?.layout.points).toBe(discard === "KC" ? 12 : 42);
    expect(!!ginMiniTargetRun(final.session.hand.hands[0])).toBe(discard === "KC");
    expect(ginMiniHandFeedback(final).detail).toContain(discard === "KC" ? "Run: J♠, Q♠, K♠" : "The run broke up");
    expect(act(final, { type: "continue" })).toBe(final);
    expect(act(final, { type: "draw", source: "stock" })).toBe(final);
    expect(final.session.scores).toEqual([0, 0]);
  }
  expect(createGinMiniHand(defaultGinSettings)).toEqual(start);
});

test("both scoring profiles recognise the kept run, not a scripted discard order", () => {
  for (const profile of ["classic", "american"] as const) {
    const start = createGinMiniHand({ profile });
    const pair = act(act(start, { type: "draw", source: "discard" }), { type: "discard", cardId: "5H" });
    const next = act(pair, { type: "continue" });
    for (const source of ["stock", "discard"] as const) {
      const final = act(act(next, { type: "draw", source }), { type: "discard", cardId: "KC" });
      expect(!!ginMiniTargetRun(final.session.hand.hands[0])).toBe(source === "discard");
      expect(ginMiniHandFeedback(final).detail).toContain(source === "discard" ? "Run: J♠, Q♠, K♠" : "still need J♠");
    }
  }
});

test("both draw sources and every legal initial discard leave a live second turn in either profile", () => {
  for (const profile of ["classic", "american"] as const) {
    const start = createGinMiniHand({ profile });
    expect(start.session.settings.profile).toBe(profile);
    for (const source of ["stock", "discard"] as const) {
      const drawn = act(start, { type: "draw", source });
      for (const card of drawn.session.hand.hands[0]) {
        if (!ginDiscardLayout(drawn.session.hand, card.id)) continue;
        const next = act(act(drawn, { type: "discard", cardId: card.id }), { type: "continue" });
        const { hand } = next.session;
        expect(hand).toMatchObject({ phase: "draw", turn: 0 });
        expect(hand.hands[0]).toHaveLength(10);
        expect(new Set([...hand.hands.flat(), ...hand.stock, ...hand.discards].map(card => card.id)).size).toBe(52);
      }
    }
  }
});
