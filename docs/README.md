# Barbu Documentation

Start with the [project README](../README.md), [feature map](../FEATURES.md) and
[screen plan](../SCREEN_PLAN.md). Current implementation guidance and historical
release evidence have different roles; an old audit is not a current release gate.

## Development

- [Product methodology](product-methodology.md): shared teaching and engagement
  principles, practical design rules, evidence and acceptance criteria.
- [Shared game architecture](game-architecture.md): source ownership, factories,
  learning contracts and the new-game checklist.
- [Shared learning formats](game-architecture.md#shared-learning-formats):
  interactive examples, mini-hands, guided deals and game-specific feedback.
- [Play progression roadmap](play-progression.md): shared difficulty, stars,
  achievements, records, challenges and rollout across ten games.
- [Content sources](../content/README.md): references, courses and generated exercises.
- [Agent guidelines](../AGENTS.md): repository constraints and verification policy.
- [TypeScript migration record](typescript-engine-prototype.md): completed migration,
  frozen compatibility fixtures and historical verification results.
- [Game completion](game-completion.md): end-of-game behavior.
- [Result-screen audit](result-screen-audit.md): dated layout findings and checks.
- [Card-back artwork](card-back-art.md) and [third-party notices](../THIRD_PARTY_NOTICES.md).

## Game Profiles

- [Cribbage](cribbage.md): two-player six-card development preview, shared Learn,
  guided deals, saved games to 121, rules-library boundary and release limitations.

- [Game expansion shortlist](game-roadmap.md): existing tables, next club pilots,
  candidate rules profiles and the decision before building a new game.
- [Hearts](hearts.md)
- [Whist](whist.md)
- [Bridge](bridge.md)
- [Gin Rummy](gin-rummy.md)
- [Canasta](canasta.md): Modern American partnership game and learning profile.
- [Euchre](euchre.md): implemented North American profile, shared learning journey and engine boundaries.
- [Belote](belote.md): classic partnership profile, learning and settlement.
- [Spades](spades.md): partnership bidding, nil, bags and documented rules profile.
- [Card Counting I](card-counting.md): memory techniques, observation, and full-hand practice.
- [French Tarot](french-tarot.md): four-player Learn and Play preview, 78-card deck,
  scoring, saved matches and remaining release work.

Barbu's training boundaries and contract values are in the
[feature map](../FEATURES.md#play-boundaries). Its interactive contract lessons
are described in the [learning architecture](game-architecture.md#shared-learning-formats).

## Release Operations

- [Google Play](google-play-release.md): packaging, API safeguards and dated track status.
- [Premium and billing](premium.md): free/premium boundaries, payment setup and launch gates.
- [Premium production preparation](premium-launch.md): draft listing, selected markets, Samsung acceptance and private support rehearsal.
- [App Store](app-store-release.md): iPhone packaging and last recorded submission.
- [App Review response](app-review-response.md): submission-specific correspondence,
  not reusable claims about an untested new build.

Keep signed artifacts and credentials outside Git. Check the live store before
making release decisions; documented submission states are dated observations.

## Marketing and Distribution

- [Market-entry strategy](marketing/strategy.md): positioning, initial audiences,
  competitor evidence, four-week acquisition experiment and measurement limits.
- [Shorts pilot](marketing/README.md): video scripts, capture workflow and organic
  distribution checks; one channel within the strategy, not a complete campaign.
- [Google Play store assets](store-assets/google-play/README.md): listing copy,
  feature graphic and release screenshot provenance.

## Public Pages

GitHub Pages serves these static pages from this directory:

- [Privacy policy](https://martingull.github.io/barbu/privacy-policy.html)
  ([source](privacy-policy.html)).
- [Support](https://martingull.github.io/barbu/support.html)
  ([source](support.html)), including contact and GitHub Issues.
- [Terms of Service](https://martingull.github.io/barbu/terms-of-service.html)
  ([source](terms-of-service.html)), naming Martin Gullaksen as provider.

Verify the published pages after deploying changes; editing a local file does not
publish it or update a store listing.
