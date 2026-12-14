import { expect, test, type Page } from "@playwright/test";
import { memorySkills, memorySkillSteps } from "../../src/lessons/card-counting/skills";
import { memoryAnswerLabel } from "../../src/features/card-counting/countingPresentation";

async function openCounting(page: Page) {
  await page.goto("/");
  await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`all six memory techniques teach, hide and review at ${viewport.width}px`, async ({ page }, info) => {
    test.setTimeout(60_000);
    await page.setViewportSize(viewport);
    await openCounting(page);
    for (const skill of memorySkills) {
      await page.getByRole("button", { name: new RegExp(`^${skill.title}\\b`) }).click();
      for (const [index, step] of memorySkillSteps(skill.action).entries()) {
        const observed = page.getByLabel("Observed cards", { exact: true });
        for (const [groupIndex, trick] of step.tricks.entries()) {
          await expect(observed.locator("img.card-face")).toHaveCount(trick.length);
          if (groupIndex < step.tricks.length - 1) await page.getByRole("button", { name: "Next group", exact: true }).click();
        }
        if (step.ownCards.length) await expect(page.getByLabel("Your known cards").locator("img")).toHaveCount(step.ownCards.length);
        await expect(page.getByRole("button", { name: "Answer memory" })).toBeVisible();
        if (index === 0 && skill.action === "count-remaining") await page.screenshot({ path: info.outputPath("count-remaining-before.png"), scale: "css" });
        await page.getByRole("button", { name: "Answer memory" }).click();
        await expect(observed).toHaveCount(0);
        await expect(page.getByLabel("Memory question")).toBeVisible();
        await expect(page.getByRole("button", { name: "Check memory" })).toBeDisabled();
        await page.locator(".memory-options").getByRole("button", { name: memoryAnswerLabel(step.question.answer), exact: true }).click();
        await page.getByRole("button", { name: "Check memory" }).click();
        await expect(page.locator(".memory-prompt .outcome")).toContainText("Correct.");
        await expect(observed.locator("img.card-face")).toHaveCount(step.tricks.flat().length);
        const next = page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true });
        await expect(next).toBeInViewport();
        const layout = await page.locator(".memory-skill").evaluate(surface => {
          const header = document.querySelector(".table-play-topbar")!.getBoundingClientRect();
          const first = surface.querySelector(".memory-own, .memory-prompt")!.getBoundingClientRect();
          return first.top >= header.bottom - 1;
        });
        expect(layout).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (index === 0 && skill.action === "count-remaining") await page.screenshot({ path: info.outputPath("count-remaining-after.png"), scale: "css" });
        await next.click();
      }
      await expect(page.getByLabel("Learning summary")).toContainText("3 of 3 decisions");
      await page.getByText("Review decisions", { exact: true }).click();
      await expect(page.locator(".decision-review")).toHaveCount(3);
      await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    }
  });
}

test("danger memory reveals the checkpoint before asking without exposing aggregate penalties", async ({ page }) => {
  await openCounting(page);
  await page.getByRole("button", { name: /^Barbu: Avoid queens/ }).click();
  for (let trick = 1; trick <= 13; trick++) {
    await page.locator(".full-hand-card.legal").first().click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    if ([3, 7, 11].includes(trick)) {
      await expect(page.getByLabel("No Queens hand table").locator(".table-card")).toHaveCount(4);
      await expect(page.getByLabel("Memory question")).toHaveCount(0);
      await page.getByRole("button", { name: "Answer memory" }).click();
      await expect(page.getByLabel("No Queens hand score")).not.toContainText(/penalty|points|\/ 24/i);
      await expect(page.getByLabel("No Queens hand table")).toHaveCount(0);
      await page.locator(".memory-options button").first().click();
      await page.getByRole("button", { name: "Check memory" }).click();
    }
    if (trick < 13) await page.getByRole("button", { name: "Next trick", exact: true }).click();
  }
  await expect(page.getByLabel("Barbu: Avoid queens intermission")).toContainText("Queen penalty");
  await page.getByText("Review decisions", { exact: true }).click();
  await expect(page.locator(".decision-review")).toHaveCount(3);
});
