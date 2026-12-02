import { euchreDef } from "../../src/games/euchre";
import { expect, test, type Page } from "@playwright/test";
import { euchreLearningSteps, euchreExerciseChoices, continueEuchreLinkedSteps, type EuchreExerciseStep } from "../../src/lessons/euchre/exercises";
import { euchreRecommendedChoice } from "../../src/domain/euchreLearning";
import { createEuchreSession } from "../../src/domain/euchreSession";
import { euchreSaveKey, saveEuchreSession } from "../../src/persistence/euchreSave";

async function answer(page: Page, step: EuchreExerciseStep, id = euchreRecommendedChoice(step)) {
  if (["bower", "follow", "discard", "partner", "win-enough"].includes(step.kind)) {
    const card = step.hand.find(card => card.id === id)!;
    await page.getByLabel("Your Euchre exercise hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
  } else {
    const choice = euchreExerciseChoices(step).find(choice => choice.id === id)!;
    await page.getByLabel("Euchre answer choices", { exact: true }).getByRole("button", { name: choice.label, exact: true }).click();
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
}

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`self-contained Euchre path preserves old lessons and links real choices at ${size.width}`, async ({ page }, info) => {
    test.setTimeout(90000);
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const progress = Object.fromEntries(["bowers", "follow", "order", "second", "partner", "score"].map(action => [`euchre-${action}`, true]));
    const saved = JSON.stringify(saveEuchreSession(createEuchreSession(7), "2026-11-28"));
    await page.addInitScript(({ progress, saved, key }) => {
      localStorage.setItem("barbu.courseProgress.v1", JSON.stringify(progress));
      localStorage.setItem(key, saved);
    }, { progress, saved, key: euchreSaveKey });
    await page.goto("/?preview=euchre&tab=learn");
    await expect(page.getByLabel("Euchre progress", { exact: true })).toContainText(`6 / ${euchreDef.learnSteps.length} complete`);
    await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
    await expect(page.getByLabel("Euchre course content", { exact: true })).toContainText("24-card pack");
    await expect(page.getByLabel("Euchre course content", { exact: true })).toContainText("four cards are one trick");
    await page.getByRole("button", { name: "See example", exact: true }).click();
    await page.getByRole("button", { name: "Try cards", exact: true }).click();
    for (const [index, step] of euchreLearningSteps("first-trick").entries()) {
      await expect(page.getByLabel("Your Euchre exercise hand", { exact: true })).toHaveCount(0);
      const before = (await page.locator(".play-board-region").boundingBox())!;
      await expect(page.locator(".play-board-region img.card-face")).toHaveCount(4);
      await answer(page, step);
      await expect(page.getByLabel("Turn guidance", { exact: true })).toContainText("one trick for that partnership");
      expect(Math.abs((await page.locator(".play-board-region").boundingBox())!.height - before.height)).toBeLessThanOrEqual(1);
      const next = page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true });
      await expect(next).toBeInViewport({ ratio: 1 });
      if (index === 2) await page.screenshot({ path: info.outputPath("first-trick-feedback.png") });
      await next.click();
    }
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByLabel("Euchre progress", { exact: true })).toContainText(`7 / ${euchreDef.learnSteps.length} complete`);
    await page.locator('[data-skill="euchre-hand"] .lesson-topic').click();
    let steps = euchreLearningSteps("hand");
    await answer(page, steps[0]);
    await page.getByRole("button", { name: "Next decision", exact: true }).click();
    const other = steps[1].hand.find(card => card.id !== euchreRecommendedChoice(steps[1]))!;
    await answer(page, steps[1], other.id);
    steps = continueEuchreLinkedSteps(steps, 1, other.id);
    await page.getByRole("button", { name: "Try another example", exact: true }).click();
    await answer(page, steps[1].followUp!);
    await page.getByRole("button", { name: "Next decision", exact: true }).click();
    const expected = steps[2].hand.map(card => `${card.rank} ${card.suit}`).sort();
    expect(await page.getByLabel("Your Euchre exercise hand", { exact: true }).getByRole("button")
      .evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label")).sort())).toEqual(expected);
    expect(expected).not.toContain(`${other.rank} ${other.suit}`);
    await answer(page, steps[2]);
    await expect(page.getByLabel("Turn guidance", { exact: true })).toContainText("after your own dealer discard");
    await expect(page.locator(".play-board-region img.card-face")).toHaveCount(4);
    await page.screenshot({ path: info.outputPath("linked-first-trick-feedback.png") });
    await page.getByRole("button", { name: "Finish topic", exact: true }).click();
    await expect(page.getByText("3 of 4 decisions matched the lesson's goal.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByLabel("Euchre progress", { exact: true })).toContainText(`8 / ${euchreDef.learnSteps.length} complete`);
    await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toBeVisible();
    await page.locator('[data-skill="euchre-alone"] .lesson-topic').click();
    for (const [index, step] of euchreLearningSteps("alone").entries()) {
      await answer(page, step);
      await expect(page.getByLabel("Turn guidance", { exact: true })).toContainText("Either format is legal");
      const next = page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true });
      await expect(next).toBeInViewport({ ratio: 1 });
      await next.click();
    }
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByLabel("Euchre progress", { exact: true })).toContainText(`9 / ${euchreDef.learnSteps.length} complete`);
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!));
    for (const key of Object.keys(progress)) expect(after[key]).toBe(true);
    expect(await page.evaluate(key => localStorage.getItem(key), euchreSaveKey)).toBe(saved);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
