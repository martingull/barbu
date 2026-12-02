import { expect, test, type Page } from "@playwright/test";
import { startGuidedHand } from "../fixtures/startGuidedHand";
import { formatCardText } from "../../src/presentation/cardDisplay";
import { createWhistSession } from "../../src/domain/whistSession";
import { whistCompletedDecisions, whistPreferredDecision } from "../../src/domain/whistDecisionReview";
import { whistDecisionCopy } from "../../src/features/whist/whistGuidance";
import { saveWhistSession, whistSaveKey } from "../../src/persistence/whistSave";
import { whistLearningSteps } from "../../src/lessons/whist/learning";
import { whistCourses } from "../../src/lessons/whist/courses";
import { whistDef, whistStrategyTopics, type WhistLearnPathAction } from "../../src/games/whist";

async function learn(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Whist", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}

for (const size of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`Whist independent review connects a completed hand to Learn without editing the match at ${size.width}px`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const saved = JSON.stringify(saveWhistSession(createWhistSession(2, "rubber"), "2026-12-02"));
    await page.addInitScript(({ key, saved }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
    }, { key: whistSaveKey, saved });
    await learn(page);
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Continue Whist", exact: true }).click();
    const hand = page.getByLabel("Your Whist hand", { exact: true });
    const reviewButton = page.getByRole("button", { name: "Review your decisions", exact: true });
    await expect(reviewButton).toHaveCount(0);
    await expect(page.getByLabel("Whist hand decision", { exact: true })).not.toContainText("Tactic:");
    const cards = ["7 S", "6 H", "Q H", "A H", "4 C", "6 C", "10 C", "J C", "A C", "3 D", "4 D", "9 D", "K D"];
    for (const [index, card] of cards.entries()) {
      await hand.getByRole("button", { name: card, exact: true }).click();
      await page.getByRole("button", { name: "Play card", exact: true }).click();
      if (index < 12) await page.getByRole("button", { name: "Next trick", exact: true }).click();
    }
    const before = await page.evaluate(key => localStorage.getItem(key)!, whistSaveKey);
    const session = JSON.parse(before);
    const preferred = whistPreferredDecision(whistCompletedDecisions(session))!;
    const lesson = whistDef.learnSteps.find(step => step.action === whistDecisionCopy(preferred).action)!;
    await expect(page.getByRole("region", { name: "Your hand in review" })).toHaveCount(0);
    await expect(reviewButton).toHaveAttribute("aria-expanded", "false");
    await reviewButton.click();
    await expect(page.getByRole("button", { name: "Hide decision review", exact: true })).toHaveAttribute("aria-expanded", "true");
    const recap = page.getByRole("region", { name: "Your hand in review" });
    await expect(recap).toBeVisible();
    await expect(recap).toContainText(whistDecisionCopy(preferred).summary);
    await recap.locator("summary").first().click();
    await expect(recap.locator("details[open] img")).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("whist-independent-review.png"), fullPage: true });
    await page.getByRole("button", { name: "Hide decision review", exact: true }).click();
    await expect(recap).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Suggested next lesson", exact: true })).toHaveCount(0);
    await expect(reviewButton).toHaveAttribute("aria-expanded", "false");
    await reviewButton.click();
    await page.getByRole("button", { name: `Practise ${lesson.title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), whistSaveKey)).toBe(before);
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Continue Whist", exact: true }).click();
    await expect(reviewButton).toBeVisible();
    await reviewButton.click();
    await expect(recap).toContainText(whistDecisionCopy(preferred).summary);
    await page.getByRole("button", { name: /Next hand|Next game/, exact: true }).click();
    await expect(hand).toBeVisible();
    await expect(reviewButton).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

for (const width of [320, 360]) {
  test(`Whist foundations teach winning sides and next leaders without changing a saved game at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 740 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const saved = JSON.stringify(saveWhistSession(createWhistSession(8, "rubber"), "2026-11-19"));
    await page.addInitScript(({ key, saved }) => localStorage.setItem(key, saved), { key: whistSaveKey, saved });
    await learn(page);
    await page.getByRole("button", { name: /^1 .*Win tricks together/ }).click();
    await expect(page.getByLabel("Whist course content")).toContainText("classic Whist");
    await page.getByRole("button", { name: "See example", exact: true }).click();
    await page.getByRole("button", { name: "Try cards", exact: true }).click();
    const steps = whistLearningSteps("object");
    const table = page.getByLabel("Drill card table", { exact: true });
    for (const [index, step] of [...steps, steps[2].followUp!].entries()) {
      await expect(table.locator("img")).toHaveCount(4);
      const before = await table.innerHTML();
      const card = index === 2 ? step.trick.hand.find(card => card.id === "AH")!
        : step.trick.hand.find(card => step.trick.cardOutcomes[card.id] === "good")!;
      await page.getByLabel("Which card won?", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      expect(await table.innerHTML()).toBe(before);
      await expect(page.getByLabel("Whist decision breakdown")).toContainText("Next lead");
      await expect(page.getByLabel("Whist decision breakdown")).toContainText("Trick for");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const next = page.getByRole("button", { name: index === 2 ? "Try another example" : index === 3 ? "Finish topic" : "Next decision", exact: true });
      await expect(next).toBeInViewport({ ratio: 1 });
      if (index === 0) await page.screenshot({ path: info.outputPath("whist-foundation-feedback.png") });
      await next.click();
    }
    await expect(page.getByRole("status")).toHaveText("Topic complete.");
    await page.getByText("Review decisions", { exact: true }).click();
    await page.locator(".decision-review summary").first().click();
    const review = page.getByRole("region", { name: "Decision 1 review", exact: true });
    await expect(review.locator("img")).toHaveCount(4);
    await expect(review).not.toContainText("Your hand before your choice");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!)))
      .toEqual({ "whist-object": true });
    const evidence = await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.learningEvidence.v1")!));
    expect(evidence.skills["whist-object"]).toMatchObject({ total: 4, correct: 3, attempts: 1 });
    expect(await page.evaluate(key => localStorage.getItem(key), whistSaveKey)).toBe(saved);
    await page.getByRole("button", { name: "Next lesson", exact: true }).click();
    await expect(page.getByLabel("Drill decision", { exact: true })).toContainText("You still have clubs");
    await expect(page.getByLabel("Your drill hand", { exact: true }).getByRole("button")).toHaveCount(3);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toBeVisible();
    await expect(page.getByLabel("Personalised review", { exact: true })).toContainText("3 decisions");
    expect(errors).toEqual([]);
  });
}

test("Whist rules explain the club format rather than promising whist-drive scoring", async ({ page }, info) => {
  await learn(page);
  await page.getByRole("button", { name: /^Game rules Read the rules/ }).click();
  await expect(page.getByText("Before Playing At A Club", { exact: true })).toBeVisible();
  await expect(page.getByText(/Ask how trumps are chosen/)).toContainText("fixed number of deals");
  await expect(page.getByText(/Ask how trumps are chosen/)).toContainText("Bid Whist and Solo Whist are different games");
  await page.locator("article").filter({ hasText: "Before Playing At A Club" })
    .screenshot({ path: info.outputPath("whist-club-rules.png") });
});

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`guided Whist completes with stable geometry at ${size.width}x${size.height}`, async ({ page }, info) => {
    test.setTimeout(60_000);
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const saved = JSON.stringify(saveWhistSession(createWhistSession(8, "rubber"), "2026-10-29"));
    await page.addInitScript(({ key, saved }) => {
      localStorage.setItem(key, saved);
      localStorage.setItem("barbu.practiceSeed.v1", "8");
    }, { key: whistSaveKey, saved });
    await learn(page);
    await startGuidedHand(page);
    const hand = page.getByLabel("Your Whist hand", { exact: true });
    const board = page.locator(".play-board-region");
    const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
    const opening = await hand.getByRole("button").evaluateAll(cards => cards.map(card => card.getAttribute("aria-label")));
    expect(opening).toHaveLength(13);
    const baseline = (await board.boundingBox())!;
    async function fits() {
      const box = (await board.boundingBox())!;
      expect(Math.abs(box.height - baseline.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.y - baseline.y)).toBeLessThanOrEqual(1);
      expect((await guidance.boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height);
      const actions = (await page.getByLabel("Whist hand decision", { exact: true }).locator(".action-row").boundingBox())!;
      expect(actions.y + actions.height).toBeLessThanOrEqual(size.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(page.getByRole("button", { name: /Show hint|Explain trick/ })).toHaveCount(0);
    }
    await expect(guidance).toContainText("dealer's last card");
    await fits();
    await page.screenshot({ path: info.outputPath("whist-guided-deal.png") });
    for (let trick = 0; trick < 13; trick++) {
      await expect(guidance).toContainText("Rule:");
      await expect(guidance).toContainText("Tactic:");
      await fits();
      const selected = hand.locator(".legal").first();
      const label = (await selected.getAttribute("aria-label"))!;
      await selected.click();
      await expect(guidance.locator(".explanation")).toContainText(formatCardText(label.replace(" ", "")));
      await fits();
      if (trick === 3) await page.screenshot({ path: info.outputPath("whist-selected-guidance.png") });
      await page.getByRole("button", { name: "Play card", exact: true }).click();
      if (trick < 12) {
        await expect(page.getByLabel("Trick winner explained")).toContainText("highest");
        await expect(guidance).toContainText(/points? above six/);
        await expect(guidance).toContainText(/leads? next/);
        await fits();
        if (trick === 0 || trick === 6) await page.screenshot({ path: info.outputPath(`whist-guided-trick-${trick}.png`) });
        await page.getByRole("button", { name: "Next trick", exact: true }).click();
      }
    }
    await expect(page.getByRole("heading", { name: "Guided hand complete", exact: true })).toBeVisible();
    await expect(page.locator(".table-play-panel")).not.toContainText(/does not change your saved match/i);
    await expect(page.getByRole("button", { name: "Next guided hand", exact: true })).toBeVisible();
    await expect(page.getByLabel("Whist hand scoring", { exact: true })).toContainText("Honours");
    const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
    await recap.locator("summary").first().click();
    await expect(recap.locator("details[open] img")).toHaveCount(4);
    await expect(page.locator(".table-play-panel .action-row button")).toHaveText(["Replay", "Next guided hand"]);
    await expect(page.getByRole("button", { name: "Next hand", exact: true })).toHaveCount(0);
    const suggested = page.getByRole("region", { name: "Suggested next lesson", exact: true });
    await expect(suggested).toContainText("From this hand");
    await page.screenshot({ path: info.outputPath("whist-guided-result.png"), fullPage: true });
    if (size.width === 320) {
      await page.getByRole("button", { name: "Replay", exact: true }).click();
      expect(await hand.getByRole("button").evaluateAll(cards => cards.map(card => card.getAttribute("aria-label")))).toEqual(opening);
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
    } else if (size.width === 360) {
      await page.getByRole("button", { name: "Play without guidance", exact: true }).click();
      await expect(page.getByRole("button", { name: "Continue Whist", exact: true })).toBeVisible();
    } else {
      await suggested.getByRole("button").click();
      await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
    }
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await expect(page.getByLabel("Whist course progress")).toContainText(`0 / ${whistDef.learnSteps.length} complete`);
    expect(await page.evaluate(key => localStorage.getItem(key), whistSaveKey)).toBe(saved);
    expect(errors).toEqual([]);
  });
}

test("Whist opening lead shares stages, bounded reinforcement and selection-only feedback", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await learn(page);
  await page.getByRole("button", { name: "Try cards: Opening lead", exact: true }).click();
  const steps = whistLearningSteps("lead");
  const table = page.getByLabel("Drill card table", { exact: true });
  const before = await table.innerHTML();
  await expect(page.getByLabel("Drill decision")).toContainText("Worked example");
  await page.getByLabel("Your drill hand").getByRole("button", { name: "A D", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  expect(await table.innerHTML()).toBe(before);
  await page.getByRole("button", { name: "Try another example", exact: true }).click();
  await expect(page.getByLabel("Drill decision")).toContainText("Another example");
  for (const [i, step] of [steps[0].followUp!, steps[1], steps[2]].entries()) {
    const card = step.trick.hand.find(card => step.trick.cardOutcomes?.[card.id] === "good")!;
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeInViewport({ ratio: 1 });
    if (i === 1) await expect(page.getByLabel("Drill decision")).toContainText("With guidance");
    if (i === 2) await expect(page.getByLabel("Drill decision")).toContainText("Your turn");
    await page.getByLabel("Your drill hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.getByLabel("Whist decision breakdown")).toContainText("Convention");
    if (i === 1) await page.screenshot({ path: info.outputPath("whist-lesson-feedback.png") });
    await page.getByRole("button", { name: i === 2 ? "Finish topic" : "Next decision", exact: true }).click();
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!))).toEqual({ "whist-opening-lead": true });
  const evidence = await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.learningEvidence.v1")!));
  expect(evidence.skills["whist-opening-lead"]).toMatchObject({ total: 4, correct: 3, attempts: 1 });
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByLabel("Drill progress")).toContainText("0 / 3");
});

test("a missed last-seat win in Guided Whist opens one fresh trick without changing progress or saves", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const saved = JSON.stringify(saveWhistSession(createWhistSession(8, "rubber"), "2026-11-19"));
  await page.addInitScript(({ key, saved }) => {
    localStorage.setItem(key, saved);
    localStorage.setItem("barbu.practiceSeed.v1", "2");
  }, { key: whistSaveKey, saved });
  await learn(page);
  await startGuidedHand(page);
  const cards = ["7 S", "6 H", "Q H", "A H", "4 C", "6 C", "10 C", "J C", "A C", "3 D", "4 D", "9 D", "K D"];
  const hand = page.getByLabel("Your Whist hand", { exact: true });
  for (const [index, card] of cards.entries()) {
    await hand.getByRole("button", { name: card, exact: true }).click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    if (index < cards.length - 1) await page.getByRole("button", { name: "Next trick", exact: true }).click();
  }
  const link = page.getByRole("region", { name: "Suggested next lesson", exact: true });
  await expect(link).toContainText("On trick 2, your 6♥ left Right winning. Q♥ would have won this trick for your side.");
  await expect(page.getByRole("button", { name: "Replay", exact: true })).toBeVisible();
  await link.getByRole("button", { name: "Try a fresh trick", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Win for your side", exact: true })).toBeVisible();
  await expect(page.locator(".contract-status")).toContainText("Decision 1 of 1");
  const table = page.getByLabel("Drill card table", { exact: true });
  await expect(table.locator("img")).toHaveCount(3);
  await page.getByLabel("Your drill hand", { exact: true }).getByRole("button", { name: "K H", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(table.locator("img")).toHaveCount(4);
  await expect(page.getByText("K♥ beats Right's Q♥. Your side wins the trick, and you lead next.", { exact: true })).toBeVisible();
  const finish = page.getByRole("button", { name: "Finish topic", exact: true });
  await expect(finish).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("whist-fresh-trick.png") });
  await finish.click();
  await expect(page.getByRole("status")).toHaveText("Exercise complete.");
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByLabel("Whist course progress")).toContainText(`0 / ${whistDef.learnSteps.length} complete`);
  expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), whistSaveKey)).toBe(saved);
});

for (const size of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`Whist strategy decisions retain context and stable controls at ${size.width}x${size.height}`, async ({ page }, info) => {
    await page.setViewportSize(size);
    await learn(page);
    for (const topic of whistStrategyTopics) {
      await page.locator(`[data-skill="${topic.id}"] .exercise-shortcut`).click();
      const base = whistLearningSteps(topic.action)[0];
      const hand = page.getByLabel("Your drill hand", { exact: true });
      const actions = page.locator(".action-row");
      const table = page.getByLabel("Drill card table", { exact: true });
      for (const [index, step] of [base, base.followUp!].entries()) {
        const card = step.trick.hand.find(card => step.trick.legalCardIds.includes(card.id)
          && (step.trick.cardOutcomes[card.id] === "good") === Boolean(index))!;
        if (step.contextSummary) await expect(page.getByLabel("Decision context")).toContainText("Your points");
        const before = await hand.boundingBox();
        const tableCount = await table.locator("img").count();
        await hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
        await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeInViewport();
        await page.getByRole("button", { name: "Check answer", exact: true }).click();
        await expect(page.locator(".outcome")).toHaveText(index ? "Good" : "Risky");
        await expect(page.getByLabel("Whist decision breakdown")).toBeVisible();
        expect(await hand.boundingBox()).toEqual(before);
        if (step.choiceMode) expect(await table.locator("img").count()).toBe(tableCount);
        else await expect(table.locator("img")).toHaveCount(4);
        await expect(actions).toBeInViewport();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (index === 0) await page.screenshot({ path: info.outputPath(`whist-${topic.action}.png`), scale: "css" });
        await page.getByRole("button", { name: index ? "Next decision" : "Try another example", exact: true }).click();
      }
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
    }
    await expect(page.getByLabel("Whist course progress")).toContainText(`0 / ${whistDef.learnSteps.length} complete`);
    expect(await page.evaluate(key => localStorage.getItem(key), whistSaveKey)).toBeNull();
  });
}

test("Whist courses and mini-hand retain completion keys and finish at the shared guided-play entry", async ({ page }) => {
  test.setTimeout(120_000);
  await learn(page);
  for (const step of whistDef.learnSteps) {
    await page.locator(`[data-skill="${step.id}"] .lesson-topic`).click();
    if (step.kind === "mini-hand") {
      for (const [index, card] of ["A C", "4 C"].entries()) {
        await page.getByLabel("Your mini-hand").getByRole("button", { name: card, exact: true }).click();
        await page.getByRole("button", { name: "Play card", exact: true }).click();
        await page.getByRole("button", { name: index ? "Finish mini-hand" : "Next trick", exact: true }).click();
      }
      await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
      await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
      continue;
    }
    const course = whistCourses.find(course => course.pathStepId === step.id)!;
    await page.getByRole("button", { name: "See example", exact: true }).click();
    await page.getByRole("button", { name: "Try cards", exact: true }).click();
    const action = course.practiceTarget.kind === "practice" ? course.practiceTarget.action as WhistLearnPathAction : "follow";
    const decisions = whistLearningSteps(action);
    for (const [index, step] of decisions.entries()) {
      const card = step.trick.hand.find(card => step.trick.cardOutcomes?.[card.id] === "good")!;
      await page.getByLabel(step.handLabel ?? "Your drill hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await page.getByRole("button", { name: index === decisions.length - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByRole("status")).toHaveText(step.id === whistDef.learnSteps.at(-1)?.id ? "Whist learning path complete." : "Topic complete.");
    await expect(page.getByRole("button", { name: "Start guided hand", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!))).toEqual(Object.fromEntries(whistDef.learnSteps.map(step => [step.id, true])));
  expect(await page.evaluate(key => localStorage.getItem(key), whistSaveKey)).toBeNull();
});
