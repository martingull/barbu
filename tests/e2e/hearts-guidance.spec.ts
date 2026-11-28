import { expect, test } from "@playwright/test";
import { createHeartsSession } from "../../src/domain/heartsSession";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Hearts guidance responds to selections and opens its recommended lesson at ${size.width}px`, async ({ page }, info) => {
    test.setTimeout(60_000);
    await page.setViewportSize(size);
    const saved = JSON.stringify(saveHeartsSession(createHeartsSession(9), "2026-11-28"));
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(({ key, saved }) => {
      localStorage.setItem(key, saved);
      localStorage.setItem("barbu.practiceSeed.v1", "1");
    }, { key: heartsSaveKey, saved });
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    const evidenceBefore = await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"));
    const progressBefore = await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"));
    await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
    const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
    const passing = page.getByLabel("Your Hearts passing hand", { exact: true });
    const passBox = (await passing.boundingBox())!;
    const originalCopy = await guidance.textContent();
    for (let index = 0; index < 3; index++) await passing.getByRole("button").nth(index).click();
    await expect(guidance).toContainText("Passing:");
    expect(await guidance.textContent()).not.toBe(originalCopy);
    expect(Math.abs((await passing.boundingBox())!.y - passBox.y)).toBeLessThanOrEqual(1);
    await expect(page.getByRole("button", { name: "Pass cards", exact: true })).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("guided-pass-plan.png") });
    await page.getByRole("button", { name: "Pass cards", exact: true }).click();
    const board = page.locator(".play-board-region");
    const bounds = (await board.boundingBox())!;
    for (let trick = 0; trick < 13; trick++) {
      const hand = page.getByLabel("Your Hearts hand", { exact: true });
      const card = hand.locator(".legal").first();
      const selectedName = (await card.getAttribute("aria-label"))!;
      await card.click();
      await expect(guidance.locator(".explanation")).toContainText(selectedName.replace(" C", "♣").replace(" D", "♦").replace(" H", "♥").replace(" S", "♠"));
      const selectedBounds = (await board.boundingBox())!;
      expect(Math.abs(selectedBounds.height - bounds.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(selectedBounds.y - bounds.y)).toBeLessThanOrEqual(1);
      await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeInViewport({ ratio: 1 });
      if (trick === 6) await page.screenshot({ path: info.outputPath("guided-selected-card.png") });
      await page.getByRole("button", { name: "Play card", exact: true }).click();
      if (trick < 12) {
        await expect(guidance).toContainText(/points|point/);
        await page.getByRole("button", { name: "Next trick", exact: true }).click();
      }
    }
    const recommendation = page.getByRole("region", { name: "Suggested next lesson", exact: true });
    await expect(recommendation).toContainText("From this hand");
    const lesson = recommendation.getByRole("button");
    const lessonTitle = (await lesson.textContent())!.replace("Practise ", "");
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBe(evidenceBefore);
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBe(progressBefore);
    await lesson.scrollIntoViewIfNeeded();
    await expect(lesson).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("guided-next-lesson.png") });
    await lesson.click();
    await expect(page.locator(".contract-status")).toContainText("Decision");
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await expect(page.getByRole("region", { name: "Choose a topic", exact: true }).getByText(lessonTitle, { exact: true })).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBe(evidenceBefore);
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBe(progressBefore);
    expect(errors).toEqual([]);
  });
}
