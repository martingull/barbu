import { expect, test } from "@playwright/test";
import { bridgeDefinitionFor } from "../../src/games/bridge";
import { bridgeChoiceSteps, bridgeLearningSteps, isBridgeCardTopic, type BridgeChoiceTopic } from "../../src/lessons/bridge/learning";
import { bridgeCoursesFor } from "../../src/lessons/bridge/courses";
import { bridgeCallLabel, normalizeBridgeCall } from "../../src/domain/bridgeAuction";
import { createBridgeSession, transitionBridgeSession } from "../../src/domain/bridgeSession";
import { bridgeSaveKey, saveBridgeSession } from "../../src/persistence/bridgeSave";

const system = "standard-american";
test("the beginner major-first exercise explains a legal alternative and offers another hand", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.locator('[data-skill="bridge-american-bidding"] .lesson-topic').click();
  await expect(page.getByLabel("Bridge course content", { exact: true })).toContainText("five-card major first");
  await page.getByRole("button", { name: "See example", exact: true }).click();
  await expect(page.getByLabel("Lesson explanation")).toContainText("3♠, 5♥, 3♦, 2♣");
  await page.getByRole("button", { name: "Try cards", exact: true }).click();
  const choices = page.getByLabel("Bridge bidding choices");
  const check = page.getByRole("button", { name: "Check answer", exact: true });
  await choices.getByRole("button", { name: "Pass", exact: true }).click();
  await check.click();
  await page.getByRole("button", { name: "Next decision", exact: true }).click();
  await expect(page.locator(".contract-status")).toContainText("2 of 6");
  await choices.getByRole("button", { name: "1NT", exact: true }).click();
  await check.click();
  await expect(page.getByLabel("Turn guidance", { exact: true })).toContainText("Open 1♥");
  await expect(page.getByLabel("Turn guidance", { exact: true })).toContainText("1NT is legal and another partnership may prefer it");
  await page.screenshot({ path: info.outputPath("american-major-first-feedback.png"), fullPage: true });
  await page.getByRole("button", { name: "Try another example", exact: true }).click();
  await expect(page.locator(".contract-status")).toContainText("3 of 7");
  await choices.getByRole("button", { name: "1♠", exact: true }).click();
  await check.click();
  await expect(page.locator(".outcome")).toHaveText("Good");
});

test("the default Standard American path completes the expanded curriculum on a compact screen", async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 568 });
  const saved = JSON.stringify(saveBridgeSession(createBridgeSession(8), "legacy"));
  await page.addInitScript(({ key, saved }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
  }, { key: bridgeSaveKey, saved });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await expect(page.getByRole("button", { name: "Standard American Foundation", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Barbu Natural", exact: true })).toHaveCount(0);
  await page.getByText("Partnership agreements", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Bridge bidding system" })).toContainText("not full SAYC");
  await expect(page.getByRole("region", { name: "Bridge bidding system" })).toContainText("Jacoby transfers");
  await page.screenshot({ path: info.outputPath("american-agreements.png"), fullPage: true });
  await page.getByText("Partnership agreements", { exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByRole("region", { name: "Bridge bidding system" })).toHaveCSS("border-bottom-width", "0px");
  await expect(page.getByRole("region", { name: "Learning resources" })).toHaveCSS("border-top-width", "1px");
  const settingsGap = await page.getByRole("region", { name: "Bridge bidding system" }).evaluate(settings => {
    const resources = document.querySelector('.learn-resources')!;
    return resources.getBoundingClientRect().top - settings.lastElementChild!.getBoundingClientRect().bottom;
  });
  expect(settingsGap).toBeGreaterThanOrEqual(12);
  expect(settingsGap).toBeLessThanOrEqual(20);
  await page.screenshot({ path: info.outputPath("american-learn-divider.png"), fullPage: true });
  await expect(page.getByLabel("Bridge course progress")).toContainText("0 / 22 complete");
  const definition = bridgeDefinitionFor(system), courses = bridgeCoursesFor(system);
  for (const [topicIndex, topic] of definition.learnSteps.entries()) {
    await page.locator(`[data-skill="${topic.id}"] .lesson-topic`).click();
    if (topic.kind === "mini-hand") {
      if (topic.action === "both-hands") {
        for (const [i, pair] of [["A D", "2 D"], ["K H", "A H"], ["K C", "A C"]].entries()) {
          for (const card of pair) {
            await page.getByRole("button", { name: card, exact: true }).click();
            await page.getByRole("button", { name: "Play card", exact: true }).click();
          }
          await page.getByRole("button", { name: i === 2 ? "Finish mini-hand" : "Next trick", exact: true }).click();
        }
        await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
        await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
        continue;
      }
      await expect(page.getByLabel("South Declarer hand", { exact: true }).locator("img")).toHaveCount(4);
      for (const [i, pair] of [["2 D", "K D"], ["2 C", "Q C"], ["A D", "3 D"], ["K C", "2 H"]].entries()) {
        for (const card of pair) {
          await page.getByRole("button", { name: card, exact: true }).click();
          await page.getByRole("button", { name: "Play card", exact: true }).click();
        }
        const next = page.getByRole("button", { name: i === 3 ? "Finish mini-hand" : "Next trick", exact: true });
        await expect(next).toBeInViewport({ ratio: 1 });
        await next.click();
      }
      await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
      await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
      continue;
    }
    await page.getByRole("button", { name: "See example", exact: true }).click();
    const example = courses.find(course => course.pathStepId === topic.id)!.example;
    await expect(page.getByLabel(example.tableCards.length ? example.ariaLabel : "Bridge trick sequence")).toBeVisible();
    await page.getByRole("button", { name: "Try cards", exact: true }).click();
    if (isBridgeCardTopic(topic.action)) {
      const steps = bridgeLearningSteps(topic.action);
      for (const [i, step] of steps.entries()) {
        const card = step.trick.hand.find(card => step.trick.cardOutcomes?.[card.id] === "good")!;
        await page.getByLabel(step.handLabel ?? "Your drill hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
        await page.getByRole("button", { name: "Check answer", exact: true }).click();
        const next = page.getByRole("button", { name: i === steps.length - 1 ? "Finish topic" : "Next decision", exact: true });
        await expect(next).toBeInViewport({ ratio: 1 });
        if (i === 0 && topic.action.startsWith("suit-")) await page.screenshot({ path: info.outputPath(`${topic.action}.png`), fullPage: true });
        await next.click();
      }
    } else {
      const steps = bridgeChoiceSteps(topic.action as BridgeChoiceTopic, system);
      for (const [i, step] of steps.entries()) {
        if (step.hand.length) {
          const images = page.getByLabel("Your Bridge bidding practice hand").locator("img");
          await expect(images).toHaveCount(13);
          await expect.poll(() => images.evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
        }
        await page.getByLabel(topic.action === "roles" ? "Seat choices" : topic.action === "score" ? "Score choices" : step.hand.length ? "Bridge bidding choices" : "Trick targets").getByRole("button", { name: step.options.find(option => option.id === step.correct)!.label, exact: true }).click();
        await page.getByRole("button", { name: "Check answer", exact: true }).click();
        await expect(page.locator(".outcome")).toHaveText("Good");
        const next = page.getByRole("button", { name: i === steps.length - 1 ? "Finish topic" : "Next decision", exact: true });
        await expect(next).toBeInViewport({ ratio: 1 });
        if (i === 0 && ["transfers", "rebidding", "stayman", "strong-opening", "suit-response", "competitive", "notrump-choice", "loser-plan", "score"].includes(topic.action))
          await page.screenshot({ path: info.outputPath(`american-${topic.action}.png`), fullPage: true });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await next.click();
      }
    }
    await expect(page.getByRole("status")).toHaveText(topicIndex === definition.learnSteps.length - 1 ? "Bridge learning path complete." : "Topic complete.");
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  }
  await expect(page.getByLabel("Bridge course progress")).toContainText("22 / 22 complete");
  await page.getByRole("button", { name: "Acol Foundation", exact: true }).click();
  await expect(page.getByLabel("Bridge course progress")).toContainText("12 / 21 complete");
  expect(await page.evaluate(key => localStorage.getItem(key), bridgeSaveKey)).toBe(saved);
  expect(errors).toEqual([]);
});

test("a live Jacoby transfer is accepted by partner and reaches the correct declaring hand", async ({ page }, info) => {
  let seed = 0;
  for (; seed < 5000; seed++) {
    const session = createBridgeSession(seed, 1, system);
    if (session.auctionCalls.map(call => normalizeBridgeCall(call.call)).join() !== "1NT,Pass" || session.selectedCall !== "2D") continue;
    const next = transitionBridgeSession(session, { type: "make-call" });
    if (normalizeBridgeCall(next.auctionCalls[4]?.call) === "2H" && next.selectedCall === "Pass") break;
  }
  expect(seed).toBeLessThan(5000);
  await page.addInitScript(seed => localStorage.setItem("barbu.practiceSeed.v1", String(seed)), seed);
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("button", { name: "Play Bridge", exact: true }).click();
  await expect(page.getByLabel("Bridge bidding agreement")).toContainText("Standard American Foundation");
  await expect(page.getByLabel("Bridge bidding box")).toContainText("Jacoby transfer");
  await page.getByRole("button", { name: "Make call", exact: true }).click();
  await expect(page.getByLabel("Bridge auction history")).toContainText(bridgeCallLabel("2H"));
  await expect(page.getByLabel("Bridge bidding box")).toContainText("Pass after the transfer acceptance");
  await page.screenshot({ path: info.outputPath("american-transfer-auction.png"), fullPage: true });
  await page.getByRole("button", { name: "Make call", exact: true }).click();
  await page.getByRole("button", { name: "Start play", exact: true }).click();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), bridgeSaveKey);
  expect(saved.biddingSystem).toBe(system);
  expect(saved.fullHand.bridgeContract).toMatchObject({ strain: "H", declarer: "Tutor", dummy: "You" });
  await page.locator(".bridge-thumb-hand .legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await page.screenshot({ path: info.outputPath("american-transfer-play.png") });
});
