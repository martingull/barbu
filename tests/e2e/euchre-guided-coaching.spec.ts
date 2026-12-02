import { expect, test } from "@playwright/test";
import { startGuidedHand } from "../fixtures/startGuidedHand";
import { createEuchreGuidedSession, transitionEuchreGuidedSession } from "../../src/domain/euchreLearning";
import { chooseEuchreAction } from "../../src/domain/euchrePolicy";
import { createEuchreSession, euchrePosition } from "../../src/domain/euchreSession";
import { euchreSaveKey, saveEuchreSession } from "../../src/persistence/euchreSave";
import { euchreGuidedRecommendation } from "../../src/features/euchre/euchreGuidance";
import { euchreCompletedDecisions } from "../../src/domain/euchreDecisionReview";
import { euchreDef } from "../../src/games/euchre";
import { formatCardLabel } from "../../src/presentation/cardDisplay";
import { euchreSuitNames } from "../../src/presentation/euchreDisplay";

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Euchre selected-card coaching and lesson handoff at ${size.width}`, async ({ page }, info) => {
    test.setTimeout(60000);
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const saved = JSON.stringify(saveEuchreSession(createEuchreSession(9), "2026-11-28"));
    await page.addInitScript(({ key, saved }) => { localStorage.setItem(key, saved); }, { key: euchreSaveKey, saved });
    await page.goto("/?preview=euchre&tab=learn&seed=1");
    await startGuidedHand(page);
    const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
    await expect(guidance).toContainText("North can help");
    await expect(page.getByRole("button", { name: "Order up", exact: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Pass", exact: true })).toBeInViewport({ ratio: 1 });
    const alone = size.width === 360;
    if (alone) {
      await page.getByRole("radio", { name: "Go alone", exact: true }).check();
      await expect(guidance).toContainText("Going alone leaves North out");
      await expect(guidance).toContainText("sweep earns 4");
    }
    await page.screenshot({ path: info.outputPath("euchre-calling-advice.png") });
    const opening = await page.getByLabel("Your Euchre hand", { exact: true }).locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt")));
    let state = createEuchreGuidedSession(1);
    await page.getByRole("button", { name: "Order up", exact: true }).click();
    state = transitionEuchreGuidedSession(state, { type: "call", trump: state.session.hand.upcard.suit, alone });
    const board = page.locator(".play-board-region"), baseline = (await board.boundingBox())!;
    for (let step = 0; step < 30 && !["complete", "passed_out"].includes(state.session.hand.phase); step++) {
      const hand = state.session.hand;
      if (hand.phase === "review") {
        const card = hand.completedTricks.at(-1)!.cards.find(play => play.seat === 2)?.card;
        if (card) await expect(guidance).toContainText(formatCardLabel(card));
        await expect(guidance).toContainText("leads next");
        if (hand.completedTricks.length === 1) await page.screenshot({ path: info.outputPath("euchre-trick-review.png") });
        await page.getByRole("button", { name: "Next trick", exact: true }).click();
        state = transitionEuchreGuidedSession(state, { type: "next-trick" });
        continue;
      }
      const action = chooseEuchreAction(euchrePosition(hand, 2));
      if (action.type !== "play-card" && action.type !== "discard") throw Error("Expected a card decision");
      const card = hand.hands[2].find(card => card.id === action.cardId)!;
      await page.getByLabel("Your Euchre hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await expect(guidance).toContainText(formatCardLabel(card));
      const bounds = (await board.boundingBox())!;
      expect(Math.abs(bounds.height - baseline.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(bounds.y - baseline.y)).toBeLessThanOrEqual(1);
      expect((await guidance.boundingBox())!.y).toBeGreaterThanOrEqual(bounds.y + bounds.height);
      const slots = await page.locator(".euchre-play-surface .cardholder").evaluateAll(elements => elements.map(element => {
        const box = element.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
      }));
      for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) {
        const a = slots[i], b = slots[j];
        expect(a.right + 4 <= b.left || b.right + 4 <= a.left || a.bottom + 4 <= b.top || b.bottom + 4 <= a.top).toBe(true);
      }
      const play = page.getByRole("button", { name: action.type === "discard" ? "Discard" : "Play card", exact: true });
      await expect(play).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (step === 0) await page.screenshot({ path: info.outputPath("euchre-selected-card.png") });
      await play.click();
      state = transitionEuchreGuidedSession(state, action);
    }
    await expect(page.getByRole("heading", { name: "Guided hand complete", exact: true })).toBeVisible();
    const recommendation = euchreGuidedRecommendation(euchrePosition(state.session.hand, 2), euchreCompletedDecisions(state.session));
    const topic = euchreDef.learnSteps.find(step => step.action === recommendation.action)!;
    const suggestion = page.getByRole("region", { name: "Suggested next lesson", exact: true });
    await expect(suggestion.getByRole("button", { name: `Practise ${topic.title}`, exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath("euchre-guided-result.png"), fullPage: true });
    if (size.width === 820) {
      await suggestion.getByRole("button").click();
      await expect(page.getByLabel("Euchre exercise", { exact: true })).toBeVisible();
      await expect(page.getByText("Worked example", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
    } else if (alone) {
      await page.getByRole("button", { name: "Play without guidance", exact: true }).click();
      await expect(page.getByRole("button", { name: "Continue Euchre", exact: true })).toBeVisible();
      await page.getByRole("tab", { name: "Learn", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "Replay", exact: true }).click();
      expect(await page.getByLabel("Your Euchre hand", { exact: true }).locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt")))).toEqual(opening);
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
    }
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await expect(page.getByLabel("Euchre progress", { exact: true })).toContainText(`0 / ${euchreDef.learnSteps.length} complete`);
    expect(await page.evaluate(key => localStorage.getItem(key), euchreSaveKey)).toBe(saved);
    expect(errors).toEqual([]);
  });
}

test("a passed-out guided Euchre hand recommends the second-round lesson", async ({ page }) => {
  let seed = -1;
  for (let candidate = 0; candidate < 200 && seed < 0; candidate++) {
    let state = createEuchreGuidedSession(candidate);
    while (state.session.hand.phase === "calling") state = transitionEuchreGuidedSession(state, { type: "pass" });
    if (state.session.hand.phase === "passed_out") seed = candidate;
  }
  expect(seed).toBeGreaterThanOrEqual(0);
  await page.goto(`/?preview=euchre&tab=learn&seed=${seed}`);
  await startGuidedHand(page);
  let state = createEuchreGuidedSession(seed);
  while (state.session.hand.phase === "calling") {
    if (state.session.hand.round === 2) {
      await expect(page.getByRole("button", { name: "Pass", exact: true })).toBeInViewport({ ratio: 1 });
      for (const suit of ["C", "D", "H", "S"] as const) {
        if (suit === state.session.hand.upcard.suit) continue;
        await page.getByRole("button", { name: `Call ${euchreSuitNames[suit]}`, exact: true }).click();
        await expect(page.getByLabel("Turn guidance", { exact: true })).toContainText("aces in other suits");
      }
    }
    await page.getByRole("button", { name: "Pass", exact: true }).click();
    state = transitionEuchreGuidedSession(state, { type: "pass" });
  }
  await expect(page.getByRole("heading", { name: "Guided hand complete", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Practise Choose another trump", exact: true }).click();
  await expect(page.getByLabel("Euchre exercise", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(page.getByLabel("Euchre progress", { exact: true })).toContainText(`0 / ${euchreDef.learnSteps.length} complete`);
});
