# Game Expansion Shortlist

Reviewed 1 December 2026. The [marketing strategy](marketing/strategy.md) defines
who Barbu serves; this roadmap sets out which games to investigate for those
players. **The next decision is which lesson to pilot, not which game to ship.**
These are priorities for validation, not promises of release, language or price.

## Start With Games We Have

The [table registry](../src/games/index.ts) includes Hearts, Barbu, Whist, Spades,
Bridge, Gin Rummy, Canasta, Euchre, Cribbage, Belote and the Card Counting skill.
In particular, [Canasta](canasta.md), [Euchre](euchre.md), [Cribbage](cribbage.md)
and [Classic Belote](belote.md) are implemented, not candidates for a first build.
Check the relevant store build and entitlement before offering a pilot.

Lead club teaching pilots with Bridge (an opening bid in the teacher's system),
Spades (a partnership bid under the organiser's house rules), and Cribbage (count
one hand before club night). Keep Gin Rummy as the store-discovery experiment.
These are different jobs: short-video views do not tell us which game a teacher
will recommend. If an existing lesson solves the group's problem, use it before
proposing a new table.

## Next Games to Validate

| Priority | Candidate and evidence | First teaching decision and build implications |
| --- | --- | --- |
| First pilot | **Bid Whist.** [National Card Sharks](https://cardsharksinc.com/sharksinc/site/clubs/index.html) lists clubs across US states. [Spades Academy](https://lovepeaceandspades.com/spades-academy) teaches it alongside Spades. [Android competitors already teach bidding](https://play.google.com/store/apps/details?id=com.coppercod.bidWhist); the opening is a lesson an organiser trusts, not a vacant store category. | Ask one group for its bidding and kitty rules. Teach choosing between an uptown and downtown bid from one hand. It needs its own bidding, rank order and settlement; it is not a rename of classic Whist. |
| Parallel pilot | **Four-player French Tarot.** The [French Tarot Federation](https://www.fftarot.fr/index.php?Itemid=171&id=5&option=com_content&view=article) provides a network of affiliated clubs. That is better evidence of tables to approach than French or Algerian installs. | [Learn and full-deal Play](french-tarot.md) are available in the development preview. Ask a teacher to check the curriculum, rules and conventions; finish guided play and device verification before release. |
| Reserve | **Pinochle.** The [National Pinochle Association](https://www.npapinochle.org/about-npa) connects chapters; the [Columbus Whist Players Society](https://www.columbuswhist.com/rules) identifies the rules it uses. | Ask a chapter for its deck and scoring agreement; teach recognising one meld before moving into trick play. |
| Reserve | **Skat.** The [German Skat Association's 2024 report](https://dskv.de/app/uploads/sites/14/2025/01/SF4-2024kompakt-1.pdf#page=5) documents an established club network. | Pilot bidding on one hand with a German-speaking teacher. A full table needs a credible three-player auction, contracts and opponents. |
| Reserve | **Hand and Foot.** [A senior centre's recurring schedule](https://communityandseniorstogether.org/cards-and-games/) offers a route to learners, and [Pagat documents multiple profiles](https://www.pagat.com/rummy/handfoot.html). | Ask which conditions govern going out at that table. Reuse Canasta's meld presentation, not its rules unchanged. |

## Candidates We Are Keeping

The original November shortlist included Canasta, Euchre, Schnapsen, Cribbage,
Oh Hell!, Scopa, Skitgubbe and Skat. The change is in priority, not a decision
to abandon those games:

- **Oh Hell!** is the smaller trick-taking fallback: teach taking exactly the bid. Confirm the deal sequence, scoring and dealer restriction with a group. [Existing guided opposition](https://play.google.com/store/apps/details?id=com.neuralplay.android.ohhell) makes implementation ease a poor reason on its own.
- **Coinche** is the natural extension if a Belote organiser asks for contract bidding. Compare the [federation rules](https://www.ffbelote.org/regles-coinche/) with the [existing Belote profile](belote.md); do not combine local agreements. It need not precede a French Tarot pilot.
- **Scopa / Chkobba** would add table capture. [The games are related](https://www.pagat.com/fishing/scopa.html), but confirm a named profile and deck with an organiser; country-level installs do not identify a player's game or language.
- **Schnapsen** remains a compact two-player option; **Skitgubbe** offers a different two-phase game (see below). Neither takes priority solely because it uses a small hand.
- **Swoop** is a discovery experiment: [Pagat's statistics](https://www.pagat.com/statistics/) measure visits to rules pages, and [community groups do play it](https://fvoas.org/series/swoop-card-game/). Move it up if a group wants a lesson, not because of page rank alone.
- **Casino games** such as Baccarat and Blackjack are outside this club roadmap. Casino-floor availability does not establish recurring club teaching demand.

## Decision Before Implementation

For each pilot, record the recurring group, its named rules or agreement,
the decision beginners struggle with, the lesson language, and what existing
teaching tools miss. Ask the organiser to check **one** worked decision and try
it with beginners before their next meeting. Record what actually happened in
the private tracker; no response is not evidence against the game.

Move a candidate into build planning when at least one organiser confirms the
profile and agrees to try the lesson with learners. Compare that pilot with
improving an existing lesson, estimate the cost of a complete table, and have
Martin choose the next build. One willing organiser is a reason to test, not
proof of market size. Use Parlett as the rules starting point and reconcile
Pagat and club sources explicitly. Keep discovery organised by game family.

## Skitgubbe Rules Scope

Pagat's Swedish three-player
profile has two phases: collect cards through tricks,
then shed them by beating plays; the last player holding cards loses.
This adds a Scandinavian social game and a distinct teaching opportunity:
choices in the collection phase shape the shedding phase.

Confirm the intended household/regional rules before implementation. Norwegian
Mattis is related, not an interchangeable label for an identical ruleset.
Start from one named profile rather than combining variants. The initial
three-card hands do not imply small hands throughout: phase two needs a layout
that can handle accumulated cards, and its beating rules need their own domain
transitions rather than being forced into the standard trick-hand engine.

## Scope and Release Gate

Gin Rummy is already implemented and is not a future addition. Solitaire and
Card Counting II remain older catalog placeholders; they are not prioritised
by this shortlist. Do not reveal planned entries in the player-facing catalog.

Each addition must include the shared Learn path, decision feedback, guided
play, complete saved games, documented rules, and domain/browser/mobile checks.
Reuse the [game architecture](game-architecture.md) and existing factories;
extend shared mechanics only when the new game's needs justify it. Do not
trade teaching quality or opponent correctness for a larger game count.

## Rules References

Public pages checked November 11, 2026. These identify candidate profiles, not
completed implementation specifications or permission to copy their prose.

- [Canasta](https://www.pagat.com/rummy/canasta.html), plus our [prototype profile](canasta.md).
- [Euchre](https://www.pagat.com/euchre/euchre.html).
- [Schnapsen](https://www.pagat.com/marriage/schnaps.html).
- [Six-card Cribbage](https://www.pagat.com/adders/crib6.html).
- [Oh Hell!](https://www.pagat.com/exact/ohhell.html).
- [Scopa](https://www.pagat.com/fishing/scopa.html).
- [Skat](https://www.pagat.com/schafkopf/skat.html).
- [Skitgubbe and related games](https://www.pagat.com/beating/skitgubbe.html).
