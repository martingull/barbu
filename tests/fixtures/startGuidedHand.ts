import type { Page } from "@playwright/test";

export async function startGuidedHand(page: Page) {
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("tabpanel", { name: "Guided", exact: true })
    .getByRole("button", { name: "Start guided hand", exact: true }).click();
}
