import { expect, test } from "@playwright/test";
import { advanceCribbageOpponent, createCribbageSession, cribbageSuggestion, cribbageLegalCards, transitionCribbageSession, type CribbageAction } from "../../src/domain/cribbage";
import { cribbageCompletedReview, cribbageLearningPosition, cribbagePegAlternative } from "../../src/domain/cribbageLearning";
import { cribbageGuidedRecommendation, cribbageGuidedRecap } from "../../src/features/cribbage/cribbageGuidance";
import { cribbageDef } from "../../src/games/cribbage";
import { cribbageSaveKey, saveCribbageSession, restoreCribbageSession } from "../../src/persistence/cribbageSave";

function fixture() {
  let session = advanceCribbageOpponent(createCribbageSession(42));
  while (!session.review || session.review.index < session.review.rows.length - 1) {
    const position = cribbageLearningPosition(session), suggestion = cribbageSuggestion(session);
    const event: CribbageAction = session.review ? { type: "continue" } : position.phase === "crib"
      ? { type: "discard", cards: position.hand.slice(0, 2) as [string,string] }
      : { type: "play", card: cribbageLegalCards(session).find(id => cribbagePegAlternative(position, id)) ?? suggestion[0] };
    session = advanceCribbageOpponent(transitionCribbageSession(session,event));
  }
  const result = cribbageCompletedReview(session);
  return { save: saveCribbageSession(session, "2026-12-02"), comparison: cribbageGuidedRecap(result).find(moment => moment.comparison)?.comparison,
    title: cribbageDef.learnSteps.find(step => step.action === cribbageGuidedRecommendation(result).action)!.title };
}

test("Cribbage reviews the completed deal and opens a related lesson without changing the match", async ({ page }, info) => {
  const data = fixture();
  expect(data.comparison).toBeTruthy();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(({key,save}) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save)); }, { key: cribbageSaveKey, save: data.save });
  await page.goto("/?preview=cribbage&tab=learn");
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Continue Cribbage", exact: true }).click();
  const before = await page.evaluate(key => localStorage.getItem(key), cribbageSaveKey);
  const button = page.getByRole("button", { name: "Review your decisions", exact: true });
  const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
  await expect(page.getByRole("heading", { name: "Counting complete", exact: true })).toBeVisible();
  await expect(recap).toHaveCount(0);
  await button.click();
  await expect(recap).toContainText(data.comparison!);
  await expect(recap.locator(":scope > details")).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("cribbage-independent-review.png"), fullPage: true });
  await page.getByRole("button", { name: "Hide decision review", exact: true }).click();
  await expect(recap).toHaveCount(0);
  await button.click();
  await page.getByRole("button", { name: `Practise ${data.title}`, exact: true }).click();
  await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), cribbageSaveKey)).toBe(before);
  expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Continue Cribbage", exact: true }).click();
  await expect(button).toBeVisible();
  await page.getByRole("button", { name: "Next deal", exact: true }).click();
  await expect(button).toHaveCount(0);
  const after = restoreCribbageSession(JSON.parse(await page.evaluate(key => localStorage.getItem(key), cribbageSaveKey) as string));
  expect(after.review).toBeNull();
});
