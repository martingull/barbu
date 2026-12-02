# French Tarot Deck

This is the 78-card deck for the French trick-taking game, not a divination
deck. The [Fédération Française de Tarot's rules](https://www.fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf#page=1)
define four 14-card suits, trumps 1 through 21 and the separate Excuse.
In each suit, the ace is low and the Cavalier ranks between jack and queen.
Trump 1 (the Petit), trump 21 and the Excuse are the three oudlers (bouts).

The deck reuses all 52 standard Barbu faces and the Barbu card back. The
new faces match the existing 500 × 726 silhouette. Cavaliers use a `C` with
a suit pip, atouts use corner numbers and an `ATOUT` label, and the Excuse
uses `EX`, a star and a mandolin player. The reversible illustrations are
original Barbu art in a Tarot Nouveau-inspired style, not a reproduction of
a particular printed deck.

- Deck identity and composition: [tarotDeck.ts](../src/domain/tarotDeck.ts).
- Art lookup reusing the existing standard face paths: [tarotCardArt.ts](../src/presentation/tarotCardArt.ts).
- Finished faces: [src/assets/tarot](../src/assets/tarot), outside the public bundle
  until a Tarot view imports them.
- Source artwork: [docs/artwork/tarot](artwork/tarot).
- PNG copies: [26 new faces](artwork/tarot/png) and the [full-deck preview](artwork/tarot/deck-preview.png).
  The original 52 faces are already in [public/cards/cards](../public/cards/cards).

[French Tarot](french-tarot.md) uses the deck in its development-only Learn and
Play preview, including full deals, auctions, trick play and scoring.

## Art And Preview

The built-in image generator used Barbu's King of Hearts as the style reference.
It produced three artwork sheets, without card frames, ranks or text:

1. **Cavaliers:** a two-by-two sheet of fully visible mounted knights on white:
   sword and black horse, lance and pale horse, banner and white horse, then
   shield and dappled horse. Flat red, gold, navy and black court-card line art.
2. **Atouts 1-12:** four-by-three sheet in the same style: hoop, dancers,
   coach, rowboat, gardener, harp, blacksmith, baker, cyclist, fencers, painter,
   and two figures with parasols.
3. **Atouts 13-21 and Excuse:** five-by-two sheet matching the first atout sheet:
   market basket, angler, potter, skier, watchmaker, hens, conductor, postman,
   drummer, and a jester playing a mandolin with a gold star.

The checked-in WebP source sheets preserve the selected art. With Node 22.18+
and the repository's existing Sharp dependency, regenerate the finished cards
and optionally inspect all 78 faces and the shared back in one image:

```sh
node scripts/render-tarot-cards.mjs docs/artwork/tarot/deck-preview.png
```

The script lays out the two corners and rank lettering deterministically.
No AI service, private key or source image outside the repository is needed
to rerender the deck.
