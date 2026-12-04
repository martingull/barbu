import { expect, test } from "@playwright/test";
import { heartsSaveKey } from "../../src/persistence/heartsSave";

for (const width of [320, 360, 820]) {
  test(`Hearts opponent choice and saved match stay independent at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : width === 320 ? 568 : 740 });
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    const picker = page.getByRole("group", { name: "New match opponents" });
    const jack = picker.getByRole("radio", { name: "Jack of Clubs, Easy" });
    const dame = picker.getByRole("radio", { name: "Black Lady, Medium" });
    const barbu = picker.getByRole("radio", { name: "Barbu, Hard" });
    const savedProfile = () => page.evaluate(key => {
      const saved = JSON.parse(localStorage.getItem(key)!);
      return (saved.heartsPassingHand ?? saved.fullHand).heartsOpponentProfile;
    }, heartsSaveKey);
    await expect(barbu).toBeChecked();
    await picker.getByText("Jack of Clubs", { exact: true }).click();
    await expect(jack).toBeChecked();
    await expect(picker.locator("img")).toHaveCount(3);
    expect(await picker.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    const boxes = await picker.locator("label").evaluateAll(labels => labels.map(label => ({ width: label.clientWidth, scrollWidth: label.scrollWidth, x: label.getBoundingClientRect().x, right: label.getBoundingClientRect().right })));
    for (const box of boxes) {
      expect(box.scrollWidth).toBeLessThanOrEqual(box.width + 1);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
    }
    await page.screenshot({ path: info.outputPath(`hearts-opponents-${width}.png`), scale: "css", fullPage: true });
    await page.getByRole("button", { name: "Play Hearts", exact: true }).click();
    expect(await savedProfile()).toBe("jack");
    const cards = page.getByLabel("Your Hearts passing hand", { exact: true }).getByRole("button");
    for (let i = 0; i < 3; i++) await cards.nth(i).click();
    await page.getByRole("button", { name: "Pass cards", exact: true }).click();
    const table = page.getByLabel("Hearts hand table", { exact: true });
    await expect(table.locator(".tutor-slot .cardholder-label span")).toHaveText("North");
    await expect(table.locator(".right-slot .cardholder-label span")).toHaveText("East");
    await expect(table.locator(".you-slot .cardholder-label span")).toHaveText("South");
    await expect(table.locator(".left-slot .cardholder-label span")).toHaveText("West");
    await expect(table).not.toContainText("Jack");
    await expect(page.getByLabel("Hearts hand", { exact: true })).toContainText("Hand 1 · Easy");
    await expect(picker).toHaveCount(0);
    await page.getByLabel("Hearts full hand", { exact: true }).getByRole("button", { name: "Table", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await picker.getByText("Black Lady", { exact: true }).click();
    await expect(dame).toBeChecked();
    expect(await savedProfile()).toBe("jack");
    await expect(page.locator(".saved-run-note")).toContainText("Jack (Easy)");
    await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
    await expect(table.locator(".tutor-slot .cardholder-label span")).toHaveText("North");
    await expect(page.getByLabel("Hearts hand", { exact: true })).toContainText("Hand 1 · Easy");
    await page.getByLabel("Hearts full hand", { exact: true }).getByRole("button", { name: "Table", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Play Hearts", exact: true }).click();
    expect(await savedProfile()).toBe("dame");
  });
}
