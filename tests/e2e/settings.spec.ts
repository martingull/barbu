import { expect, test } from "@playwright/test";

for (const width of [320, 393, 820]) {
  test(`settings entry and preferences fit at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : 740 });
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Settings", exact: true });
    await expect(menu).toBeInViewport({ ratio: 1 });
    const heading = page.getByRole("heading", { name: "Barbu", exact: true });
    expect((await menu.boundingBox())!.x).toBeGreaterThan((await heading.boundingBox())!.x);
    await page.screenshot({ path: info.outputPath(`catalog-settings-${width}.png`), scale: "css" });
    await menu.click();
    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
    const haptics = page.getByRole("switch", { name: "Haptic feedback" });
    const pace = page.getByRole("switch", { name: "Automatically continue tricks" });
    await haptics.click();
    await pace.click();
    await expect(haptics).toHaveAttribute("aria-checked", "false");
    await expect(pace).toHaveAttribute("aria-checked", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`settings-${width}.png`), scale: "css" });
    await page.getByRole("button", { name: "Games", exact: true }).click();
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await expect(page.getByRole("switch")).toHaveCount(0);
    await expect(menu).toHaveCount(0);
    await page.reload();
    await menu.click();
    await expect(haptics).toHaveAttribute("aria-checked", "false");
    await expect(pace).toHaveAttribute("aria-checked", "true");
  });
}
