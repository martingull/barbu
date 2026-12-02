import { expect, test, type Page } from "@playwright/test";
import { createWhistSession } from "../../src/domain/whistSession";
import { saveWhistSession, whistSaveKey } from "../../src/persistence/whistSave";

async function openGame(page: Page, name: string, preview?: string) {
  await page.goto(preview ? `/?preview=${preview}&tab=learn` : "/");
  if (!preview || preview === "canasta") await page.getByRole("button", { name: `Open ${name}`, exact: true }).click();
}

test("all full games use the same Guided tab without changing Learn or independent Play", async ({ page }) => {
  for (const [name, goal, firstDecision, preview] of [
    ["Hearts", "penalty score", "swapping three cards"],
    ["Barbu", "contract tells you", "Choose a contract"],
    ["Whist", "above six", "follow the suit"],
    ["Spades", "share a trick target", "bid how many tricks"],
    ["Bridge", "set a contract", "South's cards"],
    ["Gin Rummy", "are deadwood", "face-down stock"],
    ["Belote", "cards you capture", "Take its suit"],
    ["Canasta", "a canasta", "two matching natural cards", "canasta"],
    ["Euchre", "at least three", "face-up card", "euchre"],
    ["Cribbage", "two separate ways", "extra hand scored by the dealer", "cribbage"]
  ]) {
    await openGame(page, name, preview);
    await expect(page.getByRole("tab")).toHaveText(["Learn", "Guided", "Play"]);
    await page.getByRole("tab", { name: "Guided", exact: true }).click();
    const guided = page.getByRole("tabpanel", { name: "Guided", exact: true });
    await expect(guided.getByText(goal, { exact: false })).toBeVisible();
    await expect(guided.getByText(firstDecision, { exact: false })).toBeVisible();
    await expect(guided.getByText("Your saved game stays separate.", { exact: true })).toBeVisible();
    await expect(guided.getByRole("button", { name: "Start guided hand", exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await expect(page.getByRole("tabpanel", { name: "Learn", exact: true })
      .getByRole("button", { name: "Start guided hand", exact: true })).toHaveCount(0);
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await expect(page.getByRole("tabpanel", { name: "Play", exact: true })
      .getByRole("button", { name: "Start guided hand", exact: true })).toHaveCount(0);
  }
});

test("Barbu returns to Guided from contract selection and from a coached hand", async ({ page }) => {
  await openGame(page, "Barbu");
  const guided = page.getByRole("tab", { name: "Guided", exact: true });
  const start = page.getByRole("button", { name: "Start guided hand", exact: true });
  await guided.click();
  await start.click();
  await page.getByRole("button", { name: "Back to table", exact: true }).click();
  await expect(guided).toHaveAttribute("aria-selected", "true");
  await start.click();
  await page.getByRole("button", { name: "Deal guided hand", exact: true }).click();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(guided).toHaveAttribute("aria-selected", "true");
});

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 1280, height: 800 }]) {
  test(`Guided stays visible and preserves the saved game at ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    const saved = saveWhistSession(createWhistSession(8, "rubber"), "2026-11-19");
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value),
      { key: whistSaveKey, value: JSON.stringify(saved) });
    await openGame(page, "Whist");
    const guidedTab = page.getByRole("tab", { name: "Guided", exact: true });
    await guidedTab.click();
    const guided = page.getByRole("tabpanel", { name: "Guided", exact: true });
    const sizes = await page.getByRole("tab").evaluateAll(tabs => tabs.map(tab => {
      const bounds = tab.getBoundingClientRect();
      return [bounds.width, bounds.height];
    }));
    expect(sizes).toHaveLength(3);
    for (const [width, height] of sizes) {
      expect(Math.abs(width - sizes[0][0])).toBeLessThan(1);
      expect(height).toBe(sizes[0][1]);
    }
    await expect(guided).toHaveClass(/\bplay-panel\b/);
    const start = guided.getByRole("button", { name: "Start guided hand", exact: true });
    await expect(start).toBeInViewport({ ratio: 1 });
    await expect(guided.getByText("Check which suit is trump.", { exact: false })).toBeInViewport({ ratio: 1 });
    expect(await guided.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath("guided-tab.png"), fullPage: true, scale: "css" });
    await start.click();
    await expect(page.getByRole("region", { name: "Turn guidance", exact: true })).toBeVisible();
    await expect(page.getByText("To 7 tricks", { exact: true })).toBeVisible();
    await page.getByLabel("Your Whist hand", { exact: true }).locator(".legal").first().click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    await expect(page.getByLabel("Trick winner explained")).toBeVisible();
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), whistSaveKey)).toEqual(saved);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await expect(guidedTab).toHaveAttribute("aria-selected", "true");
    await expect(start).toBeVisible();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await expect(page.getByRole("tabpanel", { name: "Play", exact: true })).toHaveClass(/\bplay-panel\b/);
    await page.getByRole("tabpanel", { name: "Play", exact: true }).getByRole("button", { name: "Continue Whist", exact: true }).click();
    await expect(page.getByLabel("Your Whist hand", { exact: true }).getByRole("button")).toHaveCount(13);
  });
}
