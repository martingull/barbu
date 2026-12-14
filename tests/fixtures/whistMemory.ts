import type { Page } from "@playwright/test";

export async function answerOptionalVoidApplication(page: Page) {
  const apply = page.getByRole("button", { name: "Use the clue", exact: true });
  if (!await apply.isVisible()) return;
  await apply.click();
  await page.getByLabel("Memory question", { exact: true }).getByRole("button", { name: "Yes", exact: true }).click();
  await page.getByRole("button", { name: "Check decision", exact: true }).click();
}
