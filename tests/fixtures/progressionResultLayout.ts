import { expect, type Page } from "@playwright/test";

// Every completed independent game uses the same result ordering and scroll contract.
export async function expectProgressionResultLayout(page: Page, title = "Match achievements") {
  const original = page.viewportSize()!;
  const panel = page.locator(".table-play-panel");
  const achievements = panel.getByRole("region", { name: title, exact: true });
  const reaction = panel.locator(".table-reaction");
  const milestone = panel.getByRole("region", { name: "New milestone" });
  const actions = panel.locator(":scope > .action-row").last();
  for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
    await page.setViewportSize(viewport);
    await expect(page.locator(".app-shell")).not.toHaveClass(/fixed-play-screen/);
    await expect(achievements).toBeVisible();
    await expect(reaction).toBeVisible();
    await expect(milestone).toBeVisible();
    const [celebrationBox, reactionBox, ratingBox, actionBox] = await Promise.all(
      [milestone, reaction, achievements, actions].map(locator => locator.boundingBox()));
    expect(celebrationBox!.y + celebrationBox!.height).toBeLessThanOrEqual(reactionBox!.y + 1);
    expect(reactionBox!.y + reactionBox!.height).toBeLessThanOrEqual(ratingBox!.y + 1);
    expect(ratingBox!.y + ratingBox!.height).toBeLessThanOrEqual(actionBox!.y + 1);
    expect(await panel.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
    await actions.scrollIntoViewIfNeeded();
    await expect(actions).toBeInViewport({ ratio: 0.99 });
    for (const button of await actions.getByRole("button").all()) {
      const box = (await button.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(-1);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
    }
  }
  await page.setViewportSize(original);
  await page.evaluate(() => window.scrollTo(0, 0));
}
