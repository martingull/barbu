import { expect, test, type Page } from "@playwright/test";

async function openCounting(page: Page) {
  await page.goto("/");
  await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
}

test("Card Counting has one home tab with each activity once and no artificial lesson progress", async ({ page }, info) => {
  const preserved = { "hearts-object": true, "gin-settlement": true };
  await page.addInitScript(progress => localStorage.setItem("barbu.courseProgress.v1", JSON.stringify(progress)), preserved);
  await page.setViewportSize({ width: 360, height: 740 });
  await openCounting(page);
  await expect(page.getByRole("tablist", { name: "Home sections" })).toHaveCount(1);
  await expect(page.getByRole("tab")).toHaveCount(2);
  await expect(page.getByRole("tabpanel", { name: "Card Counting", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Learn", exact: true })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Memory challenges", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Learn techniques", exact: true }).getByRole("button")).toHaveCount(6);
  for (const name of ["Count trumps", "Hearts: Avoid penalties", "Whist: Track a winner", "Barbu: Avoid queens", "Whist: Trumps and voids"]) {
    await expect(page.getByRole("button", { name: new RegExp(`^${name}\\b`) })).toHaveCount(1);
  }
  await expect(page.getByRole("button", { name: /Start lesson|Continue lesson|Go to Play|Reset lessons/ })).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  const activityRows = page.locator(".counting-menu-row");
  const challenges = page.getByRole("region", { name: "Memory challenges", exact: true });
  await expect(challenges.getByRole("button")).toHaveCount(5);
  await expect(challenges.getByRole("button", { name: /^Dodge the points/ })).toContainText("5 rounds");
  await expect(challenges.getByRole("button", { name: /^Cash your winner/ })).toContainText("5 rounds");
  await expect(activityRows).toHaveCount(15);
  await expect(challenges.getByRole("button", { name: /^Count trumps/ })).toContainText("5 rounds");
  const practiceHands = page.getByRole("region", { name: "Play a full hand", exact: true });
  await expect(practiceHands.getByText("13 tricks each", { exact: true })).toHaveCount(1);
  await expect(practiceHands.getByRole("button").locator("strong")).toHaveText([
    "Hearts: Avoid penalties", "Whist: Track a winner", "Whist: Trumps and voids", "Barbu: Avoid queens"
  ]);
  await expect(practiceHands.getByRole("button").filter({ hasText: "13 tricks" })).toHaveCount(0);
  await expect.poll(() => activityRows.locator("img").evaluateAll(images =>
    images.filter(image => image instanceof HTMLImageElement && image.naturalWidth > 0).length)).toBe(14);
  const firstColumn = await activityRows.first().locator(".counting-menu-copy").boundingBox();
  for (const row of await activityRows.all()) {
    const layout = await row.evaluate(button => {
      const symbol = button.querySelector(".counting-menu-art")!.getBoundingClientRect();
      const copy = button.querySelector(".counting-menu-copy")!.getBoundingClientRect();
      return { height: button.getBoundingClientRect().height, column: copy.x,
        gap: copy.x - symbol.right, overflow: button.scrollWidth - button.clientWidth };
    });
    expect(layout.height).toBeGreaterThanOrEqual(44);
    expect(layout.gap).toBeGreaterThanOrEqual(8);
    expect(layout.overflow).toBeLessThanOrEqual(1);
    expect(layout.column).toBeCloseTo(firstColumn!.x, 0);
  }
  await page.screenshot({ path: info.outputPath("counting-one-learning-screen.png"), fullPage: true, scale: "css" });
  await page.reload();
  await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
  await expect(page.getByRole("tablist", { name: "Home sections" })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!))).toEqual(preserved);
});

for (const viewport of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`home tabs and activity navigation fit ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const home = page.getByRole("tablist", { name: "Home sections" });
    const games = home.getByRole("tab", { name: "Learn a game", exact: true });
    const counting = home.getByRole("tab", { name: "Card Counting", exact: true });
    const countingPanel = page.getByRole("tabpanel", { name: "Card Counting", exact: true });
    await expect(games).toHaveAttribute("aria-selected", "true");
    await expect(home).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Open Card Counting I", exact: true })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("home-learn-a-game.png"), scale: "css" });
    await games.focus();
    await games.press("ArrowRight");
    await expect(counting).toBeFocused();
    await expect(counting).toHaveAttribute("aria-selected", "true");
    for (const name of [/^Read the table/, /^Who's out\?/, /^Count trumps/]) {
      const tile = countingPanel.getByRole("button", { name });
      await expect(tile).toBeInViewport({ ratio: 1 });
      await expect(tile).toContainText("5 rounds");
      await expect.poll(() => tile.locator("img").evaluateAll(images =>
        images.filter(image => image instanceof HTMLImageElement && image.naturalWidth > 0).length)).toBe(2);
      expect(await tile.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    }
    const first = (await countingPanel.getByRole("button", { name: /^Read the table/ }).boundingBox())!;
    const second = (await countingPanel.getByRole("button", { name: /^Who's out\?/ }).boundingBox())!;
    expect(second.y - (first.y + first.height)).toBeGreaterThanOrEqual(6);
    await expect(page.getByRole("button", { name: "Open Hearts", exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("home-card-counting.png"), scale: "css" });

    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(counting).toHaveAttribute("aria-selected", "true");
    await countingPanel.getByRole("button", { name: /^Read the table/ }).click();
    await expect(page.getByRole("heading", { name: "Read the table", exact: true })).toBeVisible();
    await expect(home).toHaveCount(0);
    await page.getByRole("button", { name: "Start challenge", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Trick 1 of 1" })).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await expect(counting).toHaveAttribute("aria-selected", "true");
    await expect(countingPanel.getByRole("heading", { name: "Memory challenges", exact: true })).toBeVisible();
    await games.click();
    await expect(page.getByRole("tabpanel", { name: "Learn a game", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open Hearts", exact: true })).toBeVisible();
  });
}

async function checkLayout(page: Page) {
  const surface = page.locator(".counting-surface.flow-play");
  await expect(surface).toBeVisible();
  const geometry = await surface.evaluate(element => {
    const box = (selector: string) => element.querySelector(selector)?.getBoundingClientRect();
    const board = box(".play-board-region");
    const panel = box(".table-play-panel")!;
    const actions = box(".action-row")!;
    const hand = box(".full-hand-cards");
    const prompt = box(".memory-prompt");
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      boardOverlap: board ? board.bottom - panel.top : 0,
      handOverlap: hand ? hand.bottom - actions.top : 0,
      promptOverlap: prompt ? prompt.bottom - actions.top : 0
    };
  });
  expect(geometry.overflow).toBeLessThanOrEqual(1);
  expect(geometry.boardOverlap).toBeLessThanOrEqual(1);
  expect(geometry.handOverlap).toBeLessThanOrEqual(1);
  expect(geometry.promptOverlap).toBeLessThanOrEqual(1);
  await surface.locator(".action-row button").last().scrollIntoViewIfNeeded();
  await expect(surface.locator(".action-row button").last()).toBeInViewport();
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 1024, height: 768 }]) {
  test(`Counting uses shared layout at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await openCounting(page);
    const panel = (await page.getByRole("tabpanel", { name: "Card Counting", exact: true }).boundingBox())!;
    const learn = (await page.getByRole("region", { name: "Learn", exact: true }).boundingBox())!;
    expect(Math.abs(panel.width - learn.width)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath("counting-menu.png"), fullPage: true, scale: "css" });
    for (const name of ["Hearts: Avoid penalties", "Whist: Track a winner", "Whist: Trumps and voids", "Barbu: Avoid queens"]) {
      await page.getByRole("button", { name: new RegExp(name) }).click();
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
      await checkLayout(page);
      await expect(page.getByRole("tablist", { name: "Home sections" })).toHaveCount(0);
      if (name === "Whist: Trumps and voids") {
        for (let trick = 0; trick < 3; trick++) {
          await page.locator(".full-hand-card.legal").first().click();
          await page.getByRole("button", { name: "Play card", exact: true }).click();
          if (trick < 2) await page.getByRole("button", { name: "Next trick", exact: true }).click();
        }
        await expect(page.getByLabel("Whist hand table").locator(".table-card")).toHaveCount(4);
        await page.getByRole("button", { name: "Answer memory", exact: true }).click();
        await expect(page.getByLabel("Memory question")).toBeVisible();
        await expect(page.locator(".play-board-region, .memory-review")).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Check memory", exact: true })).toBeDisabled();
        await page.locator(".memory-options button").first().click();
        await expect(page.locator('.memory-options button[aria-pressed="true"]')).toHaveCount(1);
        await page.getByRole("button", { name: "Check memory", exact: true }).click();
        await expect(page.locator(".memory-review")).toBeAttached();
        await checkLayout(page);
      }
      await page.screenshot({ path: info.outputPath(`${name.replace(/[^a-z0-9]+/gi, "-")}.png`), fullPage: true });
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
      await expect(page.getByRole("region", { name: "Learn", exact: true })).toBeVisible();
      await expect(page.getByRole("tab", { name: "Card Counting", exact: true })).toHaveAttribute("aria-selected", "true");
    }
  });
}

test("Memory hands work with storage disabled", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("Storage unavailable"); } });
  });
  await openCounting(page);
  await page.getByRole("button", { name: /Hearts: Avoid penalties/ }).click();
  await page.locator(".full-hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeEnabled();
  expect(errors).toEqual([]);
});
