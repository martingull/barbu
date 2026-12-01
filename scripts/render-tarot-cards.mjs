import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { tarotDeck } from "../src/domain/tarotDeck.ts";
import { cardImagePath, suitFileNames } from "../src/presentation/cardArt.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceDir = resolve(root, "docs/artwork/tarot");
const pngDir = resolve(sourceDir, "png");
const faceDir = resolve(root, "src/assets/tarot");
const width = 500;
const height = 726;
const ink = "#101c36";
const gold = "#d3a329";
const red = "#c90000";
const font = 'font-family="Arial, sans-serif" font-weight="700"';
const pip = {
  clubs: '<circle cx="25" cy="13" r="11"/><circle cx="13" cy="28" r="11"/><circle cx="37" cy="28" r="11"/><path d="M21 25h8l3 20H18z"/>',
  diamonds: '<path d="M25 0 47 23 25 46 3 23z"/>',
  hearts: '<path d="M25 45C18 33 2 23 2 12 2 1 16-3 25 8 34-3 48 1 48 12c0 11-16 21-23 33Z"/>',
  spades: '<path d="M25 0c7 11 23 18 23 31 0 10-14 14-23 3-9 11-23 7-23-3C2 18 18 11 25 0Zm-4 30h8l4 17H17z"/>'
};

// The illustrated sheets are not perfectly gridded; keep cuts in the white gutters.
const atlases = [
  { file: "cavaliers.webp", y: [0, 620, 1254], x: [[0, 627, 1254], [0, 627, 1254]],
    cards: ["clubs", "diamonds", "hearts", "spades"].map(suit => ({ suit, index: "C", file: `cavalier_of_${suit}` })) },
  { file: "atouts-01-12.webp", y: [0, 355, 735, 1086],
    x: [[0, 365, 721, 1092, 1448], [0, 362, 720, 1100, 1448], [0, 327, 735, 1086, 1448]],
    cards: Array.from({ length: 12 }, (_, i) => trump(i + 1)) },
  { file: "atouts-13-21-excuse.webp", y: [0, 396, 793],
    x: [[0, 390, 790, 1185, 1570, 1983], [0, 398, 790, 1185, 1565, 1983]],
    cards: [...Array.from({ length: 9 }, (_, i) => trump(i + 13)), { index: "EX", file: "excuse", band: "L'EXCUSE" }] }
];

function trump(rank) {
  return { index: String(rank), file: `trump_${String(rank).padStart(2, "0")}`, band: "ATOUT" };
}

function svg(w, h, contents) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${contents}</svg>`);
}

function faceBase() {
  return svg(width, height, `
    <rect x="1.5" y="1.5" width="497" height="723" rx="21" fill="white" stroke="${ink}" stroke-width="3"/>
    <rect x="87" y="69" width="326" height="588" rx="15" fill="white" stroke="${ink}" stroke-width="3"/>`);
}

function markings(card) {
  const color = ["diamonds", "hearts"].includes(card.suit) ? red : ink;
  const star = '<path d="M25 1l7 15 17 2-13 12 3 17-14-8-14 8 3-17L1 18l17-2z"/>';
  const emblem = card.suit ? pip[card.suit] : card.index === "EX" ? star : undefined;
  const corner = `<text x="43" y="74" font-size="${card.index === "EX" ? 42 : card.index.length === 1 ? 74 : 64}"
    text-anchor="middle" ${font} fill="${color}">${card.index}</text>
    ${emblem
      ? `<g transform="translate(20 82) scale(.92)" fill="${card.suit ? color : gold}" stroke="${card.suit ? "none" : ink}" stroke-width="2">${emblem}</g>`
      : `<text x="43" y="113" font-size="28" text-anchor="middle" ${font} fill="${ink}">AT</text>`}`;
  const band = card.band ? `<rect x="184" y="349" width="132" height="28" rx="14" fill="${ink}"/>
    <text x="250" y="369" fill="white" text-anchor="middle" font-size="18" ${font}>${card.band}</text>` : "";
  return svg(width, height, `
    ${corner}<g transform="rotate(180 250 363)">${corner}</g>
    <path d="M88 363H412" stroke="${gold}" stroke-width="2"/>${band}`);
}

async function renderCard(file, cell, card) {
  const crop = await sharp(file).extract(cell).png().toBuffer();
  const artwork = await sharp(crop).trim({ background: "#fff", threshold: 48 })
    .resize({ width: 300, height: 255, fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  const left = Math.floor((width - artwork.info.width) / 2);
  const top = Math.floor((69 + 349 - artwork.info.height) / 2);
  const mirrored = await sharp(artwork.data).rotate(180).png().toBuffer();
  const png = resolve(pngDir, `${card.file}.png`);
  await sharp(faceBase()).composite([
    { input: artwork.data, left, top },
    { input: mirrored, left: width - left - artwork.info.width, top: height - top - artwork.info.height },
    { input: markings(card) }
  ]).png().toFile(png);
  await sharp(png).webp({ quality: 91, effort: 6 }).toFile(resolve(faceDir, `${card.file}.webp`));
}

await mkdir(pngDir, { recursive: true });
await mkdir(faceDir, { recursive: true });
for (const { file, x, y, cards } of atlases) {
  let index = 0;
  for (const [row, cuts] of x.entries()) {
    for (let col = 0; col < cuts.length - 1; col++) {
      await renderCard(resolve(sourceDir, file), {
        left: cuts[col], top: y[row], width: cuts[col + 1] - cuts[col], height: y[row + 1] - y[row]
      }, cards[index++]);
    }
  }
}

const contactSheet = process.argv[2];
if (contactSheet) {
  const deck = tarotDeck();
  const rows = [
    ...Object.keys(pip).map((name, i) => [name, deck.slice(i * 14, (i + 1) * 14)]),
    ["Atouts 1-11", deck.slice(56, 67)],
    ["Atouts 12-21 &amp; Excuse", deck.slice(67)]
  ];
  const canvasWidth = 1260;
  const canvasHeight = 918;
  const caption = (x, y, text, size) => `<text x="${x}" y="${y}" font-size="${size}" fill="#f3f1dd" ${font}>${text}</text>`;
  const plates = svg(canvasWidth, canvasHeight, `<rect width="100%" height="100%" fill="#18382d"/>
    ${caption(26, 39, "Barbu  /  French Tarot", 29)}
    ${rows.map(([name], i) => caption(26, 70 + i * 140, name[0].toUpperCase() + name.slice(1), 15)).join("")}
    ${caption(1146, 770, "Shared back", 15)}`);
  const newFace = (card) => card.kind === "excuse" ? "excuse" : card.kind === "trump" ? trump(card.rank).file
    : `cavalier_of_${suitFileNames[card.suit]}`;
  const faces = rows.flatMap(([, cards], row) => cards.map((card, col) => ({
    file: card.kind === "suited" && card.rank !== "C" ? resolve(root, `public${cardImagePath(card)}`)
      : resolve(pngDir, `${newFace(card)}.png`),
    left: 26 + col * 86,
    top: 80 + row * 140
  })));
  faces.push({ file: resolve(root, "public/cards/barbu-back.webp"), left: 1146, top: 780 });
  const layers = await Promise.all(faces.map(async ({ file, top, left }) => ({
    input: await sharp(file).resize(78, 113, { fit: "contain", background: "#0000" }).png().toBuffer(), top, left
  })));
  await sharp(plates).composite(layers).png().toFile(resolve(contactSheet));
}
