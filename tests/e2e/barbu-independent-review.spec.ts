import { expect, test } from "@playwright/test";
import { barbuDecisionMoment, barbuCompletedDecisions, barbuPreferredDecision } from "../../src/domain/barbuDecisionReview";
import { createBarbuSession, transitionBarbuSession } from "../../src/domain/barbuSession";
import { barbuSaveKey, saveBarbuSession } from "../../src/persistence/barbuSave";
import { barbuDecisionCopy, barbuHandSuggestion } from "../../src/features/barbu/barbuGuidance";
import { barbuDef } from "../../src/games/barbu";

function fixture() {
  for (let seed = 1; seed < 100; seed++) {
    let session = transitionBarbuSession(createBarbuSession(seed), { type: "start-hand" });
    while (session.fullHand?.status !== "complete") {
      const hand = session.fullHand!;
      const missed = hand.legalCardIds.find(id => barbuDecisionMoment("No Hearts", hand.playerHand, hand.currentTrick, id, hand.trickNumber)?.kind === "discard");
      session = transitionBarbuSession(session, session.fullHandReviewTrickCount ? { type: "next-trick" } : { type: "play-card", cardId: missed ?? hand.legalCardIds[0] });
    }
    const decisions = barbuCompletedDecisions(session.fullHand), preferred = barbuPreferredDecision(decisions);
    if (preferred?.kind === "discard") return { save: saveBarbuSession(session, "2026-12-02"), copy: barbuDecisionCopy(preferred).summary,
      title: barbuDef.learnSteps.find(step => step.action === barbuHandSuggestion("No Hearts", decisions)?.action)!.title };
  }
  throw Error("No discard comparison fixture.");
}

test("Barbu independent review opens the matching tactics without overwriting the completed contract", async ({ page }, info) => {
  const data = fixture();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(({ key, save }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save)); }, { key: barbuSaveKey, save: data.save });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Continue Play Barbu", exact: true }).click();
  const before = await page.evaluate(key => localStorage.getItem(key), barbuSaveKey);
  const button = page.getByRole("button", { name: "Review your decisions", exact: true });
  const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
  await expect(recap).toHaveCount(0);
  await button.click();
  await expect(recap).toContainText(data.copy);
  await recap.locator("summary").first().click();
  await expect(recap.locator("details[open] img")).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("barbu-independent-review.png"), fullPage: true });
  await page.getByRole("button", { name: "Hide decision review" }).click();
  await expect(recap).toHaveCount(0);
  await button.click();
  await page.getByRole("button", { name: `Practise ${data.title}`, exact: true }).click();
  await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), barbuSaveKey)).toBe(before);
  expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Continue Play Barbu", exact: true }).click();
  await expect(button).toBeVisible();
  await page.getByRole("button", { name: "Next contract", exact: true }).click();
  await expect(button).toHaveCount(0);
});
