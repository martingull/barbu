import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../../docs/marketing/starter-kits.json', import.meta.url), 'utf8'));

test('organisers can discover the kits from the home page and Gin guide', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Get a free club starter kit', exact: true }).click();
  await expect(page).toHaveURL(/\/club-starter-kits.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Club starter kits');
  await expect(page.locator('.kit-availability')).toContainText('English-language lessons for Android and iPhone');
  await page.goto('/gin-rummy.html');
  await page.getByRole('link', { name: 'Print the Gin Rummy starter sheet', exact: true }).click();
  await expect(page).toHaveURL(/\/club-starter-kits.html#gin-rummy$/);
  await expect(page.locator('#gin-rummy')).toBeInViewport();
});

test('kit previews, paths and PDF downloads match the checked sheets', async ({ page, request }, info) => {
  const errors: string[] = [];
  const externalRequests: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4178')) externalRequests.push(request.url()); });
  await page.goto('/club-starter-kits.html');
  await page.getByRole('link', { name: 'Bridge sheet', exact: true }).click();
  await expect(page).toHaveURL(/\/club-starter-kits.html#bridge$/);
  await expect(page.locator('#bridge')).toBeInViewport();
  for (const sheet of config.sheets) {
    const section = page.locator(`#${sheet.id}`);
    await expect(section.getByRole('heading')).toHaveText(sheet.headline);
    await expect(section.locator('.kit-route')).toContainText(sheet.lessons[0]);
    await section.locator('img').scrollIntoViewIfNeeded();
    await expect.poll(() => section.locator('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    for (const paper of ['a4', 'letter']) {
      const url = `assets/starter-kits/${sheet.id}-${paper}.pdf`;
      await expect(section.locator(`.actions a[href="${url}"]`)).toHaveCount(1);
      const response = await request.get(`/${url}`);
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('application/pdf');
      expect(await response.body()).toEqual(readFileSync(new URL(`../public/${url}`, import.meta.url)));
    }
    const box = (await section.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(externalRequests).toEqual([]);
  expect(errors).toEqual([]);
  const download = page.getByRole('link', { name: 'Choose where to download Barbu' });
  await expect(download).toHaveAttribute('href', './#download');
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath('club-starter-kits.png'), fullPage: true });
  await download.click();
  await expect(page).toHaveURL(/\/#download$/);
  await expect(page.getByRole('link', { name: 'Get Barbu on Google Play' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Get Barbu on the App Store' })).toBeVisible();
});

test('starter kit downloads need no scripts, login or sign-up form', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/club-starter-kits.html', baseURL!).href);
    await expect(page.locator('.kit-sheet .actions a')).toHaveCount(config.sheets.length * 2);
    await expect(page.locator('script, form, iframe')).toHaveCount(0);
    await expect(page.locator('#try-it')).toContainText('please do not send learner names');
  } finally {
    await context.close();
  }
});
