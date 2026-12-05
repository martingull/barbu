import { expect, test } from "@playwright/test";
import { courseCatalog } from "../../src/lessons/courses";
import { spadesLearningSteps, type SpadesLearningTopic } from "../../src/lessons/spades/learning";
import { isSpadesChoiceTopic, spadesChoiceSteps } from "../../src/lessons/spades/choices";
import { spadesDef, spadesPartnerMiniHand } from "../../src/games/spades";

test("Spades bidding survives other games and every guided lesson", async ({ page }, info) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  const key = "barbu.savedSpadesRun.v1";
  await page.goto("/");
  await page.getByRole("button", { name: "Open Spades", exact: true }).click();
  await page.getByRole("button", { name: "Play Spades", exact: true }).click();
  await page.getByRole("button", { name: "Adjust bid", exact: true }).click();
  await page.getByRole("button", { name: "Increase You bid", exact: true }).click();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Open Whist", exact: true }).click();
  await page.getByRole("button", { name: "Play Whist", exact: true }).click();
  await page.locator(".full-hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Open Spades", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  const courses = courseCatalog.filter(course => course.game === "spades");
  let completed = 0;
  for (const [index, course] of courses.entries()) {
    if (course.pathStepId === "spades-counting") {
      await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
      await expect(page.getByRole("heading", { name: spadesPartnerMiniHand.title, exact: true })).toBeVisible();
      for (const [trick, card] of ["2 C", "5 S"].entries()) {
        await page.getByLabel("Your mini-hand").getByRole("button", { name: card, exact: true }).click();
        await page.getByRole("button", { name: "Play card", exact: true }).click();
        await page.getByRole("button", { name: trick ? "Finish mini-hand" : "Next trick", exact: true }).click();
      }
      await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
      await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
      completed++;
    }
    await page.locator(`[data-skill="${course.pathStepId}"] .lesson-topic`).click();
    const interactive = course.example.interactiveSteps ?? [];
    await page.getByRole("button", { name: interactive.length ? "Play example" : "See example", exact: true }).click();
    if (!interactive.length) await page.getByRole("button", { name: "Try cards", exact: true }).click();
    const action = (course.practiceTarget as { action: string }).action;
    const choiceSteps = isSpadesChoiceTopic(action) ? spadesChoiceSteps(action) : null;
    const steps = choiceSteps ? null : [...interactive, ...spadesLearningSteps(action as SpadesLearningTopic)];
    const count = choiceSteps?.length ?? steps!.length;
    for (let i = 0; i < count; i++) {
      if (choiceSteps) {
        const step = choiceSteps[i];
        await page.getByRole("group", { name: "Spades answer choices", exact: true }).getByRole("button", { name: step.options.find(option => option.id === step.correct)!.label, exact: true }).click();
      } else {
        const card = steps![i].trick.hand.find(card => steps![i].trick.cardOutcomes?.[card.id] === "good")!;
        await page.getByLabel("Your drill hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      }
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await page.getByRole("button", { name: i === count - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByRole("status")).toHaveText(index === courses.length - 1 ? "Spades learning path complete." : "Topic complete.");
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByLabel("Spades course progress")).toContainText(`${++completed} / ${spadesDef.learnSteps.length} complete`);
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key)).toEqual(saved);
  }
  await page.reload();
  await page.getByRole("button", { name: "Open Spades", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByLabel("Spades course progress")).toContainText(`${spadesDef.learnSteps.length} / ${spadesDef.learnSteps.length} complete`);
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Continue Spades", exact: true }).click();
  await expect(page.getByLabel("Spades bids for this hand")).toBeVisible();
  await expect(page.getByLabel(`You bid ${saved.bids.You}`, { exact: true })).toHaveText(String(saved.bids.You));
  await page.screenshot({ path: info.outputPath("spades-resumed-bids.png"), fullPage: true });
  await page.getByRole("button", { name: "Show cards", exact: true }).click();
  await page.getByRole("button", { name: "Start hand", exact: true }).click();
  await page.locator(".full-hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await page.getByRole("button", { name: "Next trick", exact: true }).click();
  await page.screenshot({ path: info.outputPath("spades-play.png"), fullPage: true });
  expect(errors).toEqual([]);
});
