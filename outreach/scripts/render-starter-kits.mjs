import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { PDFDocument } from 'pdf-lib';
import { renderStarterIndex, renderStarterSheet, starterKitsSchema } from '../src/starterKits.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const output = path.join(root, 'release/marketing/starter-kits');
const source = 'docs/marketing/starter-kits.json';
const config = starterKitsSchema.parse(JSON.parse(await readFile(path.join(root, source), 'utf8')));
const css = await readFile(path.join(root, 'outreach/templates/starter-kit.css'), 'utf8');
const dataImage = async file => `data:image/png;base64,${(await readFile(file)).toString('base64')}`;
const logo = await dataImage(path.join(root, 'src-tauri/icons/128x128@2x.png'));
const qr = await QRCode.toDataURL(config.downloadUrl, {
  width: 600, margin: 4, errorCorrectionLevel: 'M',
  color: { dark: '#000000ff', light: '#ffffffff' }
});
async function checkQr(bytes) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const decoded = jsQR(new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength), info.width, info.height);
  assert.equal(decoded?.data, config.downloadUrl, 'QR must decode to the public Barbu download page');
}
await checkQr(Buffer.from(qr.split(',')[1], 'base64'));
await mkdir(output, { recursive: true });
const receipt = { source, downloadUrl: config.downloadUrl, artifacts: [], indexChecks: [] };
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  for (const sheet of config.sheets) {
    const cards = {};
    for (const card of sheet.groups.flatMap(group => group.cards)) {
      cards[card.artwork] = await dataImage(path.join(root, 'public/cards/cards', card.artwork));
    }
    for (const paper of ['a4', 'letter']) {
      const base = `${sheet.id}-${paper}`;
      const paperCss = paper === 'letter' ? `${css}\n@page { size: Letter; }` : css;
      await writeFile(path.join(output, `${base}.html`), renderStarterSheet(config, sheet, { logo, qr, cards, css: paperCss }, paper));
      await page.setViewportSize(paper === 'a4' ? { width: 794, height: 1123 } : { width: 816, height: 1056 });
      await page.emulateMedia({ media: 'print' });
      await page.goto(pathToFileURL(path.join(output, `${base}.html`)).href);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(image => image.decode()));
      });
      const layout = await page.evaluate(() => {
        const bounds = selector => {
          const r = document.querySelector(selector).getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        };
        return {
          sheet: bounds('.sheet'), footer: bounds('.sheet-footer'),
          sections: [...document.querySelectorAll('.sheet-content > section')].map(element => {
            const r = element.getBoundingClientRect();
            return { name: element.className, top: r.top, bottom: r.bottom, scrollHeight: element.scrollHeight, height: r.height };
          }),
          overflow: [...document.querySelectorAll('.sheet *')].filter(element => element.scrollWidth > element.clientWidth + 1).map(element => element.className)
        };
      });
      assert.deepEqual(layout.overflow, [], `${base}: text must fit its containers`);
      for (let i = 1; i < layout.sections.length; i++) {
        assert(layout.sections[i].top >= layout.sections[i - 1].bottom - 1, `${base}: sections overlap`);
      }
      assert(layout.sections.at(-1).bottom <= layout.footer.top + 1, `${base}: organiser notes collide with footer`);
      assert(layout.footer.bottom <= layout.sheet.bottom + 1, `${base}: content overflows the page`);
      await checkQr(await page.locator('.qr-image').screenshot());
      await page.locator('.sheet').screenshot({ path: path.join(output, `${base}.png`) });
      const pdf = await page.pdf({ path: path.join(output, `${base}.pdf`), printBackground: true, preferCSSPageSize: true });
      assert.equal((await PDFDocument.load(pdf)).getPageCount(), 1, `${base}: PDF must be one page`);
      receipt.artifacts.push({ name: base, pages: 1, qrDecoded: true, layout });
    }
  }
  await writeFile(path.join(output, 'index.html'), renderStarterIndex(config, logo));
  await page.emulateMedia({ media: 'screen' });
  for (const viewport of [{ width: 1366, height: 900 }, { width: 360, height: 740 }, { width: 393, height: 852 }]) {
    await page.setViewportSize(viewport);
    await page.goto(pathToFileURL(path.join(output, 'index.html')).href);
    await page.evaluate(async () => Promise.all([...document.images].map(image => image.decode())));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Index must fit on phones');
    for (const href of await page.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href')))) {
      await access(path.join(output, href));
    }
    await page.screenshot({ path: path.join(output, `preview-${viewport.width}.png`), fullPage: true });
    receipt.indexChecks.push(viewport);
  }
} finally {
  await browser.close();
}
receipt.sourceHashes = {};
for (const file of [source, 'outreach/src/starterKits.ts', 'outreach/templates/starter-kit.css', 'outreach/scripts/render-starter-kits.mjs']) {
  receipt.sourceHashes[file] = createHash('sha256').update(await readFile(path.join(root, file))).digest('hex');
}
await writeFile(path.join(output, 'receipt.json'), `${JSON.stringify(receipt, null, 2)}\n`);
console.log(`Rendered ${receipt.artifacts.length} one-page PDFs. All QR and layout checks passed.\n${path.join(output, 'index.html')}`);
