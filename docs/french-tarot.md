# French Tarot

The target is four-player French Tarot: one taker against three defenders.
Use David Parlett's *The Penguin Book of Card Games* as the reference structure,
and the [Fédération Française de Tarot's free-deal rules](https://www.fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf#page=7)
as the selected rules baseline. See [the deck notes](french-tarot-deck.md)
for the 78 cards and original Barbu artwork.

## Current Preview

- Open `http://localhost:1420/?preview=tarot` and choose **French Tarot**.
  Set `VITE_TAROT_PREVIEW=1` to show it on the default dev catalog.
- The path starts with the 78 cards and the table. It then teaches trick
  winners, following suit, trumping, the Excuse, bidding, the chien, card
  values, bouts and basic deal scoring. Every topic has a concept, a worked
  example and interactive decisions. **Next lesson** opens the explanation
  before the exercise; learners can still choose **Try cards** to practise.
- Scope topics by prerequisite or decision, not by a fixed topic count.
  Teach card strength separately from card-point value; teach both before
  asking players to interpret the taker's target and the deal score.
- Follow a plain suit if possible. Otherwise play a trump if able, beating
  the highest trump already played when possible. If unable to beat it,
  play a lower trump if you have one. There is no exception for a teammate
  winning the trick. The Excuse is a separate card and does not determine
  the suit led or win an ordinary trick.
- The registry and shared Learn components host the preview. Rules live in
  `src/domain/tarotRules.ts` and `src/domain/tarotContracts.ts`, and the
  curriculum lives in `src/lessons/tarot`.
  Packaged Android and iOS builds do not expose the preview or include its
  additional art. No free or Premium decision has been made.

## Play

- Select **Play → Play Tarot** for a four-seat match of four scored deals.
  The dealer rotates anticlockwise; Petit sec and all-pass deals are redealt
  without counting towards the match. Career or tournament standings are not implied.
- Bid or pass using your own 18 cards. All four contracts are supported,
  including the revealed chien, legal six-card discard and hidden chien variants.
- Play all eighteen tricks with legal cards highlighted and a review after
  each trick. Publicly revealed cards, declarations and match scores remain available.
- Score card points, bouts, contract multiplier, Petit au bout, poignée and
  slam. The Excuse's early compensation is represented by a half-point transfer;
  an odd half point at settlement is allocated to the contract-winning side.
  Announcing a slam gives the taker the opening lead.
- Continue a saved match or replay the current deal without duplicating its score.

The domain owns the deal, transitions, opponent observations and scoring in
`tarotSession.ts`, `tarotPolicy.ts`, `tarotRules.ts`, `tarotContracts.ts` and
`tarotScoring.ts`. The event-ledger save adapter validates a match by replaying
legal actions. The feature uses the shared saved-session controller, card
table and Play surface. Learn and Play share card legality and base scoring.

## Remaining Work

Guided hands, broader lessons on bonuses and strategy, stronger opponent play,
and physical-device verification remain before release. The computer players
use local heuristics rather than formal tournament defense signaling. Three-
and five-player variants and online play are not supported.
