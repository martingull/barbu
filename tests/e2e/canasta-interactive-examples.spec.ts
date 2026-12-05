import { expect, test, type Page } from "@playwright/test";
import { canastaCourseLearningSteps, answerCanastaExercise } from "../../src/lessons/canasta/exercises";

async function openExample(page: Page) {
  await page.goto("/?preview=canasta");
  await page.getByRole("button", { name: "Open Canasta", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.locator('[data-skill="canasta-pile"] .exercise-shortcut').click();
  await page.getByRole("button", { name: "Play example", exact: true }).click();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Canasta pile examples keep all five decisions stable at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openExample(page);
    const summary = page.getByLabel("Pickup outcome", { exact: true });
    const position = page.getByRole("region", { name: "Canasta public position" });
    const hand = page.getByLabel("Canasta exercise hand", { exact: true });
    const geometry = async () => {
      const boxes: number[][] = [];
      for (const locator of [page.locator(".table-play-topbar"), summary, position, page.locator(".coach-feedback"), page.locator(".table-play-panel > .canasta-hand-scroll"), page.getByLabel("Canasta choices"), page.locator(".action-row")]) {
        const box = (await locator.boundingBox())!;
        if (boxes.length) expect(box.y).toBeGreaterThanOrEqual(boxes.at(-1)![1] + boxes.at(-1)![3] - 1);
        boxes.push([box.x, box.y, box.width, box.height].map(n => Math.round(n * 10) / 10));
      }
      expect(boxes.at(-1)![1] + boxes.at(-1)![3]).toBeLessThanOrEqual(viewport.height + 1);
      return boxes;
    };
    const initial = await geometry(), steps = canastaCourseLearningSteps("pile");
    for (const [index, step] of steps.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`Decision ${index + 1} of 5`);
      expect(await geometry()).toEqual(initial);
      await expect(hand.locator("img")).toHaveCount(step.session.hand.hands[0].length);
      if (index < 2) {
        await expect(summary).toContainText(`Opening150/${[125, 155][index]}`);
        await expect(position.getByLabel("Staged queens").locator("img")).toHaveCount(3);
        await expect(position.getByLabel("Other opening").locator("img")).toHaveCount(4);
        await expect(hand.locator("img").last()).toBeInViewport({ ratio: 1 });
        await expect(hand.getByRole("img", { name: "5♣", exact: true })).toHaveCount(0);
      }
      const take = answerCanastaExercise("pile", step, "yes").good;
      await page.getByLabel("Canasta choices").getByRole("button", { name: take ? "Take pile" : "Draw stock", exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await expect(summary).toContainText(take ? "Pile0" : "Pile2");
      if (index === 0) {
        await expect(position.getByLabel("Queen meld").locator("img")).toHaveCount(4);
        await expect(hand.getByRole("img", { name: "5♣", exact: true })).toBeVisible();
        await expect(hand.locator("img")).toHaveCount(2);
      }
      if (index === 1) {
        await expect(hand.locator("img")).toHaveCount(8);
        await expect(page.locator(".explanation")).toContainText("155 points from your hand");
      }
      if (index < 2) await page.screenshot({ path: info.outputPath(`canasta-example-${index}.png`), scale: "css", animations: "disabled" });
      expect(await geometry()).toEqual(initial);
      await page.getByRole("button", { name: index === 4 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("5 of 5 decisions");
  });
}

test("Canasta refuses an opening that counts the top discard toward the minimum", async ({ page }) => {
  await openExample(page);
  const take = () => page.getByLabel("Canasta choices").getByRole("button", { name: "Take pile", exact: true }).click();
  const check = () => page.getByRole("button", { name: "Check answer", exact: true }).click();
  await take(); await check();
  await page.getByRole("button", { name: "Next decision", exact: true }).click();
  await take(); await check();
  await expect(page.locator(".outcome")).toHaveText("Illegal");
  await expect(page.getByLabel("Pickup outcome")).toContainText("Pile2");
  await expect(page.getByLabel("Canasta exercise hand").locator("img")).toHaveCount(8);
  await expect(page.getByLabel("Top discard").locator("img")).toHaveCount(1);
});
