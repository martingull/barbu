import { expect, test, type Page } from "@playwright/test";
import { canastaTopics } from "../../src/games/canasta";
import { canastaReviewAdapter, canastaReviewStep } from "../../src/lessons/canasta/review";
import { canastaExerciseChoices, answerCanastaExercise, isCanastaDiscardTopic } from "../../src/lessons/canasta/exercises";
import { planLearningReview, type ReviewDecision } from "../../src/domain/learningReview";
import type { LearningEvidence } from "../../src/domain/learningEvidence";
import { createCanastaSession } from "../../src/domain/canastaSession";
import { canastaSaveKey, saveCanastaSession } from "../../src/persistence/canastaSave";
import { createHeartsSession } from "../../src/domain/heartsSession";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";
import { compareCanastaCardsForDisplay, sortCardsForDisplay } from "../../src/presentation/cardOrdering";
import { formatCardLabel } from "../../src/presentation/cardDisplay";

test.skip(process.env.VITE_CANASTA_PREVIEW !== "1" && process.env.BARBU_PACKAGED_PREVIEW !== "1", "Run a Canasta preview configuration.");
const evidenceKey = "barbu.learningEvidence.v1", progressKey = "barbu.courseProgress.v1", weak = { attempts: 2, correct: 1, total: 3 };
async function seed(page: Page, evidence: LearningEvidence, completed = Object.keys(evidence)) {
  const saves = {
    [canastaSaveKey]: saveCanastaSession(createCanastaSession(9), "2026-11-28T12:00:00Z"),
    [heartsSaveKey]: saveHeartsSession(createHeartsSession(3), "2026-11-28T12:00:00Z")
  };
  await page.addInitScript(({ evidence, completed, saves, evidenceKey, progressKey }) => {
    if (localStorage.getItem("canasta-review-test")) return;
    localStorage.setItem("canasta-review-test", "1");
    localStorage.setItem(evidenceKey, JSON.stringify({ version: 1, skills: evidence }));
    localStorage.setItem(progressKey, JSON.stringify(Object.fromEntries(completed.map(id => [id, true]))));
    for (const [key, value] of Object.entries(saves)) localStorage.setItem(key, JSON.stringify(value));
  }, { evidence, completed, saves, evidenceKey, progressKey });
  await page.goto("/?preview=canasta");
  await page.getByRole("button", { name: "Open Canasta", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}
async function stored(page: Page) {
  return page.evaluate(({ evidenceKey, progressKey, keys }) => ({
    evidence: JSON.parse(localStorage.getItem(evidenceKey)!).skills, progress: localStorage.getItem(progressKey),
    history: localStorage.getItem("barbu.playHistory.v1"), saves: keys.map(key => localStorage.getItem(key))
  }), { evidenceKey, progressKey, keys: [canastaSaveKey, heartsSaveKey] });
}
function planFor(evidence: LearningEvidence) {
  return planLearningReview(canastaTopics.map(topic => ({ ...topic, positions: canastaReviewAdapter.positions[topic.action] })), evidence,
    Object.fromEntries(Object.keys(evidence).map(id => [id, true])));
}
async function answer(page: Page, decision: ReviewDecision, good = true) {
  const step = canastaReviewStep(decision.action, decision.position), choices = canastaExerciseChoices(decision.action, step);
  const choice = choices.find(choice => answerCanastaExercise(decision.action, step, choice.id).good === good)!;
  await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
  await expect(page.locator(".explanation")).toHaveCount(0);
  const hand = page.getByLabel("Canasta exercise hand", { exact: true });
  const cards = sortCardsForDisplay(step.session.hand.hands[0], compareCanastaCardsForDisplay);
  if (isCanastaDiscardTopic(decision.action)) {
    expect(await hand.getByRole("button").evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label"))))
      .toEqual(cards.map(card => `${formatCardLabel(card)}, pack ${Number(card.id[0]) + 1}`));
    const card = step.session.hand.hands[0].find(card => card.id === choice.id)!;
    await hand.getByRole("button", { name: `${formatCardLabel(card)}, pack ${Number(card.id[0]) + 1}`, exact: true }).click();
  } else {
    expect(await hand.locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt")))).toEqual(cards.map(formatCardLabel));
    await page.getByLabel("Canasta choices").getByRole("button", { name: choice.label, exact: true }).click();
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  const result = answerCanastaExercise(decision.action, step, choice.id);
  await expect(page.locator(".outcome")).toHaveText(result.good ? "Good" : result.illegal ? "Illegal" : "Risky");
  await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
}
async function next(page: Page, last: boolean) {
  const button = page.getByRole("button", { name: last ? "Finish review" : "Next decision", exact: true });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();
}

test("Canasta pile review shows the resulting hand without changing saved play", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const evidence = { "canasta-pile": weak };
  await seed(page, evidence);
  const before = await stored(page), plan = planFor(evidence);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of plan.entries()) {
    const step = canastaReviewStep(decision.action, decision.position);
    const take = answerCanastaExercise("pile", step, "yes").good;
    await answer(page, decision);
    await expect(page.getByLabel("Pickup outcome")).toContainText(take ? "Pile0" : "Pile2");
    await next(page, index === plan.length - 1);
  }
  expect((await stored(page)).saves).toEqual(before.saves);
});

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Canasta mixed review fits ${size.width}px, preserves play and retains rank-first recaps`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
    const evidence = { "canasta-opening": weak, "canasta-risk": weak, "canasta-discard": weak, "hearts-object": weak };
    await seed(page, evidence);
    const before = await stored(page), plan = planFor(evidence);
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`${index + 1} of 5`);
      const hand = page.getByLabel("Canasta exercise hand", { exact: true });
      const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
      const original = { hand: (await hand.boundingBox())!, guidance: (await guidance.boundingBox())! };
      if (decision.action === "risk") await expect(page.getByRole("region", { name: "Canasta public position", exact: true })).toBeVisible();
      await answer(page, decision, index !== 1);
      expect((await hand.boundingBox())!.y).toBeCloseTo(original.hand.y, 0);
      expect((await guidance.boundingBox())!.height).toBeCloseTo(original.guidance.height, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect.poll(() => page.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      const button = page.getByRole("button", { name: index === 4 ? "Finish review" : "Next decision", exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      if (index < 3) await page.screenshot({ path: info.outputPath(`canasta-review-${decision.action}.png`) });
      await next(page, index === 4);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    const after = await stored(page);
    expect(after).toMatchObject({ progress: before.progress, history: before.history, saves: before.saves });
    expect(after.evidence["canasta-opening"]).toEqual({ ...weak, review: { attempts: 1, correct: 2, total: 2, nextPosition: 2 } });
    expect(after.evidence["canasta-risk"].review).toMatchObject({ correct: 1, total: 2 });
    expect(after.evidence["hearts-object"]).toEqual(weak);
    await page.getByText("Review decisions", { exact: true }).click();
    const recap = page.locator(".decision-review").nth(2);
    await recap.locator("summary").click();
    const cards = canastaReviewStep("discard", 0).session.hand.hands[0];
    expect(await recap.getByRole("group", { name: "Your hand", exact: true }).locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt"))))
      .toEqual(sortCardsForDisplay(cards, compareCanastaCardsForDisplay).map(formatCardLabel));
    await page.screenshot({ path: info.outputPath("canasta-review-result.png"), fullPage: true });
    await page.getByRole("button", { name: "More review", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("1 of 3");
    await expect(page.getByRole("heading", { name: "Finish queens", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    expect(await stored(page)).toEqual(after);
    expect(errors).toEqual([]);
  });
}

for (const topic of canastaTopics) {
  test(`${topic.title} review completes three independent decisions without new lesson credit`, async ({ page }) => {
    const evidence = { [topic.id]: weak };
    await seed(page, evidence);
    const before = await stored(page);
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of planFor(evidence).entries()) { await answer(page, decision); await next(page, index === 2); }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByLabel("Learning summary")).toContainText("3 of 3 decisions matched");
    await expect(page.getByRole("button", { name: "More review", exact: true })).toHaveCount(0);
    const after = await stored(page);
    expect(after.evidence[topic.id]).toEqual({ ...weak, review: { attempts: 1, correct: 3, total: 3, nextPosition: 3 } });
    expect(after).toMatchObject({ progress: before.progress, history: before.history, saves: before.saves });
    await page.getByRole("button", { name: "Go to Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continue Canasta", exact: true })).toBeVisible();
  });
}

test("Canasta review distinguishes old completions and clean results, and preserves other games on reset", async ({ page }) => {
  const evidence = { "canasta-values": { ...weak, correct: 3 }, "canasta-risk": weak, "hearts-object": weak };
  await seed(page, evidence, [...canastaTopics.map(topic => topic.id), "canasta-open-pile"]);
  const before = await stored(page);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await answer(page, planFor({ "canasta-risk": weak })[0]);
  await next(page, false);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of planFor({ "canasta-risk": weak }).entries()) { await answer(page, decision); await next(page, index === 2); }
  await page.reload();
  await page.getByRole("button", { name: "Open Canasta", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence).toEqual({ "hearts-object": weak });
  expect(after).toMatchObject({ history: before.history, saves: before.saves });
});
