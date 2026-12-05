import { expect, test } from "@playwright/test";
import { heartsPracticeSteps } from "../../src/lessons/hearts/exercises";
import { heartsQueenExamples } from "../../src/lessons/hearts/interactiveExamples";
import { formatCardLabel } from "../../src/presentation/cardDisplay";
import { measureDrillLayout } from "../fixtures/drillLayout";

test("interactive queen examples reveal the consequence and lead into practice", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.locator('[data-skill="hearts-queen"] .lesson-topic').click();
  await page.getByRole("button", { name: "Play example", exact: true }).click();
  const table = page.getByLabel("Drill card table", { exact: true });
  const hand = page.getByLabel("Your drill hand", { exact: true });
  const check = page.getByRole("button", { name: "Check answer", exact: true });
  await expect(page.getByText("Decision 1 of 5", { exact: true })).toBeVisible();
  await expect(table.locator(".table-card")).toHaveCount(3);
  await expect(table.getByLabel("Winning card", { exact: true })).toHaveCount(0);
  await expect(check).toBeDisabled();
  await expect(hand).toBeInViewport();
  await page.screenshot({ path: info.outputPath("queen-question.png") });
  const before = (await table.boundingBox())!;
  await hand.getByRole("button", { name: "Q S", exact: true }).click();
  await check.click();
  await expect(table.locator(".table-card")).toHaveCount(4);
  await expect(table.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", "A♠");
  await expect(page.locator(".outcome")).toHaveText("Good");
  await expect(page.getByLabel("Decision context")).toContainText("Your points0");
  await expect(page.getByLabel("Decision context")).toContainText("Trick points13");
  const after = (await table.boundingBox())!;
  expect(Math.abs(before.height - after.height)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: info.outputPath("queen-escape.png") });
  await page.getByRole("button", { name: "Next decision", exact: true }).click();
  await hand.getByRole("button", { name: "Q S", exact: true }).click();
  await check.click();
  await expect(table.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", "Q♠");
  await expect(page.locator(".outcome")).toHaveText("Penalty");
  await expect(page.getByLabel("Decision context")).toContainText("Your points13");
  await page.screenshot({ path: info.outputPath("queen-penalty.png") });
  await page.getByRole("button", { name: "Next decision", exact: true }).click();
  await expect(page.getByText("Decision 3 of 5", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1") ?? "{}"))).toEqual({});
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("button", { name: "Try cards: Queen of Spades danger", exact: true }).click();
  await expect(page.getByText("Decision 1 of 3", { exact: true })).toBeVisible();
});

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Hearts queen lesson keeps the same layout through all five decisions at ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => localStorage.setItem("barbu.practiceSeed.v1", "1"));
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await page.locator('[data-skill="hearts-queen"] .lesson-topic').click();
    await page.getByRole("button", { name: "Play example", exact: true }).click();
    const steps = [...heartsQueenExamples(), ...heartsPracticeSteps(1, "queen-danger")];
    const layouts = [];
    for (const [index, step] of steps.entries()) {
      await expect(page.getByText(`Decision ${index + 1} of 5`, { exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Queen of Spades", exact: true })).toBeVisible();
      const summary = page.getByLabel("Decision context", { exact: true });
      await expect(summary.locator("span")).toHaveText(["Trick winner", "Your points", "Trick points"]);
      await expect(summary.locator("strong")).toHaveText(["?", "?", "?"]);
      layouts.push(await measureDrillLayout(page));
      await page.screenshot({ path: info.outputPath(`decision-${index + 1}-before.png`) });
      const card = step.trick.hand.find(choice => step.trick.cardOutcomes[choice.id] === "good")!;
      await page.getByLabel("Your drill hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      const winner = step.winningCardByChoice![card.id]!;
      const winningLabel = formatCardLabel({ rank: winner.slice(0, -1), suit: winner.at(-1) as typeof card.suit });
      await expect(page.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", winningLabel);
      await expect(summary.locator("strong")).toHaveText(step.contextSummaryAfterByCard![card.id].map(item => item.value));
      layouts.push(await measureDrillLayout(page));
      await page.screenshot({ path: info.outputPath(`decision-${index + 1}-after.png`) });
      await page.getByRole("button", { name: index === steps.length - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    expect(layouts).toEqual(Array.from({ length: layouts.length }, () => layouts[0]));
    await expect(page.getByRole("status")).toHaveText("Topic complete.");
  });
}
