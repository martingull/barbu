import { expect, test } from "@playwright/test";
import { whistLearningSteps } from "../../src/lessons/whist/learning";
import { measureDrillLayout } from "../fixtures/drillLayout";

test("Whist interactive examples reveal the winner and whether spending trump helped", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Whist", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.locator('[data-skill="whist-trumps"] .lesson-topic').click();
  await page.getByRole("button", { name: "Play example", exact: true }).click();
  const table = page.getByLabel("Drill card table", { exact: true });
  const summary = page.getByLabel("Decision context", { exact: true });
  const hand = page.getByLabel("Your drill hand", { exact: true });
  await expect(page.getByText("Decision 1 of 5", { exact: true })).toBeVisible();
  await expect(summary).toContainText("TrumpSpades");
  await expect(table.locator(".table-card")).toHaveCount(3);
  await expect(hand).toBeInViewport();
  await expect(table.getByLabel("Winning card", { exact: true })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("whist-trump-question.png") });
  const size = (await table.boundingBox())!;
  await hand.getByRole("button", { name: "2 S", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(table.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", "2♠");
  await expect(summary).toContainText("WinnerSouth");
  await expect(summary).toContainText("Trick forYour side");
  await expect(page.locator(".outcome")).toHaveText("Good");
  expect(Math.abs(size.height - (await table.boundingBox())!.height)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: info.outputPath("whist-trump-wins.png") });
  await page.getByRole("button", { name: "Next decision", exact: true }).click();
  await hand.getByRole("button", { name: "6 D", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(table.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", "A♥");
  await expect(summary).toContainText("WinnerNorth");
  await expect(summary).toContainText("Trick forYour side");
  await expect(page.locator(".outcome")).toHaveText("Good");
  await expect(page.getByLabel("Turn guidance")).toContainText("keep both trumps");
  await page.screenshot({ path: info.outputPath("whist-trump-saved.png") });
  await page.getByRole("button", { name: "Next decision", exact: true }).click();
  await expect(page.getByText("Decision 3 of 5", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1") ?? "{}"))).toEqual({});
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.locator('[data-skill="whist-trumps"] .exercise-shortcut').click();
  await expect(page.getByText("Decision 1 of 3", { exact: true })).toBeVisible();
});

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Whist trump lesson keeps the same layout through all five decisions at ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.getByRole("button", { name: "Open Whist", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await page.locator('[data-skill="whist-trumps"] .lesson-topic').click();
    await page.getByRole("button", { name: "Play example", exact: true }).click();
    const positions = ["2 S", "6 D", ...whistLearningSteps("trump").map(step => {
      const card = step.trick.hand.find(card => step.trick.cardOutcomes[card.id] === "good")!;
      return `${card.rank} ${card.suit}`;
    })];
    const layouts = [];
    for (const [index, choice] of positions.entries()) {
      await expect(page.getByText(`Decision ${index + 1} of 5`, { exact: true })).toBeVisible();
      const summary = page.getByLabel("Decision context", { exact: true });
      await expect(summary.locator("span")).toHaveText(["Trump", "Winner", "Trick for"]);
      await expect(summary.locator("strong")).toHaveText([["Spades", "Spades", "Spades", "Clubs", "Hearts"][index], "?", "?"]);
      layouts.push(await measureDrillLayout(page));
      await page.screenshot({ path: info.outputPath(`decision-${index + 1}-before.png`) });
      await page.getByLabel("Your drill hand").getByRole("button", { name: choice, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.getByLabel("Winning card", { exact: true }).locator("img")).toHaveAttribute("alt", ["2♠", "A♥", "4♠", "A♦", "9♥"][index]);
      await expect(summary.locator("strong").last()).toHaveText("Your side");
      layouts.push(await measureDrillLayout(page));
      await page.screenshot({ path: info.outputPath(`decision-${index + 1}-after.png`) });
      await page.getByRole("button", { name: index === positions.length - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    expect(layouts).toEqual(Array.from({ length: layouts.length }, () => layouts[0]));
  });
}
