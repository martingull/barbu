import { expect, test } from "@playwright/test";
import { ginCourseLearningSteps, ginExerciseChoices, ginExerciseAnswer } from "../../src/lessons/gin-rummy/exercises";

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Gin interactive examples keep all five decisions stable at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await page.locator('[data-skill="gin-overlap"] .lesson-topic').click();
    await page.getByRole("button", { name: "Play example", exact: true }).click();
    const summary = page.getByRole("region", { name: "Discard outcome" });
    const hand = page.getByLabel("Your Gin Rummy exercise hand");
    const measure = async () => {
      const boxes = [];
      for (const locator of [page.locator(".table-play-topbar"), summary, page.getByRole("region", { name: "Meld arrangement" }), page.locator(".coach-feedback"), hand, page.locator(".action-row")]) {
        const box = (await locator.boundingBox())!;
        if (boxes.length) expect(box.y).toBeGreaterThanOrEqual(boxes.at(-1)![1] + boxes.at(-1)![3] - 1);
        boxes.push([box.x, box.y, box.width, box.height].map(n => Math.round(n * 10) / 10));
      }
      expect(boxes.at(-1)![1] + boxes.at(-1)![3]).toBeLessThanOrEqual(viewport.height + 1);
      return boxes;
    };
    const steps = ginCourseLearningSteps("overlap"), initial = await measure();
    for (const [index, step] of steps.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`Decision ${index + 1} of 5`);
      await expect(summary).toContainText("Cards11");
      expect(await measure()).toEqual(initial);
      const choice = ginExerciseChoices("overlap", step).find(choice => ginExerciseAnswer("overlap", step, choice.id).good)!;
      const card = step.hand.find(card => card.id === choice.id)!;
      await hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await expect(summary).toContainText("Cards10");
      if (index < 2) await expect(summary).toContainText(`Deadwood${[0, 9][index]}`);
      await expect(hand.locator(".played")).toHaveCount(1);
      expect(await measure()).toEqual(initial);
      if (index < 2) await page.screenshot({ path: info.outputPath(`gin-example-${index}.png`) });
      await page.getByRole("button", { name: index === 4 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("5 of 5 decisions");
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await page.locator('[data-skill="gin-overlap"] .exercise-shortcut').click();
    await expect(page.locator(".contract-status")).toContainText("Decision 1 of 3");
  });
}
