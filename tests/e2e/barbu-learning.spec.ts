import { expect, test, type Page } from "@playwright/test";
import { startGuidedHand } from "../fixtures/startGuidedHand";
import { guidedLessons } from "../../src/lessons/catalog";
import { barbuDef } from "../../src/games/barbu";
import { barbuLearningSteps } from "../../src/lessons/barbu/learning";
import { barbuCourses } from "../../src/lessons/barbu/courses";
import { teachingLabels } from "../../src/lessons/learningPresentation";
import type { DrillStep } from "../../src/lessons/drillDecision";
import { formatCardText } from "../../src/presentation/cardDisplay";

async function learn(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}
async function startLesson(page: Page, index: number) {
  await page.locator(`[data-skill="${barbuDef.learnSteps[index].id}"] .lesson-topic`).click();
  const interactive = barbuCourses.find(course => course.pathStepId === barbuDef.learnSteps[index].id)?.example.interactiveSteps;
  await page.getByRole("button", { name: interactive?.length ? "Play example" : "See example", exact: true }).click();
  if (!interactive?.length) await page.getByRole("button", { name: "Try cards", exact: true }).click();
}
async function answer(page: Page, step: DrillStep) {
  const card = step.trick.hand.find(card => step.trick.cardOutcomes[card.id] === "good")
    ?? step.trick.hand.find(card => step.trick.legalCardIds.includes(card.id))!;
  await page.getByLabel("Your drill hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`all Barbu lessons share stages, reviews and completion at ${viewport.width}`, async ({ page }, info) => {
    test.setTimeout(60_000);
    await page.setViewportSize(viewport);
    await learn(page);
    for (const [topic, lesson] of guidedLessons.entries()) {
      await startLesson(page, topic);
      const steps = [...(barbuCourses.find(course => course.pathStepId === barbuDef.learnSteps[topic].id)?.example.interactiveSteps ?? []), ...barbuLearningSteps(lesson.id)];
      for (const [index, step] of steps.entries()) {
        const last = index === steps.length - 1;
        await expect(page.locator(".contract-status")).toContainText(`${index + 1} of ${steps.length}`);
        await expect(page.getByLabel("Drill decision")).toContainText(teachingLabels[step.teaching!.stage]);
        const board = (await page.locator(".play-board-region").boundingBox())!;
        await answer(page, step);
        await expect(page.getByLabel("Decision explained", { exact: true })).toBeVisible();
        const after = (await page.locator(".play-board-region").boundingBox())!;
        expect(Math.abs(after.height - board.height)).toBeLessThanOrEqual(1);
        const next = page.getByRole("button", { name: last ? "Finish topic" : "Next decision", exact: true });
        await expect(next).toBeInViewport({ ratio: 1 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await expect.poll(() => page.locator("img.card-face").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
        if (last) await page.screenshot({ path: info.outputPath(`${lesson.id}-feedback.png`) });
        await next.click();
      }
      await expect(page.getByLabel("Learning summary")).toContainText(`${steps.length} of ${steps.length} decisions matched the lesson's goal`);
      await expect(page.getByRole("button", { name: "Start guided hand", exact: true })).toHaveCount(0);
      await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
      await expect(page.getByLabel("Barbu course progress")).toContainText(`${topic + 1} / ${barbuDef.learnSteps.length} complete`);
    }
  });
}

test("Barbu locks mistakes, adds one companion and retains both decisions in review", async ({ page }) => {
  await learn(page);
  await startLesson(page, 5);
  for (const step of barbuCourses.find(course => course.id === "hearts-trumps")!.example.interactiveSteps!) {
    await answer(page, step);
    await page.getByRole("button", { name: "Next decision", exact: true }).click();
  }
  const steps = barbuLearningSteps("barbu-hearts-trumps");
  await page.getByLabel("Your drill hand").getByRole("button", { name: "2 D", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.getByLabel("Decision explained")).toContainText("5 reward points for East");
  await page.getByLabel("Your drill hand").getByRole("button", { name: "7 H", exact: true }).click();
  await expect(page.locator(".drill-hand .played")).toHaveAttribute("aria-label", "2 D");
  await page.getByRole("button", { name: "Try another example", exact: true }).click();
  await expect(page.getByLabel("Drill decision")).toContainText("Another example");
  for (const [index, step] of [steps[0].followUp!, steps[1], steps[2]].entries()) {
    await answer(page, step);
    await page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true }).click();
  }
  await expect(page.getByLabel("Learning summary")).toContainText("5 of 6 decisions");
  await page.getByText("Review decisions", { exact: true }).click();
  await expect(page.locator(".decision-review")).toHaveCount(6);
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await expect(page.getByLabel("Decision context")).toContainText("Winner?");
  await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
});

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1365, height: 900 }]) {
  for (const contract of ["No Last Two", "Domino"]) {
    test(`guided ${contract} completes and stays stable at ${viewport.width}`, async ({ page }, info) => {
      test.setTimeout(60_000);
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.setViewportSize(viewport);
      await learn(page);
      await page.getByRole("tab", { name: "Play", exact: true }).click();
      await page.getByRole("button", { name: "Play Barbu", exact: true }).click();
      await page.getByRole("button", { name: "Start hand", exact: true }).click();
      const saved = await page.evaluate(() => localStorage.getItem("barbu.savedPlayRun.v1"));
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
      await page.getByRole("tab", { name: "Learn", exact: true }).click();
      await startGuidedHand(page);
      await page.getByRole("radio", { name: contract, exact: true }).check();
      await expect(page.getByRole("heading", { name: "Choose a contract", exact: true })).toHaveCSS("color", "rgb(247, 250, 243)");
      await expect(page.getByLabel("Guided Barbu setup").locator("label").first()).toHaveCSS("color", "rgb(247, 250, 243)");
      await page.screenshot({ path: info.outputPath("guided-setup.png"), fullPage: true });
      await page.getByRole("button", { name: "Deal guided hand", exact: true }).click();
      const hand = page.getByLabel(`Your ${contract} hand`, { exact: true });
      const opening = await hand.locator("button").evaluateAll(cards => cards.map(card => card.getAttribute("aria-label")));
      const board = page.locator(".play-board-region");
      const baseline = (await board.boundingBox())!;
      for (let turn = 0; turn < 130; turn++) {
        if (await page.getByRole("heading", { name: "Guided hand complete", exact: true }).isVisible()) break;
        const box = (await board.boundingBox())!;
        expect(Math.abs(box.height - baseline.height)).toBeLessThanOrEqual(1);
        expect(Math.abs(box.y - baseline.y)).toBeLessThanOrEqual(1);
        const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
        expect((await guidance.boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height);
        const actions = (await page.locator(".table-play-panel > .action-row").boundingBox())!;
        expect(actions.y + actions.height).toBeLessThanOrEqual(viewport.height);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (turn === 0 || turn === 7) await page.screenshot({ path: info.outputPath(`guided-${turn}.png`) });
        const next = page.getByRole("button", { name: "Next trick", exact: true });
        if (await next.isVisible()) { await next.click(); continue; }
        await expect(guidance).toContainText("Rule:");
        if (contract === "Domino" && !await hand.locator(".legal").count()) await page.getByRole("button", { name: "Pass", exact: true }).click();
        else {
          const card = hand.locator(".legal").first();
          const label = (await card.getAttribute("aria-label"))!;
          await card.click();
          await expect(guidance).toContainText(formatCardText(label.replace(" ", "")));
          const selected = (await board.boundingBox())!;
          expect(Math.abs(selected.height - baseline.height)).toBeLessThanOrEqual(1);
          if (turn === 0) await page.screenshot({ path: info.outputPath("guided-selected.png") });
          await page.getByRole("button", { name: contract === "Domino" ? "Place card" : "Play card", exact: true }).click();
        }
      }
      await expect(page.getByRole("heading", { name: "Guided hand complete", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Next guided hand", exact: true })).toBeVisible();
      if (contract === "Domino") {
        await expect(page.getByLabel("Domino finishing order")).toContainText("+45");
        await expect(page.getByRole("region", { name: "Your Domino placements", exact: true })).toContainText("You");
      }
      else {
        const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
        await expect(recap).toContainText("Trick 12");
        await recap.locator("summary").first().click();
        await expect(recap.locator("details[open] img")).toHaveCount(4);
      }
      await page.screenshot({ path: info.outputPath("guided-complete.png"), fullPage: true });
      const suggestion = page.getByRole("region", { name: "Suggested next lesson", exact: true });
      const step = barbuDef.learnSteps.find(step => step.lessonId === guidedLessons.find(lesson => lesson.contract === contract)!.id)!;
      await expect(suggestion.getByRole("button", { name: contract === "Domino" ? `Practise ${step.title}` : /^Practise (Avoid the final tricks|Prepare for the final two)$/ })).toBeVisible();
      if (viewport.width === 320) {
        await page.getByRole("button", { name: "Replay", exact: true }).click();
        expect(await hand.locator("button").evaluateAll(cards => cards.map(card => card.getAttribute("aria-label")))).toEqual(opening);
        await page.getByRole("button", { name: "Table", exact: true }).first().click();
      } else if (viewport.width === 360) {
        await page.getByRole("button", { name: "Play without guidance", exact: true }).click();
        await expect(page.getByRole("button", { name: "Continue Play Barbu", exact: true })).toBeVisible();
      } else if (viewport.width === 820) {
        await suggestion.getByRole("button").click();
        await expect(page.getByRole("button", { name: /^(See example|Check answer)$/ })).toBeVisible();
        await page.getByRole("button", { name: "Table", exact: true }).first().click();
      } else {
        await page.getByRole("button", { name: "Next guided hand", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Guided hand complete", exact: true })).toHaveCount(0);
        await expect(hand.locator("button").first()).toBeVisible();
        expect(await hand.locator("button").evaluateAll(cards => cards.map(card => card.getAttribute("aria-label")))).not.toEqual(opening);
        await page.getByRole("button", { name: "Table", exact: true }).first().click();
      }
      await page.getByRole("tab", { name: "Learn", exact: true }).click();
      await expect(page.getByLabel("Barbu course progress")).toContainText(`0 / ${barbuDef.learnSteps.length} complete`);
      expect(await page.evaluate(() => localStorage.getItem("barbu.savedPlayRun.v1"))).toBe(saved);
      expect(errors).toEqual([]);
    });
  }
}

for (const contract of ["No Hearts", "No Queens", "King of Hearts", "No Tricks", "Hearts Trumps"]) {
  test(`guided ${contract} explains selections and returns to its lesson`, async ({ page }, info) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize({ width: 360, height: 740 });
    await learn(page);
    await startGuidedHand(page);
    await page.getByRole("radio", { name: contract, exact: true }).check();
    await page.getByRole("button", { name: "Deal guided hand", exact: true }).click();
    const board = page.locator(".play-board-region");
    const baseline = (await board.boundingBox())!;
    for (let turn = 0; turn < 30; turn++) {
      if (await page.getByRole("heading", { name: "Guided hand complete", exact: true }).isVisible()) break;
      const next = page.getByRole("button", { name: "Next trick", exact: true });
      if (await next.isVisible()) {
        await expect(page.getByRole("region", { name: "Turn guidance", exact: true })).toContainText(contract === "Hearts Trumps" ? "reward" : "penalty");
        await next.click();
        continue;
      }
      const hand = page.getByLabel(`Your ${contract} hand`, { exact: true });
      const card = hand.locator(".legal").first();
      const label = (await card.getAttribute("aria-label"))!;
      await card.click();
      await expect(page.getByRole("region", { name: "Turn guidance", exact: true })).toContainText(formatCardText(label.replace(" ", "")));
      const box = (await board.boundingBox())!;
      expect(Math.abs(box.height - baseline.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.y - baseline.y)).toBeLessThanOrEqual(1);
      const play = page.getByRole("button", { name: "Play card", exact: true });
      await expect(play).toBeInViewport({ ratio: 1 });
      if (turn === 0) await page.screenshot({ path: info.outputPath("selected-contract.png") });
      await play.click();
    }
    await expect(page.getByRole("heading", { name: "Guided hand complete", exact: true })).toBeVisible();
    const lesson = guidedLessons.find(lesson => lesson.contract === contract)!;
    const step = barbuDef.learnSteps.find(step => step.lessonId === lesson.id)!;
    const suggestion = page.getByRole("region", { name: "Suggested next lesson", exact: true }).getByRole("button");
    const action = (await suggestion.textContent())!.trim();
    expect(barbuDef.learnSteps.some(topic => action === `Practise ${topic.title}`)).toBe(true);
    await suggestion.click();
    if (action === `Practise ${step.title}`) {
      await expect(page.getByLabel(`${contract} course content`, { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "See example", exact: true }).click();
      await page.getByRole("button", { name: "Try cards", exact: true }).click();
    }
    await expect(page.getByLabel("Drill decision", { exact: true })).toContainText("Worked example");
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await expect(page.getByLabel("Barbu course progress")).toContainText(`0 / ${barbuDef.learnSteps.length} complete`);
    expect(await page.evaluate(() => localStorage.getItem("barbu.savedPlayRun.v1"))).toBeNull();
    expect(errors).toEqual([]);
  });
}
