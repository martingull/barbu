import { expect, test, type Locator } from "@playwright/test";

test.use({ browserName: "chromium", isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

async function expectStacked(items: Locator) {
  const boxes = await items.evaluateAll(elements => elements.map(element => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return { left, right, top, bottom };
  }));
  expect(boxes.length).toBeGreaterThanOrEqual(2);
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 1);
    expect(Math.abs(boxes[i].left - boxes[0].left)).toBeLessThanOrEqual(1);
    expect(Math.abs(boxes[i].right - boxes[0].right)).toBeLessThanOrEqual(1);
  }
}

for (const viewport of [{ width: 820, height: 1180 }, { width: 1180, height: 820 }, { width: 1440, height: 900 }]) {
  test(`catalog, menus, rules and regular play stack at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.goto("/");

    const shell = page.getByRole("main");
    const { x, width } = (await shell.boundingBox())!;
    expect(width).toBeLessThanOrEqual(720);
    expect(Math.abs(x * 2 + width - viewport.width)).toBeLessThanOrEqual(2);
    await expectStacked(page.locator(".catalog-group .catalog-game"));
    await page.screenshot({ path: info.outputPath("catalog.png") });

    await page.getByRole("button", { name: "Open Whist", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await expectStacked(page.locator(".table-room > *"));
    await page.screenshot({ path: info.outputPath("learn.png") });
    await page.getByRole("button", { name: /^Game rules/ }).click();
    await expectStacked(page.locator(".reference-sections > article"));
    await page.getByRole("button", { name: "Table", exact: true }).first().click();

    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await expectStacked(page.locator(".table-room > *"));
    await page.getByRole("button", { name: "Play Whist", exact: true }).click();
    const surface = page.getByRole("region", { name: "Whist full hand", exact: true });
    await expectStacked(surface.locator(":scope > .full-hand-summary, :scope > .play-board-region, :scope > .table-play-panel"));
    const hand = page.getByLabel("Your Whist hand", { exact: true });
    await expect(hand.getByRole("button")).toHaveCount(13);
    await hand.locator(".legal").first().click();
    const play = page.getByRole("button", { name: "Play card", exact: true });
    await expect(play).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("regular-whist.png") });
    await play.click();
    await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  });
}
