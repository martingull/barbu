import { expect, test, type Page } from "@playwright/test";
import { euchreCourseLearningSteps } from "../../src/lessons/euchre/exercises";
import { euchreRecommendedChoice } from "../../src/domain/euchreLearning";

async function openExample(page: Page) {
  await page.goto("/?preview=euchre&tab=learn&seed=1");
  await page.locator('[data-skill="euchre-follow"] .exercise-shortcut').click();
  await page.getByRole("button", { name: "Play example", exact: true }).click();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Euchre follow examples stay stable at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openExample(page);
    const summary = page.getByLabel("Effective suit position", { exact: true });
    const hand = page.getByLabel("Your Euchre exercise hand", { exact: true });
    const table = page.getByLabel("Euchre exercise table", { exact: true });
    const geometry = async () => {
      const boxes: number[][] = [];
      for (const locator of [page.locator(".table-play-topbar"), summary, page.locator(".play-board-region"), page.locator(".coach-feedback"), hand, page.locator(".action-row")]) {
        const box = (await locator.boundingBox())!;
        if (boxes.length) expect(box.y).toBeGreaterThanOrEqual(boxes.at(-1)![1] + boxes.at(-1)![3] - 1);
        boxes.push([box.x, box.y, box.width, box.height].map(n => Math.round(n * 10) / 10));
      }
      expect(boxes.at(-1)![1] + boxes.at(-1)![3]).toBeLessThanOrEqual(viewport.height + 1);
      return boxes;
    };
    const initial = await geometry(), steps = euchreCourseLearningSteps("follow");
    for (const [index, step] of steps.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`Decision ${index + 1} of 5`);
      expect(await geometry()).toEqual(initial);
      await expect(table.getByRole("group", { name: "Winning card" })).toHaveCount(0);
      await expect(summary).toContainText("Winner—");
      if (index < 2) {
        await expect(summary).toContainText("Left bowerJ♦ → ♥");
        await expect(summary).toContainText(`Led${["♥", "♦"][index]}`);
      }
      const id = euchreRecommendedChoice(step), card = step.hand.find(card => card.id === id)!;
      await hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await expect(hand.locator(".played")).toHaveCount(1);
      await expect(table.locator(".you-slot img")).toBeVisible();
      if (index < 2) {
        await expect(summary).toContainText(`Winner${["South", "East"][index]}`);
        await expect(table.getByRole("group", { name: "Winning card" }).locator("img")).toHaveAttribute("alt", ["J♦", "A♦"][index]);
        await page.screenshot({ path: info.outputPath(`euchre-example-${index}.png`), scale: "css", animations: "disabled" });
      } else await expect(summary).toContainText("Winner—");
      expect(await geometry()).toEqual(initial);
      await page.getByRole("button", { name: index === 4 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("5 of 5 decisions");
  });
}

test("a legal left bower becomes illegal on a diamond lead", async ({ page }) => {
  await openExample(page);
  const hand = page.getByLabel("Your Euchre exercise hand", { exact: true });
  const table = page.getByLabel("Euchre exercise table", { exact: true });
  const playJack = async () => {
    await hand.getByRole("button", { name: "J D", exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
  };
  await playJack();
  await expect(page.locator(".outcome")).toHaveText("Good");
  await page.getByRole("button", { name: "Next decision", exact: true }).click();
  await playJack();
  await expect(page.locator(".outcome")).toHaveText("Illegal");
  await expect(page.locator(".explanation")).toContainText("counts as hearts");
  await expect(table.locator(".you-slot img")).toHaveCount(0);
  await expect(table.getByRole("group", { name: "Winning card" })).toHaveCount(0);
});
