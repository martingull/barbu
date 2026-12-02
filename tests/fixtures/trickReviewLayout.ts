import { expect, type Locator } from "@playwright/test";

export async function expectTrickReviewLayout(table: Locator) {
  const winner = table.locator(".cardholder-label.winning");
  await expect(winner).toHaveCount(1);
  await expect(winner).toHaveCSS("background-color", "rgb(245, 227, 148)");
  await expect(winner.locator("span")).toHaveCSS("color", "rgb(27, 40, 31)");
  await expect(winner).toHaveCSS("text-shadow", "none");
  if (await winner.locator("small").count()) {
    await expect(winner.locator("small")).toHaveCSS("color", "rgb(27, 40, 31)");
  }
  const issues = await table.locator(".cardholder.occupied").evaluateAll(holders => holders.flatMap(holder => {
    const bounds = holder.getBoundingClientRect();
    const label = holder.querySelector(".cardholder-label")!;
    const name = label.textContent?.trim();
    const labelBounds = label.getBoundingClientRect();
    const card = holder.querySelector(".table-card")!.getBoundingClientRect();
    const problems: string[] = [];
    if (card.bottom > labelBounds.top + 1) problems.push(`${name}: card overlaps label`);
    if (labelBounds.left < bounds.left || labelBounds.right > bounds.right || labelBounds.bottom > bounds.bottom) {
      problems.push(`${name}: label exceeds its slot`);
    }
    for (const line of label.children) {
      if (line.scrollWidth > line.clientWidth + 1) problems.push(`${name}: text clipped horizontally`);
    }
    return problems;
  }));
  expect(issues).toEqual([]);
}
