# Barbu Feature Map

Current source product scope, updated December 5, 2026.
This is a working product document, not store copy or proof of release approval.
See [SCREEN_PLAN.md](SCREEN_PLAN.md) for navigation and
[game architecture](docs/game-architecture.md) for implementation boundaries.
The [product methodology](docs/product-methodology.md) defines how we teach,
make Play enjoyable and evaluate the effectiveness of these features.
Earlier incremental feature lists remain in Git history.

## Product North Star

Help beginners and card-club players learn and enjoy a growing catalog of
traditional games. Barbu, the King of Cards, is the King of Hearts teaching
persona, not a requirement that every game share Barbu's rules or objectives.
The first-use introduction starts with Hearts; players can explore other games
without following a mandatory route to Bridge.

The learning loop is a card decision, immediate feedback, a short explanation,
then another decision or a guided hand. Reference supports that loop instead of
replacing it. Use David Parlett's *The Penguin Book of Card Games* as the starting
reference, document deliberate variants, and write original explanations.

Club quality is an ambition, not a claim of universal club rules or expert
opponents. Keep game-specific limitations explicit.

## Active Catalog

| Collection | Available tables | Play scope |
| --- | --- | --- |
| Hearts & changing contracts | Hearts, Barbu | Black Lady-style Hearts matches; a seven-contract Barbu training session including Domino |
| Partners & tricks | Whist, Spades, Bridge, Belote, Euchre (Premium) | Partnership tricks, bidding, trump calling and contract scoring |
| Rummy games | Gin Rummy, Canasta (Premium) | Draw/discard, melds, hand and match settlement |
| Combinations & counting | Cribbage (Premium) | Crib, pegging, hand counting and games to 121 |
| Card Skills | Card Counting I | Unsaved observation and memory exercises using shared card and hand mechanics |

Eight catalog entries remain free (seven playable games and Card Counting I).
Canasta, Euchre and Cribbage share the Premium entitlement, with Android billing
and separate internal iOS preview access. The normal iPhone distribution build
hides Premium games. French Tarot has a development-only Learn/Play preview;
Card Counting II and Solitaire remain hidden. See [Premium and billing](docs/premium.md)
and the [release runbooks](docs/README.md#release-operations) for packaged scope.

## Shared Learning Experience

- The main games expose Learn, Guided and Play. Practice is an activity within
  Learn; Pro is hidden. Card Counting and the Tarot preview declare fewer tabs.
- Learn separates the next lesson, individual skills, review and Game rules.
  Topic exercises are attached to skills rather than duplicated in a Quick Drill menu.
- Shared lessons use worked, supported and independent decisions where authored,
  with game-specific evaluation and bounded reinforcement after mistakes.
- Interactive opening examples are available in all ten main games. They keep
  the introductory lesson focused on a single objective, followed by existing
  practice decisions. Barbu's Use trumps teaches trumping and overtrumping
  without mixing in No Hearts. Mini-hands connect decisions across turns.
- Practise what you missed uses evidence from completed attempts and rotates
  independent companion positions; it is not a spaced-repetition mastery model.
- Feedback explains the actual choice. Review decisions preserves the visible
  position, selected cards and explanation without revealing hidden hands.
- Completion offers retry and the next lesson together; Play and return-to-Learn
  actions remain secondary. Finishing a path leads onward rather than repeating
  its first lesson. Reset lessons allows an intentional restart.
- All ten main games have unsaved guided hands on the Guided tab
  using their normal engines. Hints and explanations are shown automatically;
  recaps use actual play. Guided hands do not replace saved matches or award
  course completion merely for playing a hand. Recaps can link to relevant
  lessons; Next guided hand starts a fresh deal without changing saved games.
- Shared coach portraits use the custom deck identity. Coaching should clarify
  decisions, not obscure cards or become long dialogue.
- Card Counting uses one shared Learn screen with six short techniques, a warm-up
  and four memory hands, each listed once. It has no Play tab or authored course completion keys. Do not
  imply identical curriculum depth across every table.

Content ownership and detailed learning contracts are in
[content/README.md](content/README.md) and [game architecture](docs/game-architecture.md).

## Play Boundaries

- **Hearts:** rotating left/right/across/hold passing; holder of 2C opens with it;
  follow suit, first-trick penalty restrictions and hearts-broken restrictions
  (including an all-hearts hand exception). Hearts and the queen of spades score
  penalties. Shooting the moon gives the shooter zero and others 26; reaching
  100 ends the match, lowest score wins. The 2C opening is a documented product
  convention, not a claim that every club uses it. See [Hearts](docs/hearts.md).
- **Whist:** trump comes from the dealer's last card; dealer-left opens; odd tricks
  above six score. Single-game and rubber modes, dealer rotation, settlement and
  completion are implemented. Opponent partnership habits are heuristics, not
  perfect communication. See [Whist](docs/whist.md).
- **Spades:** see the deal before bidding; only the player's own bid is adjustable.
  Individual bids contribute to partnership targets. Nil, bags, ten-bag penalties
  and match completion are implemented; blind nil is not. Shared bidding logic
  lives in `src/domain/spadesBidding.ts`, settlement in `spadesScoring.ts`.
- **Bridge:** rotating legal auctions, doubles/redoubles, declarer/dummy roles,
  vulnerability, passed-out boards and duplicate contract scoring. Standard
  American Foundation and Acol Foundation have matched lessons and bidding
  policies; the legacy Barbu Natural profile remains supported. These are
  teaching profiles, not complete expert convention systems. Session totals
  are contract points, not matchpoints or IMP comparisons. The South-dummy
  training convention is documented. See [Bridge](docs/bridge.md).
- **Gin Rummy:** classic and American scoring with automatic meld/layoff selection, not every
  regional rummy variant. See [Gin Rummy](docs/gin-rummy.md).
- **Canasta:** the documented Modern American profile, rank-first hands,
  opening requirements, restricted discard-pile pickup, canastas, going out and
  detailed hand scoring. Shared lessons and guided play use the same domain
  rules as full games. Opponents are heuristics, not expert players.
- **Barbu:** fixed-order training through all seven contracts, not canonical
  dealer-selected contracts, doubling or full historical settlement. Domino
  starts at sevens; opponents use their own cards and public lanes, not concealed
  hands. They are deterministic heuristics, not expert opponents.
- **Belote:** classic four-player partnership play, without full announcement
  or Coinche rules. See [Belote](docs/belote.md).
- **Euchre:** North American profile with trump calling, bowers and lone hands.
  See [Euchre](docs/euchre.md).
- **Cribbage:** two-player games to 121, with crib discards, pegging and hand
  counting. See [Cribbage](docs/cribbage.md).

### Barbu Contract Values

These are the implemented training-table values, not a fresh source audit.
Full-hand and generated-practice scoring must stay aligned.

| Contract | Implemented scoring |
| --- | --- |
| No Hearts | Ordinary hearts: 2 penalty points; ace: 6 |
| No Queens | Each queen: 6 penalty points |
| King of Hearts | King of hearts: 20 penalty points |
| No Last Two | Trick 12: 10 penalty points; trick 13: 20 |
| No Tricks | Each trick: 2 penalty points |
| Hearts Trumps | Hearts fixed as trump; each trick: +5 |
| Domino | Forced-only passes; order out: +45, +20, +5, -5 |

## Shared Product Foundations

- TypeScript domain rules, policies, lessons and sessions run locally on both
  browser and native builds. Rust is only the Tauri shell/native integrations.
- Shared metadata factories, table components, learning controllers and save
  adapters support expansion without duplicating whole games.
- Saved matches resume independently of lessons. Learning progress and exercise
  history are local; failed persistence must not silently claim a successful save.
- Stable table geometry, readable cards and reachable thumb controls are shared
  layout requirements. Feedback must not move the board between decisions.
- Shared Play progression covers all ten main games: three difficulty profiles,
  result stars, achievements, personal records, challenges and accepted-action
  haptics. See [Play progression](docs/play-progression.md) for scope and limitations.
- Catalog actions offer Share Barbu and an external Google Maps search for card
  clubs. These are not multiplayer, a club directory or a membership service.
  The prepared sharing update targets the common download page; verify public listing availability
  before advertising it to people outside the test.

## Next Priorities

1. Release polish: physical-device upgrades, resume, native links/sharing and
   small-screen layout checks. Store approval and rollout state belong in the
   dated [Google Play](docs/google-play-release.md) and
   [App Store](docs/app-store-release.md) runbooks, not inferred from local builds.
2. Learning quality: observe where players stall; improve explanations, independent
   transfer decisions and reinforcement without adding competing entry points.
3. Card Counting: build on balanced recognition/boss-card questions and multi-seat void evaluation, then
   connect useful memory skills to real game decisions.
4. Opponent quality: strengthen game-specific policies with reproducible cases,
   including stronger public-information Domino planning and Barbu endgame choices.
   Validate the existing shared progression across physical devices and use
   player feedback to improve the game-specific challenges and difficulty.
5. Catalog growth: resume additional games only after existing journeys are
   dependable; use the architecture checklist and document each rules profile.

## Later And Non-Goals

Accounts, cloud sync, multiplayer, tournaments and usage meters are not implemented.
Optional Android subscriptions use Google Play and RevenueCat with centralized
verified access; consult the release and billing runbooks for actual rollout.
iOS billing and cross-platform purchase access are not implemented. Existing
free games do not require a subscription. No advertising SDK is integrated.

Other candidates include spaced review, adaptive difficulty,
additional varieties, sound and character animation. They are not release
promises. In-product reference should describe rules and varieties, not completed
development work or upcoming features.

## Feature Intake

Before adding a feature, identify its player benefit, game objective, shared
foundation, domain/UI/content owner, verification plan and next useful card
decision. Keep teaching brief, rules honest and new abstractions justified by
actual reuse. Never copy proprietary teaching text or visual identities.
