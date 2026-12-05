import { expect, test, type Page } from "@playwright/test";
import { spadesBagExamples } from "../../src/lessons/spades/interactiveExamples";
import { spadesLearningSteps } from "../../src/lessons/spades/learning";
import { drillTableCards } from "../../src/lessons/drillDecision";
import { trickWinner } from "../../src/domain/trickTakingRules";
import { formatCardLabel } from "../../src/presentation/cardDisplay";
import { measureDrillLayout } from "../fixtures/drillLayout";

async function openExamples(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Spades", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.locator('[data-skill="spades-bags"] .lesson-topic').click();
  await page.getByRole("button", { name: "Play example", exact: true }).click();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Spades bag examples keep all five decisions stable at ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openExamples(page);
    const steps = [...spadesBagExamples(), ...spadesLearningSteps("bags")];
    const summary = page.getByLabel("Decision context", { exact: true });
    const layouts = [];
    for (const [index, step] of steps.entries()) {
      await expect(page.getByText(`Decision ${index + 1} of 5`, { exact: true })).toBeVisible();
      await expect(summary.locator("span")).toHaveText(["Side bid", "Books", "Hand bags", "North nil"]);
      await expect(summary.locator("strong")).toHaveText(step.contextSummary!.map(cell => cell.value));
      layouts.push(await measureDrillLayout(page));
      await page.screenshot({ path: info.outputPath(`decision-${index + 1}-before.png`), scale: "css" });
      const card = step.trick.hand.find(choice => step.trick.cardOutcomes?.[choice.id] === "good")!;
      await page.getByLabel("Your drill hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", formatCardLabel(trickWinner(drillTableCards(step, card), "S")!.card));
      await expect(summary.locator("strong")).toHaveText(step.contextSummaryAfterByCard![card.id].map(cell => cell.value));
      layouts.push(await measureDrillLayout(page));
      await page.screenshot({ path: info.outputPath(`decision-${index + 1}-after.png`), scale: "css" });
      await page.getByRole("button", { name: index === steps.length - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    expect(layouts).toEqual(Array.from({ length: layouts.length }, () => layouts[0]));
    await expect(page.getByRole("status")).toHaveText("Topic complete.");
  });
}

test("Spades shows the extra bag and a broken nil rather than crediting a failed nil as a book", async ({ page }) => {
  await openExamples(page);
  const summary = page.getByLabel("Decision context", { exact: true });
  const hand = page.getByLabel("Your drill hand");
  for (const [index, choice] of ["A D", "A D", "4 C", "4 H", "4 H"].entries()) {
    await hand.getByRole("button", { name: choice, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    if (index === 1) {
      await expect(summary.locator("strong")).toHaveText(["5", "6", "1", "Not bid"]);
      await expect(page.locator(".outcome")).toHaveText("Risky");
    }
    if (index === 4) {
      await expect(summary.locator("strong")).toHaveText(["5", "5", "1", "Failed"]);
      await expect(page.locator(".outcome")).toHaveText("Penalty");
      await page.getByRole("button", { name: "Try another example", exact: true }).click();
      await expect(summary.locator("strong")).toHaveText(["5", "5", "0", "Intact"]);
      await hand.getByRole("button", { name: "Q D", exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(summary.locator("strong")).toHaveText(["5", "6", "1", "Intact"]);
      await page.getByRole("button", { name: "Finish topic", exact: true }).click();
    } else await page.getByRole("button", { name: "Next decision", exact: true }).click();
  }
  await expect(page.getByRole("status")).toHaveText("Topic complete.");
});
