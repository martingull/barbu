import { expect, test, type Page } from "@playwright/test";
import { cribbageCourseLearningSteps, cribbageQuestionAnswer, cribbageAnswerLabel } from "../../src/lessons/cribbage/exercises";

async function openExample(page: Page) {
  await page.goto("/?preview=cribbage&tab=learn");
  await page.locator('[data-skill="cribbage-peg-choice"] .exercise-shortcut').click();
  await page.getByRole("button", { name: "Play example", exact: true }).click();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
  test(`Cribbage scoring examples keep all five decisions stable at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openExample(page);
    const summary = page.getByLabel("Pegging outcome", { exact: true });
    const played = page.getByLabel("Already played", { exact: true });
    const hand = page.getByLabel("Your remaining cards", { exact: true });
    const geometry = async () => {
      const boxes: number[][] = [];
      for (const locator of [page.locator(".table-play-topbar"), summary, page.getByLabel("Cribbage exercise position", { exact: true }), page.locator(".coach-feedback"), hand, page.locator(".action-row")]) {
        const box = (await locator.boundingBox())!;
        if (boxes.length) expect(box.y).toBeGreaterThanOrEqual(boxes.at(-1)![1] + boxes.at(-1)![3] - 1);
        boxes.push([box.x, box.y, box.width, box.height].map(n => Math.round(n * 10) / 10));
      }
      expect(boxes.at(-1)![1] + boxes.at(-1)![3]).toBeLessThanOrEqual(viewport.height + 1);
      return boxes;
    };
    const initial = await geometry(), steps = cribbageCourseLearningSteps("peg-choice");
    for (const [index, step] of steps.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`Decision ${index + 1} of 5`);
      expect(await geometry()).toEqual(initial);
      const q = step.question;
      if (q.kind !== "peg-choice") throw Error("Expected a card choice.");
      await expect(summary).toContainText("Points earned—");
      await expect(played.locator("img")).toHaveCount(q.run.length);
      await hand.getByRole("button", { name: cribbageAnswerLabel(cribbageQuestionAnswer(q), q), exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await expect(played.locator("img")).toHaveCount(q.run.length + 1);
      await expect(hand.locator(".played")).toHaveCount(1);
      if (index < 2) {
        await expect(summary).toContainText(`Count${[15, 22][index]}`);
        await expect(summary).toContainText(`Points earned${[5, 2][index]}`);
        await page.screenshot({ path: info.outputPath(`cribbage-example-${index}.png`), scale: "css", animations: "disabled" });
      }
      expect(await geometry()).toEqual(initial);
      await page.getByRole("button", { name: index === 4 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("5 of 5 decisions");
  });
}

test("a weaker scoring play shows its own result, not the recommended card's result", async ({ page }) => {
  await openExample(page);
  await page.getByLabel("Your remaining cards").getByRole("button", { name: "K♣", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.locator(".outcome")).toHaveText("Risky");
  await expect(page.getByLabel("Pegging outcome")).toContainText("Count20");
  await expect(page.getByLabel("Pegging outcome")).toContainText("Points earned0");
  await expect(page.getByLabel("Already played").locator("img").last()).toHaveAttribute("alt", "K♣");
  await expect(page.locator(".explanation")).toContainText("5♥ earns 5 instead");
});
