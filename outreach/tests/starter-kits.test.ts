import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { renderStarterSheet, renderStarterIndex, starterKitsSchema } from '../src/starterKits.ts';

const raw = JSON.parse(readFileSync(new URL('../../docs/marketing/starter-kits.json', import.meta.url), 'utf8'));
const config = starterKitsSchema.parse(raw);
const assets = { logo: 'data:image/png;base64,logo', qr: 'data:image/png;base64,qr', css: '', cards: Object.fromEntries(config.sheets.flatMap(sheet => sheet.groups.flatMap(group => group.cards.map(card => [card.artwork, 'data:image/png;base64,card'])))) };

test('starter sheets use the approved download-page link and unique safe filenames', () => {
  assert.deepEqual(config.sheets.map(sheet => sheet.id), ['whist', 'gin-rummy', 'bridge']);
  assert.throws(() => starterKitsSchema.parse({ ...raw, downloadUrl: 'https://example.com' }));
  assert.throws(() => starterKitsSchema.parse({ ...raw, sheets: [raw.sheets[0], raw.sheets[0]] }));
  assert.throws(() => starterKitsSchema.parse({ ...raw, sheets: [{ ...raw.sheets[0], id: '../private' }] }));
});

test('each starter sheet shares the same surfaces, keeps games separate and escapes copy', () => {
  for (const sheet of config.sheets) {
    const html = renderStarterSheet(config, sheet, assets, 'a4');
    for (const section of ['worked-example', 'download', 'practice', 'organiser']) assert(html.includes(`class="${section}"`));
    assert(html.includes(config.downloadUrl));
    assert(html.includes('No Barbu account or subscription needed.'));
    assert(html.includes('ANDROID &amp; IPHONE'));
    assert(html.includes(sheet.completionMetric ?? 'Finished it'));
    assert(!html.includes('undefined'));
    assert(!html.includes('<script'));
    for (const other of config.sheets.filter(other => other.id !== sheet.id)) assert(!html.includes(other.headline));
    const escaped = renderStarterSheet(config, { ...sheet, headline: '<script>alert("test")</script>' }, assets, 'letter');
    assert(!escaped.includes('<script>'));
    assert(escaped.includes('&lt;script&gt;'));
  }
  const index = renderStarterIndex(config, assets.logo);
  for (const sheet of config.sheets) for (const suffix of ['a4.pdf', 'letter.pdf', 'a4.html']) assert(index.includes(`${sheet.id}-${suffix}`));
});
