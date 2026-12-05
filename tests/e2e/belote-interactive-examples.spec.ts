import { expect, test, type Page } from "@playwright/test";
import { beloteCourseLearningSteps } from "../../src/lessons/belote/exercises";
import { beloteRecommendedAnswer } from "../../src/domain/beloteLearning";

async function openExample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Belote", exact: true }).click();
  await page.locator('[data-skill="belote-trumping"] .exercise-shortcut').click();
  await page.getByRole("button", { name: "Play example", exact: true }).click();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Belote trumping examples stay stable at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openExample(page);
    const summary = page.getByLabel("Trumping position", { exact: true });
    const hand = page.getByLabel("Your Belote exercise hand", { exact: true });
    const table = page.getByLabel("Belote exercise table", { exact: true });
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
    const initial = await geometry(), steps = beloteCourseLearningSteps("trumping");
    for (const [index, step] of steps.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`Decision ${index + 1} of 5`);
      expect(await geometry()).toEqual(initial);
      await expect(table.getByRole("group", { name: "Winning card" })).toHaveCount(0);
      if (index < 2) await expect(summary).toContainText(`Winning${["West", "North"][index]}`);
      const id = index === 1 ? "10C" : beloteRecommendedAnswer(step.question);
      const card = step.question.hand.find(card => card.id === id)!;
      await hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await expect(table.locator(".you-slot img")).toBeVisible();
      await expect(hand.locator(".played")).toHaveCount(1);
      if (index < 2) {
        await expect(summary).toContainText(`Points won${[38, 28][index]}`);
        await expect(table.getByRole("group", { name: "Winning card" }).locator("img")).toHaveAttribute("alt", ["J♥", "9♥"][index]);
        await page.screenshot({ path: info.outputPath(`belote-example-${index}.png`), scale: "css", animations: "disabled" });
      }
      expect(await geometry()).toEqual(initial);
      await page.getByRole("button", { name: index === 4 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("5 of 5 decisions");
  });
}

test("an illegal discard never completes the trick but becomes legal when partner wins", async ({ page }) => {
  await openExample(page);
  const hand = page.getByLabel("Your Belote exercise hand", { exact: true });
  const table = page.getByLabel("Belote exercise table", { exact: true });
  await hand.getByRole("button", { name: "10 C", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.locator(".outcome")).toHaveText("Illegal");
  await expect(table.locator(".you-slot img")).toHaveCount(0);
  await expect(table.getByRole("group", { name: "Winning card" })).toHaveCount(0);
  await page.getByRole("button", { name: "Next decision", exact: true }).click();
  await hand.getByRole("button", { name: "10 C", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.locator(".outcome")).toHaveText("Good");
  await expect(page.locator(".explanation")).toContainText("you may discard instead of trumping");
  await expect(table.locator(".you-slot img")).toHaveAttribute("alt", "10♣");
});
