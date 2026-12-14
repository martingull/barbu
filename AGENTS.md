# AGENTS.md

Guidance for coding agents working in this repository.

## Project

Barbu is an iPhone-first card-game collection with Android builds and a browser development runtime. The free catalog is Hearts, Barbu, Whist, Spades, Bridge, Gin Rummy, Belote and Card Counting I. Canasta, Euchre and Cribbage share the centralized Premium entitlement and have separate development/internal previews. French Tarot is development-only. Hearts provides the first-use introduction; the ten main games share Learn, Guided and Play, while skill activities can declare Learn only through the table factory. Store availability is tracked in the dated release runbooks, not inferred from the source catalog.

The product concept is that the player learns by sitting down against Barbu, a "King of Cards" figure who introduces games, sets contracts, reacts to play, and gradually raises the difficulty. Treat this persona as a teaching and progression device, not as an excuse to hide rules or make the interface theatrical at the cost of clarity.

Treat Barbu as one game in a broader catalog, not as the permanent product boundary. Reuse Hearts-family and trick-taking foundations where appropriate. Rummy games share cards, learning and presentation foundations but retain their own draw/meld/discard state model.

Hearts is the current Hearts-family starter game, in the Black Lady style: rotate the pass left, right, across, and hold, then play local hands with hearts and the queen of spades as penalties until one seat reaches a 100-point target. The current opening convention is intentionally the Wikipedia-style Hearts rule where the holder of 2C leads 2C to the first trick; treat that as a documented product choice rather than a Parlett-derived assumption. Source note: Wikipedia, "Hearts (card game)", Modern rules, Minor rule variants, https://en.wikipedia.org/wiki/Hearts_(card_game)#Minor_rule_variants. Shooting the moon is active as a match scoring rule: all 26 hand points captured by one seat score 0 for that seat and 26 for every other seat. The queen of spades is passable by default; locked danger spades and bonus-jack rules are later house-rule variants unless explicitly requested. Document simplifications clearly instead of hiding them.

Keep the game-object distinction explicit when changing rules or opponent policy. Barbu is a contract trick-taking game: each deal is governed by the selected contract, and contracts may reward taking tricks, avoiding tricks, avoiding specific cards, using trumps, or building the Domino layout. Hearts is a trick-avoidance penalty game: the normal objective is to avoid winning hearts and the queen of spades unless a deliberate shoot-the-moon plan is in progress. Use Black Lady for the game/style label and queen of spades for the card. Do not copy a "win the trick" or "take control" policy from Barbu into Hearts without checking whether it makes sense for a penalty-avoidance game.

Play Barbu v1 is a fixed-order local training-table session through the playable contracts, not yet a canonical full Barbu settlement with dealer-driven contract choice. Keep copy, tests, and roadmap language honest about that boundary until the full settlement layer is implemented.

This is intended as a real App Store product, not a throwaway learning project. Code changes should keep maintainability, automated verification, product polish, and eventual monetization in mind.

Use David Parlett's *The Penguin Book of Card Games* as the starting rules and description reference for supported games. When the app models a game, its rules, terminology, deal, play direction, scoring, and variants should start from Parlett unless a deliberate product variant is documented.

The long-term product is a growing catalog of club-quality card games. Shared
templates, factories, and consistent implementation boundaries are a product
requirement, not a temporary refactoring preference. Preserve this requirement
across language and mobile-shell changes. Read `docs/game-architecture.md` before
adding a game or migrating another one; document deliberate rules variants and
remaining simplifications instead of claiming universal club rules or parity.

Read [the product methodology](docs/product-methodology.md) before designing
learning or engagement features. It is the shared standard for curriculum,
guided transfer, independent play, and evidence-based product evaluation.
Teach through short concepts, interactive worked examples, supported and
independent decisions, mini-hands, guided deals, independent play and review.
The open path recommends the order; completion and result stars are not proof
of mastery. Use the methodology's Definition of Done with the architectural
new-game checklist rather than inventing a unique learning model for each game.

Use Parlett's organization as the source structure for the reference layer, but write original explanations and app copy. A game reference should be structured around object, players, cards, deal, play, scoring, variants, and tactical ideas. The guided learning layer should translate that reference material into interactive decisions.

## Learning Experience

The primary learning loop is: play first, get fast feedback, read a tiny explanation, repeat, then use reference material only when needed. The product should feel closer to Duolingo or a strong chess tutor than to a rulebook: active, short, progressive, and lightly playful. Do not let reference pages or technical correctness move the main lesson path away from card decisions.

Keep learner-facing outcome labels simple: `good`, `risky`, `penalty`, and `illegal`. Preserve deeper explanation through structured reason tags such as `followed_suit`, `avoided_penalty`, `captured_penalty`, `won_clean_trick`, `void_discard`, and `off_suit`. The outcome is for fast feedback; the reason tag is for review, explanations, and future AI tutor behavior.

## Stack

- TypeScript domain engine under `src/domain` for all playable hands, including Domino.
- Rust is limited to the Tauri shell and native integrations; the unused `barbu-core` crate is removed.
- Tauri 2 app shell under `src-tauri`.
- Svelte + TypeScript frontend under `src`.
- Structured local game content under `content`.

Keep game logic independent of the UI. Rule validation, scoring, trick resolution,
and reusable lesson state belong in the game's domain engine, never in Svelte.
The migration target is one TypeScript implementation shared by browser and native
builds, not permanent Rust/TypeScript mirrors. Tauri remains the native shell;
do not reintroduce gameplay command routes or a second Rust rules engine.

## Architecture

### TypeScript Engines

The TypeScript migration is merged into main. Barbu trick-taking contracts,
Whist, Hearts, Spades and Bridge hand play all use TypeScript. Route them through
`src/domain/handEngine.ts` on browser and native builds. Match progression belongs
in `src/domain/whistSession.ts`, `src/domain/heartsSession.ts`, `src/domain/spadesSession.ts` and `src/domain/bridgeSession.ts`, with save
compatibility in their corresponding `src/persistence/` adapters. Reuse the
engine factory, reviewed-hand transitions, save-store factory, and standard
trick-hand validation. Hearts generated practice now uses `src/domain/heartsPractice.ts`
and `content/hearts-practice.json` on both runtimes, sharing legality and points with
full play. Its native generators and Svelte fallback pools are removed.
Keep domain transitions free of UI, storage,
and Tauri dependencies. Hearts, Whist and Spades native full-hand engines, policies,
settlement, and command routes have been removed. Keep the frozen native-save
fixtures for compatibility tests, not a second production implementation.
Spades uses one bidding heuristic in `src/domain/spadesBidding.ts`, explicit locked
bids, and forty-seven authored decisions plus bounded follow-ups under
`src/lessons/spades/`. Spades lead and
follow-suit legality is shared with Learn through `domain/spadesRules.ts`.
The same positive-bid book
count drives scoring, policy and guidance; failed-nil tricks count as bags,
not toward the partner's bid. See `docs/spades.md` for the selected baseline.
Keep opponents from playing opening cards before the player locks the bids.
Bridge reuses the same hand, reviewed-hand and save factories. Auction legality
and contract formation live in `src/domain/bridgeAuction.ts`, duplicate scoring
in `bridgeScoring.ts`, and board progression in `bridgeSession.ts`. Its native
auction/scoring commands and Rust duplicate are removed. Keep the separate
Standard American Foundation and Acol Foundation curricula, legacy Barbu Natural
save compatibility and declarer/dummy control. Do not claim expert-system parity.
Barbu's six trick-taking contracts use the same hand factory, `barbuPolicy.ts`
and `barbuRules.ts`. Their native engines, ruleset dispatch and hand commands
are removed. `barbuHandSave.ts` validates legacy hands; replay recovers the actual
deal. Domino uses `dominoHand.ts` with the same start/transition boundary but a
separate layout state, native-compatible deal, public-information policy and `dominoSave.ts` validation.
Its Rust engine, command DTOs and browser fallback are removed. Replay metadata
recovers old browser/native deals without retaining two gameplay implementations.
Domino policy receives only its own cards, public lanes and the starting rank.
Keep hidden hands, original deals and save metadata out of that observation.
Legacy saves retain their positions; future moves and replay use the current policy.
The seven-contract training session uses `barbuSession.ts` and `barbuSave.ts`:
contract progression, review, completion, replay and save validation live outside
Svelte. Reuse the reviewed-hand and storage factories; retain the version-1 save
key and actual deals. This is still the fixed-order training format, not canonical
dealer-selected Barbu settlement.
Register future games through the shared factories. See `docs/typescript-engine-prototype.md`
for historical scope and compatibility checks, and `docs/game-architecture.md`
for current ownership. Run `task domain:test` after
engine changes, in addition to the existing verification commands.

### Shared Foundations

Keep `src/` limited to `App.svelte`, `main.ts`, declarations and responsibility
folders. Shared Svelte surfaces belong in `components/`, game views and display
copy in `features/<game>/`, pure formatting/layout helpers in `presentation/`,
and styles in `styles/`. Table metadata and its factory/registry live in `games/`.
Author courses/exercises under `lessons/<game>/`; keep `lessons/courses.ts` a thin
catalog. Rules, policies, scoring and shared card/hand types live in `domain/`.
Do not make the domain import presentation, features, persistence or Tauri.
See the source map and boundary tests in `docs/game-architecture.md`.

- Put shared TypeScript gameplay in `src/domain`; keep native platform integrations in `src-tauri`.
- Share low-level card-table mechanics across games: deck, deal, turn order, follow-suit legality, trick winner, played-card memory, scoring primitives, and compact table presentation.
- Keep game policy separate by game or contract. Barbu contract policy, Hearts/Black Lady avoidance policy, Domino layout policy, and future Whist/Bridge policies should call shared primitives but make their own decisions about winning, ducking, dumping danger cards, preserving trumps, or taking control.
- When improving opponents, first identify the game objective being optimized. Barbu may need contract-specific reward or avoidance behavior; Hearts normally needs penalty avoidance, queen-of-spades danger management, and moon-defense behavior.
- Barbu generated practice uses `src/domain/barbuPractice.ts` and `content/barbu-practice.json` on both runtimes. Preserve four seeded patterns per contract and dynamic card choices; do not replace them with smaller authored pools. Barbu scoring and Domino placement reuse `barbuRules.ts` and `dominoRules.ts`. Native practice commands and browser generator mirrors are removed; all full hands use TypeScript too.
- Model the Barbu/King-of-Cards teaching persona as content or lesson metadata where possible, not as scattered hardcoded strings.
- Keep guided lessons in catalog-like modules so more games and families can be added without rewriting the interaction surface.
- Keep Tauri command handlers thin and limited to native platform integrations.
- Keep Svelte components focused on presentation and interaction.
- Treat `content/` as structured source material for lessons and game metadata.
- Do not hardcode large rule prose into UI components when it belongs in content or core lesson data.
- Do not scatter future premium/entitlement checks across components. Keep monetization access decisions centralized when that layer is added.

## Frontend Table Pattern

Start with `src/games/tableFactory.ts` and the definitions in `src/games/` when adding
or changing a table. Use `GameDefinition` from `src/games/gameRegistry.ts`, construct
table metadata with `createGameTableDefinition`, and register the definition in
`src/games/index.ts`. Together these own:

- catalog entries and free/pack access labels
- the shared `Learn | Guided | Play` navigation and optional `availableTabs` for skills or previews (future Pro metadata stays hidden)
- table title, family, reference id, scorecard direction, and default tab
- learn path step metadata
- practice entry and practice group metadata

Register each table id once and keep it equal to the registry key. Visible tabs
must be unique Learn/Guided/Play modes and include the default. Shared shells must not
branch on individual game ids or import their definitions; use metadata and
feature adapters. Architecture and registry tests enforce these boundaries.

`src/App.svelte` should consume that metadata through the shared table shell before adding game-specific behavior. The intended split is:

- render the topbar and tab rail from `gameTableDefinitions` and `tableTabsFor`
- render lessons, topic exercises, review, progress, and Game rules together with `LearnPanel`; keep full coached deals in Guided
- render concept/example/review stages with `CourseLesson` and interactive decisions with `TablePlaySurface` in `flowLayout` mode, just like Play
- reuse `PlayTabPanel` and shared card/table components for presentation
- keep catalog-wide routing and services in `App.svelte`; game-local selection, navigation and dispatch belong under `src/features/<game>/`, as demonstrated by `features/whist`; rules and settlement remain in the domain
- keep access decisions centralized; do not expose planned Pro features merely because their metadata exists

Practice is an activity within Learn, not a separate navigation tab. Keep the
existing course-progress and saved-game keys stable when changing presentation.
The home screen separates Learn a game from Card Counting, which declares its
own `catalog.homeTab` in the registry. Card Counting embeds the shared Learn
activity menu without an inner tab rail, lesson path or aggregate completion
score. Its three challenges, six techniques and four memory hands appear once.
See `docs/card-counting.md` for its observation, checkpoint and review rules.
Show each skill once: a guided lesson with an optional `Try cards` shortcut,
matched by action (or lesson id for Barbu). Use `exerciseAction` only for an
explicit mapping such as Domino. Do not add a second list of the same topics or
a prominent mixed Quick drill. Review is secondary, not a required lesson;
reuse the shared evidence-based Practise what you missed adapter for eligible
topics. Long-term mastery and spaced repetition remain future work.
Use the shared interactive example and mini-hand formats where appropriate.
Keep introductory lessons focused on their named objective: in Barbu, Use
trumps stays within Hearts Trumps rather than mixing avoidance contracts.
Show actual consequences using the domain rules and keep table geometry stable.
New games must use the same learning menu and compact card/action layout;
special rules belong in game content and action handlers, not a new learning shell.

For each new game, follow the checklist in `docs/game-architecture.md`. Whist is
the current reference for the TypeScript hand/session/save separation, not a
complete generic game factory. Reuse shared interfaces and extract common
behavior when a second game demonstrates the need; do not clone the whole Whist
implementation or force non-trick-taking games into its hand model.

Whist, Hearts, Spades, Bridge and Barbu frontends are isolated in `src/features/<game>/`.
Reuse `reviewedMatchFeature` for compatible match interaction and `GameLearning` for the shared lesson flow,
`DrillScreen` and `DrillResultScreen` for decisions and review, and the existing
table/hand components for play. Keep unsaved exercises separate from saved matches.
Bridge supplies its active declarer/dummy hand to the shared interaction helper;
auction transitions stay in its domain session, not in the shell or view components.
Barbu Play is isolated under `features/barbu`: intros, trick/Domino views, result
presentation and a session controller. Its hand views also serve unsaved Learn hands.
`savedSessionFeature` supplies common saving/navigation/selection plumbing;
`reviewedMatchFeature` builds trick-review interaction on it. Keep Barbu's intro
and Domino transitions in its own wrapper, not in the reviewed-match abstraction.
Barbu Learn composes `GameLearning` with authored guided tricks, generated drills,
Domino layout snippets and an unsaved hand controller. Preserve its seven progress
keys and four generated patterns per contract. Card Counting is isolated under
`features/card-counting`, using the shared Learn/Play surfaces and unsaved domain
hands. Keep its question generation and transitions in `domain/cardCounting*`;
do not reintroduce duplicate trick engines or persist its hands as matches.
`App.svelte` now owns catalog/reference routing and shared services, not game state.
See `docs/game-architecture.md` for boundaries and remaining curriculum limitations.

If a new table needs an existing visual layout, use shared components before
adding another large inline branch. Rules, scoring, generated practice, and
opponent policy belong in the domain layer selected for that game's migration
scope, never in Svelte. All gameplay already uses TypeScript on both runtimes;
do not add new native gameplay routes.

## UI Direction

The app is a learning tool, not a marketing site. The first screen should be the usable learning experience.

Prefer clear, compact, touch-friendly layouts:

- game/family navigation
- a sense of sitting down at Barbu's table
- contract or lesson selection
- guided card table
- concise explanations tied to the current decision
- visible practice feedback

Borrow learning patterns from successful chess tutor apps at the pattern level only: named opponent/coach, level-like progression, puzzle-sized decisions, fast correction, and practice loops. Do not copy proprietary visual design, wording, characters, or lesson content.

Prefer UTF-8 suit symbols in learner-facing UI copy and compact labels when they improve readability: clubs `♣`, spades `♠`, diamonds `♦`, and hearts `♥`. Keep plain text suit names where accessibility, searchability, or rule explanation is clearer.

Avoid purely decorative UI and avoid copying book text.

## Verification

Use `Taskfile.yml` as the canonical command surface. Run focused checks after changes:

```sh
task domain:test
task ui:test
task build
task tauri:check
task verify
```

For UI-only changes, `npm run build` plus `task ui:test` is usually the minimum.
For rules, scoring or session changes, run `task domain:test`. For shell changes,
run `task tauri:check` and verify the affected native integration on a device.

Generated practice and all full hands now run in TypeScript on both runtimes. Browser mode exercises the same gameplay engine as installed builds. Tauri/device checks are still required for native integrations, packaging and physical-screen behavior.

Every implemented feature should end with a short "Try it yourself" note in the final handoff. Include the exact app path or buttons to press, what the user should expect to see, and whether browser dev mode is enough or Tauri/iOS is needed.

## Generated Files

Do not commit generated output:

- `node_modules/`
- `dist/`
- `target/`
- `src-tauri/gen/android/`
- `src-tauri/gen/apple/`
- `src-tauri/gen/schemas/`
- `release/google-play/` (bundles, symbols, and signing material)

These are ignored by `.gitignore`.
Keep Android launcher artwork in `src-tauri/icons/android/` and sync it with
`npm run sync:android-icons`. Native system-bar handling lives in
`src-tauri/android/MainActivity.kt`; `task android:prepare` syncs it and the icons.
Android build/dev hooks run this task's preparation script automatically.
Record required generated-project overrides in
`docs/google-play-release.md`; do not rely on ignored Gradle edits surviving
regeneration. Never commit signing credentials or private keys.

## Mobile Notes

This project aims to reduce daily Xcode dependence, but iOS signing, simulator/device builds, and App Store/TestFlight distribution still depend on Apple tooling. Prefer Tauri commands and documented setup steps before editing generated platform files directly.

## Testing Direction

Manual game-play testing is useful for feel, but should not be the main safety net.

Preferred automation path:

- TypeScript domain tests for rules, scoring, generation, sessions, and outcome explanations.
- Browser interaction tests for authored lesson flows, including iPhone XR smoke coverage through Playwright.
- Keep frozen native fixtures as migration regression evidence, not a second engine.
- iOS simulator smoke tests before TestFlight.
- StoreKit sandbox tests once paid features are introduced.

## Silicium Veritas product website

`https://siliciumveritas.com/` now introduces Barbu. Source is in `website/public`,
with existing hosting ownership recorded in `website/ownership.json` and Pulumi
source in `website/infra`. Use `task website:serve` for local preview and
`task website:deploy` for a backed-up content release. Retain existing AWS/Pulumi
resource identities; the old isv-mainpage deployment is retired. The ISV repo
retains its newsletter drafting tools but no longer owns this domain.

The page explains learning and computer-opponent practice, with an organiser
contact route for clubs, teachers and community hosts. Do not imply online
multiplayer, club-management software, universal iPhone availability or measured
customer results. Check the regional availability evidence in the release
runbooks before promoting downloads. Explee campaign sending/settings are managed separately;
editing this site does not authorize outreach or spending.
