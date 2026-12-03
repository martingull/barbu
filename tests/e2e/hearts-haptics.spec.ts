import { expect, test, type Page } from "@playwright/test";

async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
}

async function openHearts(page: Page, tab = "Play") {
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: tab, exact: true }).click();
}

async function mockVibration(page: Page) {
  await page.addInitScript(() => {
    const pulses: (number | number[])[] = [];
    Object.defineProperty(window, "testHapticPulses", { value: pulses });
    Object.defineProperty(navigator, "vibrate", { value: (pattern: number | number[]) => { pulses.push(pattern); return true; } });
  });
  return () => page.evaluate(() => (window as unknown as { testHapticPulses: (number | number[])[] }).testHapticPulses);
}

test("Hearts haptic switch persists and only accepted decisions use vibration", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const pulses = await mockVibration(page);
  await page.goto("/");
  await openSettings(page);
  const toggle = page.getByRole("switch", { name: "Haptic feedback" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await page.screenshot({ path: info.outputPath("hearts-haptic-setting.png"), scale: "css", fullPage: true });
  await openHearts(page);
  await page.getByRole("button", { name: "Play Hearts", exact: true }).click();
  const cards = page.getByLabel("Your Hearts passing hand", { exact: true }).getByRole("button");
  for (let i = 0; i < 3; i++) await cards.nth(i).click();
  expect(await pulses()).toEqual([8, 8, 8]);
  await page.getByRole("button", { name: "Pass cards", exact: true }).click();
  await page.getByLabel("Your Hearts hand").locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  expect(await pulses()).toEqual([8, 8, 8, 15, 8, 15]);
  await page.getByRole("button", { name: "Next trick", exact: true }).click();
  expect(await pulses()).toHaveLength(6);
  await page.getByLabel("Hearts full hand", { exact: true }).getByRole("button", { name: "Table", exact: true }).click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await openSettings(page);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await openSettings(page);
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await openHearts(page);
  await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
  await page.getByLabel("Your Hearts hand").locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  expect(await pulses()).toEqual([]);
});

test("guided Hearts uses the same device haptic preference", async ({ page }) => {
  const pulses = await mockVibration(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  const cards = page.getByLabel("Your Hearts passing hand").getByRole("button");
  for (let i = 0; i < 3; i++) await cards.nth(i).click();
  await page.getByRole("button", { name: "Pass cards", exact: true }).click();
  await page.getByLabel("Your Hearts hand").locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  expect(await pulses()).toEqual([8, 8, 8, 15, 8, 15]);
  await page.getByRole("button", { name: "Next trick", exact: true }).click();
  expect(await pulses()).toHaveLength(6);
  await page.getByLabel("Hearts full hand", { exact: true }).getByRole("button", { name: "Table", exact: true }).click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await openSettings(page);
  await page.getByRole("switch", { name: "Haptic feedback" }).click();
  await openHearts(page, "Guided");
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  await page.getByLabel("Your Hearts passing hand").getByRole("button").first().click();
  expect(await pulses()).toHaveLength(6);
});
