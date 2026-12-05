import { expect, test, type Page } from "@playwright/test";
import { bridgeDeclarerExamples } from "../../src/lessons/bridge/interactiveExamples";
import { bridgeLearningSteps } from "../../src/lessons/bridge/learning";
import { drillTableCards } from "../../src/lessons/drillDecision";
import { trickWinner } from "../../src/domain/trickTakingRules";
import { formatCardLabel } from "../../src/presentation/cardDisplay";
import { measureDrillLayout } from "../fixtures/drillLayout";

async function openExamples(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.locator('[data-skill="bridge-declarer"] .lesson-topic').click();
  await page.getByRole("button", { name: "Play example", exact: true }).click();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Bridge declarer examples keep all five decisions stable at ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openExamples(page);
    const steps = [...bridgeDeclarerExamples(), ...bridgeLearningSteps("declarer")];
    const table = page.getByLabel("Drill card table", { exact: true });
    const dummy = page.getByLabel("Reference cards", { exact: true });
    const hand = page.getByLabel("South declarer: choose a card", { exact: true });
    const layouts = [];
    for (const [index, step] of steps.entries()) {
      await expect(page.getByText(`Decision ${index + 1} of 5`, { exact: true })).toBeVisible();
      await expect(dummy.locator("img")).toHaveCount(step.referenceHand!.cards.filter(card => !step.trick.tableBeforeChoice.some(play => play.card.id === card.id)).length);
      await expect(dummy.getByRole("button")).toHaveCount(0);
      await expect(table.getByLabel("Winning card", { exact: true })).toHaveCount(0);
      await expect(hand).toBeInViewport();
      layouts.push(await measureDrillLayout(page));
      await page.screenshot({ path: info.outputPath(`decision-${index + 1}-before.png`), scale: "css" });
      const card = step.trick.hand.find(choice => step.trick.cardOutcomes?.[choice.id] === "good")!;
      await hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await expect(table.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", formatCardLabel(trickWinner(drillTableCards(step, card))!.card));
      layouts.push(await measureDrillLayout(page));
      await page.screenshot({ path: info.outputPath(`decision-${index + 1}-after.png`), scale: "css" });
      await page.getByRole("button", { name: index === steps.length - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    expect(layouts).toEqual(Array.from({ length: layouts.length }, () => layouts[0]));
    await expect(page.getByRole("status")).toHaveText("Topic complete.");
  });
}

test("Bridge contrasts two tricks already won by dummy without equating the winner with a good plan", async ({ page }) => {
  await openExamples(page);
  const hand = page.getByLabel("South declarer: choose a card", { exact: true });
  const table = page.getByLabel("Drill card table", { exact: true });
  for (const [index, choice] of ["2 S", "2 S"].entries()) {
    await hand.getByRole("button", { name: choice, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(table.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", "A♠");
    await expect(page.locator(".outcome")).toHaveText(index === 0 ? "Risky" : "Good");
    await expect(page.getByLabel("Turn guidance")).toContainText(index === 0 ? "stranded in South" : "all three tricks");
    await page.getByRole("button", { name: "Next decision", exact: true }).click();
  }
  await expect(page.getByText("Decision 3 of 5", { exact: true })).toBeVisible();
});
