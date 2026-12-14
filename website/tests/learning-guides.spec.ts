import { expect, test } from '@playwright/test';

const decisions = [
  ['Hearts', 'hearts', '3 of clubs', 'Good choice', '5 of hearts', 'Illegal'],
  ['Whist', 'whist', '2 of hearts', 'Good choice', 'ace of spades', 'Legal'],
  ['Spades', 'spades', '3 of spades', 'Good choice', 'ace of hearts', 'Legal'],
  ['Bridge', 'bridge', 'ace of clubs', 'Good choice', 'ace of hearts', 'Illegal'],
  ['Belote', 'belote', 'jack of hearts', 'You must beat West’s ace of hearts', '8 of hearts', 'Illegal here']
] as const;

test('free guides and card terms are reachable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/', baseURL!).href);
    await expect(page.getByRole('link', { name: 'Belote', exact: true })).toHaveAttribute('href', 'learn/belote.html');
    await page.getByRole('link', { name: 'Learn online' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Learn card games');
    for (const name of ['Hearts', 'Whist', 'Spades', 'Bridge', 'Belote', 'Gin Rummy']) {
      await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await page.getByRole('link', { name: 'Card terms', exact: true }).click();
    await expect(page.locator('.glossary dt')).toHaveCount(23);
    await expect(page.getByText('Deadwood', { exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});

for (const [name, id, good, goodFeedback, other, otherFeedback] of decisions) {
  test(`${name} guide has playable decisions and fits the screen`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith('http://127.0.0.1:4178') && !response.ok()) errors.push(response.url());
    });
    await page.goto(`/learn/${id}.html`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Learn ${name}`);
    const correct = page.locator('.web-card-choice').filter({ hasText: `Choose ${good}` });
    await expect(correct.locator('p')).not.toBeVisible();
    await correct.locator('summary').click();
    await expect(correct.locator('p')).toContainText(goodFeedback);
    const alternative = page.locator('.web-card-choice').filter({ hasText: `Choose ${other}` });
    await alternative.locator('summary').click();
    await expect(alternative.locator('p')).toContainText(otherFeedback);
    await expect.poll(() => page.locator('img').evaluateAll(images => images.every(i => i.complete && i.naturalWidth > 0))).toBe(true);
    await expect(page.getByRole('link', { name: 'App Store', exact: true })).toHaveAttribute('href', 'https://apps.apple.com/app/id6814799214');
    await expect(page.getByRole('link', { name: 'Google Play', exact: true })).toHaveAttribute('href', 'https://play.google.com/store/apps/details?id=com.martin.barbu');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.screenshot({ path: info.outputPath(`${id}-guide.png`), fullPage: true });
    expect(errors).toEqual([]);
  });
}
