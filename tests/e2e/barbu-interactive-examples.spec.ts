import { expect, test } from "@playwright/test";
import { barbuLearningSteps, barbuTrumpExamples } from "../../src/lessons/barbu/learning";
import { measureDrillLayout } from "../fixtures/drillLayout";

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Barbu contract examples keep all five decisions stable at ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await page.locator('[data-skill="contract-hearts-trumps"] .lesson-topic').click();
    await page.getByRole("button", { name: "Play example", exact: true }).click();
    const steps = [...barbuTrumpExamples(), ...barbuLearningSteps("barbu-hearts-trumps")];
    const summary = page.getByLabel("Decision context", { exact: true });
    const initial = await measureDrillLayout(page);
    for (const [index, step] of steps.entries()) {
      await expect(page.getByText(`Decision ${index + 1} of 5`, { exact: true })).toBeVisible();
      await expect(summary.locator("strong")).toHaveText(step.contextSummary!.map(item => item.value));
      await expect(page.getByLabel("Winning card", { exact: true })).toHaveCount(0);
      expect(await measureDrillLayout(page)).toEqual(initial);
      const card = step.trick.hand.find(card => step.trick.cardOutcomes[card.id] === "good")!;
      await page.getByLabel("Your drill hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.getByLabel("Winning card", { exact: true })).toHaveCount(1);
      await expect(summary.locator("strong")).toHaveText(step.contextSummaryAfterByCard![card.id].map(item => item.value));
      await expect(page.locator(".outcome")).toHaveText("Good");
      expect(await measureDrillLayout(page)).toEqual(initial);
      if (index < 2) await page.screenshot({ path: info.outputPath(`barbu-contract-${index}.png`), scale: "css", animations: "disabled" });
      await page.getByRole("button", { name: index === 4 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("5 of 5 decisions");
  });
}
