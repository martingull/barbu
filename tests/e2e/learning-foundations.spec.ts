import { expect, test, type Page } from "@playwright/test";
import { legacyBridgePreference } from "../fixtures/legacyBridgePreference";
import { ginRummyDef } from "../../src/games/ginRummy";

test.beforeEach(async ({ page }) => legacyBridgePreference(page));

async function openLearn(page: Page, game: string) {
  await page.goto(game === "Canasta" ? "/?preview=canasta" : "/");
  await page.getByRole("button", { name: `Open ${game}`, exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}

for (const [game, setup, rule] of [
  ["Hearts", "Four players play for themselves", "wins all four cards and leads next"],
  ["Spades", "The two sides' bids do not have to add up to 13", "One card from each player makes a trick, also called a book"],
  ["Whist", "thirteen cards each, no bidding", "If you don't, you may play a trump or discard"],
  ["Bridge", "This is the auction", "One card from each player makes a trick"],
  ["Barbu", "a contract tells you what earns or costs points", "except the ace of hearts, which costs 6"],
  ["Gin Rummy", "Take turns drawing one card and discarding one", "unmatched cards are deadwood"],
  ["Canasta", "You and North share a score", "discard one card to end your turn"]
]) {
  test(`${game} offers a self-contained first lesson`, async ({ page }) => {
    await openLearn(page, game);
    await expect(page.getByRole("progressbar", { name: "Lessons completed" })).toHaveAttribute("aria-valuenow", "0");
    if (game === "Hearts") {
      await page.getByRole("button", { name: "Start lesson", exact: true }).click();
      await expect(page.getByLabel("Turn guidance")).toContainText("A trick is one card from each player");
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
      await page.getByRole("button", { name: "Read lesson: Object of Hearts", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "Start lesson", exact: true }).click();
    }
    const concept = page.locator(".learning-copy-surface");
    await expect(concept).toContainText(setup);
    await expect(concept).toContainText(rule);
    await page.getByRole("button", { name: "See example", exact: true }).click();
    await expect(page.getByRole("button", { name: "Try cards", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Try cards", exact: true }).click();
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeDisabled();
  });
}
async function checkLayout(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const boxes = await page.locator(".table-play-panel > *").evaluateAll(elements => elements
    .map(element => element.getBoundingClientRect()).filter(box => box.height > 0).map(box => ({ top: box.top, bottom: box.bottom })));
  for (let i = 1; i < boxes.length; i++) expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 1);
  const next = page.getByRole("button", { name: /^(Next decision|Finish topic)$/ });
  await next.scrollIntoViewIfNeeded();
  await expect(next).toBeInViewport();
  await expect.poll(() => page.locator("img.card-face").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Bridge contracts stay visible before every answer at ${viewport.width}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openLearn(page, "Bridge");
    await page.locator('[data-skill="bridge-contracts"] .exercise-shortcut').click();
    for (const [i, contract] of [
      { name: "1 Hearts", symbol: "1♥", trump: "♥ is trump", answer: 7 },
      { name: "3 No Trump", symbol: "3NT", trump: "No trump suit", answer: 9 },
      { name: "4 Spades", symbol: "4♠", trump: "♠ is trump", answer: 10 }
    ].entries()) {
      const summary = page.getByRole("region", { name: "Contract to read", exact: true });
      await expect(summary.getByText(contract.name, { exact: true })).toBeInViewport();
      await expect(summary).toContainText(contract.trump);
      await expect(page.getByText(`In ${contract.symbol}, how many tricks must declarer and dummy win together?`, { exact: true })).toBeInViewport();
      await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeDisabled();
      await page.screenshot({ path: info.outputPath(`bridge-contract-${i}-question.png`), fullPage: true });
      await page.getByRole("button", { name: `${contract.answer} tricks`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(summary.getByText(contract.name, { exact: true })).toBeInViewport();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await checkLayout(page);
      await page.getByRole("button", { name: i === 2 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("3 of 3 decisions");
  });

  test(`Bridge declarer shows both relevant hands before choosing at ${viewport.width}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openLearn(page, "Bridge");
    await page.locator('[data-skill="bridge-declarer"] .exercise-shortcut').click();
    for (const [i, choice] of ["Q C", "K D", "K H"].entries()) {
      await expect(page.getByLabel(i === 2 ? "North dummy (all remaining cards)" : "North dummy (excerpt)", { exact: true })).toBeInViewport();
      const dummy = page.getByLabel("Reference cards", { exact: true });
      await expect(dummy.getByRole("button")).toHaveCount(0);
      await expect(dummy.locator("img.card-face")).toHaveCount([3, 5, 2][i]);
      const active = page.getByLabel("South declarer: choose a card", { exact: true });
      await expect(active.locator("img.card-face")).toHaveCount(i === 2 ? 3 : 4);
      if (i === 2) {
        await expect(page.locator(".explanation")).toHaveText("Choose your card, then check the result.");
        await expect(page.locator(".result")).toContainText("three remain");
      }
      await expect.poll(() => page.locator("img.card-face").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      await expect(active).toBeInViewport();
      await page.screenshot({ path: info.outputPath(`bridge-declarer-${choice.replace(" ", "")}-question.png`), fullPage: true });
      await active.getByRole("button", { name: choice, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await checkLayout(page);
      await page.getByRole("button", { name: i === 2 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("3 of 3 decisions");
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(page.locator(".result")).toContainText("Try your queen");
  });

  test(`Bridge defense fades guidance and shows dummy after the lead at ${viewport.width}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openLearn(page, "Bridge");
    await page.locator('[data-skill="bridge-defense"] .exercise-shortcut').click();
    for (const [i, choice] of ["4 S", "K S", "2 C"].entries()) {
      await expect(page.getByLabel("Reference cards")).toHaveCount(i === 0 ? 0 : 1);
      if (i > 0) {
        await expect(page.getByLabel("East dummy (excerpt)", { exact: true })).toBeInViewport();
        await expect(page.getByLabel("Reference cards").getByRole("button")).toHaveCount(0);
      }
      if (i === 2) await expect(page.locator(".explanation")).toHaveText("Choose your card, then check the result.");
      await page.screenshot({ path: info.outputPath(`bridge-defense-${i}-question.png`), fullPage: true });
      await page.getByLabel("South defender: choose a card", { exact: true }).getByRole("button", { name: choice, exact: true }).click();
      await expect(page.locator(".outcome")).toHaveCount(0);
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await checkLayout(page);
      await page.getByRole("button", { name: i === 2 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("3 of 3 decisions");
  });

  test(`Gin counting leads to separate knock and gin topics at ${viewport.width}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openLearn(page, "Gin Rummy");
    await page.locator('[data-skill="gin-deadwood"] .exercise-shortcut').click();
    await expect(page.getByLabel("Your Gin Rummy exercise hand").getByRole("button")).toHaveCount(0);
    for (const [i, points] of [2, 10, 31].entries()) {
      await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeDisabled();
      await page.getByRole("button", { name: `${points} points`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.getByRole("region", { name: "Deadwood breakdown" })).toContainText(`Deadwood: ${points} points`);
      await checkLayout(page);
      if (i === 0) await page.screenshot({ path: info.outputPath("gin-deadwood-feedback.png"), fullPage: true });
      await page.getByRole("button", { name: i === 2 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByLabel("Learning summary")).toContainText("3 of 3 decisions");
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await page.locator('[data-skill="gin-knock"] .exercise-shortcut').click();
    await page.getByRole("button", { name: "Knock", exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.locator(".explanation")).toContainText("not a guaranteed win");
    await checkLayout(page);
    await page.screenshot({ path: info.outputPath("gin-knock-feedback.png"), fullPage: true });
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await page.locator('[data-skill="gin-gin"] .exercise-shortcut').click();
    await page.getByLabel("Your Gin Rummy exercise hand").getByRole("button", { name: "K S", exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.getByRole("region", { name: "Deadwood breakdown" })).toContainText("Deadwood: 0 points");
    await checkLayout(page);
    await page.screenshot({ path: info.outputPath("gin-finish-feedback.png"), fullPage: true });
  });

  test(`Bridge dummy plays at North and then hands control back to South at ${viewport.width}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openLearn(page, "Bridge");
    await page.locator('[data-skill="bridge-dummy"] .exercise-shortcut').click();
    for (const [i, choice] of ["2 H", "2 C", "A D"].entries()) {
      const active = page.getByLabel(i === 2 ? "South declarer: choose a card" : "North dummy: choose a card", { exact: true });
      await expect(page.getByLabel("Reference cards").getByRole("button")).toHaveCount(0);
      await active.getByRole("button", { name: choice, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      const slot = page.locator(i === 2 ? ".you-slot" : ".tutor-slot");
      await expect(slot.locator("img")).toHaveAttribute("alt", ["2♥", "2♣", "A♦"][i]);
      await expect(page.locator(".outcome")).toHaveText("Good");
      await checkLayout(page);
      await page.screenshot({ path: info.outputPath(`bridge-dummy-${i}.png`), fullPage: true });
      await page.getByRole("button", { name: i === 2 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!))).toEqual({ "bridge-dummy": true });
  });
}

test("Bridge mistakes show matching responses and illegal cards never enter the trick", async ({ page }) => {
  await openLearn(page, "Bridge");
  await page.locator('[data-skill="bridge-declarer"] .exercise-shortcut').click();
  for (const [i, choice] of ["Q C", "4 S", "4 D"].entries()) {
    await page.getByLabel("South declarer: choose a card", { exact: true }).getByRole("button", { name: choice, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.locator(".outcome")).toHaveText(["Good", "Risky", "Illegal"][i]);
    if (i === 1) {
      await expect(page.locator(".left-slot img")).toHaveAttribute("alt", "A♠");
      await expect(page.locator(".tutor-slot img")).toHaveAttribute("alt", "2♠");
      await expect(page.locator(".explanation")).toContainText("diamond ace is still outstanding");
    }
    if (i === 2) {
      await expect(page.locator(".you-slot img")).toHaveCount(0);
      await expect(page.locator(".left-slot img")).toHaveCount(0);
    }
    if (i > 0) {
      await page.getByRole("button", { name: "Try another example", exact: true }).click();
      await page.getByRole("button", { name: i === 1 ? "K H" : "K S", exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
    }
    await page.getByRole("button", { name: i === 2 ? "Finish topic" : "Next decision", exact: true }).click();
  }
  await expect(page.getByLabel("Learning summary")).toContainText("3 of 5 decisions");
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await page.locator('[data-skill="bridge-defense"] .exercise-shortcut').click();
  for (const [i, choice] of ["Q D", "J S"].entries()) {
    await page.getByLabel("South defender: choose a card", { exact: true }).getByRole("button", { name: choice, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.locator(".outcome")).toHaveText("Risky");
    await expect(page.locator(i === 0 ? ".tutor-slot img" : ".left-slot img")).toHaveAttribute("alt", i === 0 ? "A♦" : "Q♠");
    await page.getByRole("button", { name: "Try another example", exact: true }).click();
    await page.getByRole("button", { name: i === 0 ? "5 H" : "A H", exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.locator(".outcome")).toHaveText("Good");
    await page.getByRole("button", { name: "Next decision", exact: true }).click();
  }
});

test("legacy completion keeps old topics while exposing new foundations", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("barbu.courseProgress.v1", JSON.stringify({
    "gin-melds": true, "gin-draw": true, "gin-knock": true,
    "bridge-bidding": true, "bridge-dummy": true, "bridge-declarer": true, "bridge-defense": true
  })));
  await openLearn(page, "Gin Rummy");
  await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`3 / ${ginRummyDef.learnSteps.length} complete`);
  await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Count deadwood", exact: true })).toBeVisible();
  await openLearn(page, "Bridge");
  await expect(page.getByLabel("Bridge course progress")).toContainText("4 / 11 complete");
  await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Read the contract", exact: true })).toBeVisible();
});
