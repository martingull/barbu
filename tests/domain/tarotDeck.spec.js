import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { standardDeck, shuffledCards } from "../../src/domain/deck";
import { isTarotOudler, tarotDeck } from "../../src/domain/tarotDeck";
import { cardImagePath } from "../../src/presentation/cardArt";
import { tarotCardImagePath } from "../../src/presentation/tarotCardArt";

test("French Tarot has four 14-card suits, 21 numbered trumps, and a separate Excuse", () => {
  const cards = tarotDeck();
  const ids = cards.map(card => card.id);
  expect(ids).toHaveLength(78);
  expect(new Set(ids).size).toBe(78);
  for (const suit of ["C", "D", "H", "S"]) {
    expect(cards.filter(card => card.kind === "suited" && card.suit === suit).map(card => card.rank))
      .toEqual(["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "C", "Q", "K"]);
  }
  expect(cards.filter(card => card.kind === "trump").map(card => card.rank))
    .toEqual(Array.from({ length: 21 }, (_, i) => i + 1));
  expect(cards.filter(card => card.kind === "excuse")).toEqual([{ kind: "excuse", id: "EX" }]);
  expect(cards.filter(isTarotOudler).map(card => card.id)).toEqual(["T1", "T21", "EX"]);
  expect(shuffledCards(cards, 214).map(card => card.id).sort()).toEqual([...ids].sort());
});

test("French Tarot reuses every standard face and has 26 distinct new faces", async () => {
  const standard = new Map(standardDeck().map(card => [card.id, cardImagePath(card)]));
  const assets = tarotDeck().map(card => ({ id: card.id, image: tarotCardImagePath(card) }));
  expect(new Set(assets.map(asset => asset.image)).size).toBe(78);
  expect(assets.filter(asset => standard.has(asset.id))).toHaveLength(52);
  for (const { id, image } of assets) {
    if (standard.has(id)) {
      expect(image).toBe(standard.get(id));
      expect(readFileSync(new URL(`../../public${image}`, import.meta.url)).length).toBeGreaterThan(0);
    } else {
      const face = fileURLToPath(image);
      const metadata = await sharp(face).metadata();
      expect(metadata).toMatchObject({ width: 500, height: 726, format: "webp", hasAlpha: true });
      const png = new URL(`../../docs/artwork/tarot/png/${basename(face, ".webp")}.png`, import.meta.url);
      expect(await sharp(fileURLToPath(png)).metadata())
        .toMatchObject({ width: 500, height: 726, format: "png", hasAlpha: true });
    }
  }
});
