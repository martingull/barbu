import assert from 'node:assert/strict';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { starterKitsSchema } from '../src/starterKits.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const config = starterKitsSchema.parse(JSON.parse(await readFile(path.join(root, 'docs/marketing/starter-kits.json'), 'utf8')));
const rendered = path.join(root, 'release/marketing/starter-kits');
const output = path.join(root, 'website/public/assets/starter-kits');
const receipt = JSON.parse(await readFile(path.join(rendered, 'receipt.json'), 'utf8'));
await mkdir(output, { recursive: true });
for (const sheet of config.sheets) {
  for (const paper of ['a4', 'letter']) {
    const base = `${sheet.id}-${paper}`;
    assert(receipt.artifacts.some(artifact => artifact.name === base && artifact.pages === 1 && artifact.qrDecoded), `Missing checks for ${base}`);
    await copyFile(path.join(rendered, `${base}.pdf`), path.join(output, `${base}.pdf`));
  }
  await sharp(path.join(rendered, `${sheet.id}-a4.png`)).resize({ width: 900 }).webp({ quality: 88 }).toFile(path.join(output, `${sheet.id}-preview.webp`));
}
console.log(`Staged ${config.sheets.length} public starter kits. No contact records, tracking or outreach included.`);
