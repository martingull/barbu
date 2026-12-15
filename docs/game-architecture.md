# Shared Club-Game Architecture

## Product Commitment

Barbu is a growing catalog of club-quality card games, not a collection of
independently implemented screens. Templates, factories, shared presentation,
and consistent domain boundaries must make each additional game easier to add
and maintain. This commitment survives a change of language or mobile shell.

Follow the [product methodology](product-methodology.md) for the teaching
sequence, engagement principles, and player-facing acceptance criteria. This
architecture document defines how those principles map to shared code and game
adapters.

David Parlett's *The Penguin Book of Card Games* is the starting reference for
rules, terminology, and game families. For each game, record the chosen variant,
source details available to us, intentional departures, and simplifications in
`docs/<game>.md`. Do not invent book citations or assume all clubs use one ruleset.
Write original teaching material. Learn (including exercises), Guided and Play must agree on the
chosen rules, scoring, and table conventions.

Each game's learning path must stand on its own. Shared engines and lesson shells
are implementation reuse, not learner prerequisites: introduce that game's object,
roles, cards, turn structure, legal decisions and scoring without requiring a
previous Hearts, Whist or other course. Keep first explanations brief and follow
them with card decisions. A complete rules reference does not replace missing
foundations in the interactive path.

Check the first concept, worked position and first decision with no saved game
or lesson credit. Define a trick, lead, trump, meld or other prerequisite before
asking for a decision that depends on it. Keep turn order and visible cards
consistent between the example and the exercises. Name the player's role and
objective in that game, even when a shared engine handles the same moves.

Four-player tables use North (top), East (right), South (the player, bottom)
and West (left) consistently in Learn, Guided, Play, scores and trick reviews.
Use the common compass labels in `src/presentation/cardDisplay.ts`; retain
the historical engine and persisted seat keys `Tutor`, `Right`, `You` and
`Left`. Instructions can address the learner as "you". Opponent difficulty
characters are not seat names. Two-player games retain their player/opponent
labels.

## Implementation Pattern

### Source Map

```text
src/
  App.svelte          Catalog/reference routing and shared services
  main.ts             Svelte startup and platform setup
  app.d.ts            Environment declarations
  components/         Shared Svelte cards, tables, Learn/Guided/Play and result surfaces
  features/           Per-game interaction, views and game-specific display copy
  domain/             Rules, policies, scoring, sessions and shared game types
  persistence/        Save validation and storage adapters
  games/              Table definitions, registry, factory and reference catalog
  lessons/            Shared lesson flow data/adapters and catalogs
    <game>/           Authored courses and exercises for that game
  presentation/       Shared formatting, card ordering and layout measurement
  styles/             Global styling and shared table layout
```

Keep domain imports within `domain/` or structured JSON under `content/`.
Opponent difficulty uses shared `jack`, `dame` and `barbu` profile IDs (displayed
as Jack of Clubs, Black Lady and Barbu), portrait
presentation, a preference store and a Play-tab picker. Games opt in through
their feature and save adapters, and implement the actual policies in their own
domain modules. The choice applies to a new match, stays fixed throughout that
match (including replay and resume), and does not change the shuffle or rules.
Hearts, Whist, Gin Rummy, Spades, Bridge, Euchre and Belote use these profiles; guided hands and legacy saves retain the original
policy. Do not advertise difficulty options for games that lack distinct policies.
Whist and Spades use the common `opponentProfile` hand metadata (Hearts retains its
legacy field). The partner remains on the original policy while both opposing
seats use the selected policy. Spades applies the profile to opponent bids as
well as card choices, without changing the human's suggested bid.
Gin stores the profile in the action-log session. Bridge uses the common hand
profile for East-West card play, preserves the bidding agreements, and exposes
only the acting hand and permitted visible hands through `bridgePolicy.ts`.
Euchre keeps difficulty in its action-log session and applies it to East-West
calling, discards and effective-suit card play; North retains the original policy.
Belote follows the same action-log pattern for taking and card play while retaining
its own card-point, overtrumping and contract rules.
The shared match-record adapter aggregates compact completion records by game
and opponent, including best stars and best winning score in the game's score
direction. Each game supplies its own terminal performance and highlight counts.
Use a stable match identity through save, resume, and replay; record the final
match before clearing its active save, and deduplicate by identity. The shared
Play picker and records panel render these totals. Guided hands never write
independent match records. `createMatchProgression` shares preference, identity,
legacy recovery and terminal-record wiring across Hearts, Whist, Gin Rummy, Spades, Bridge, Euchre, Belote, Canasta, Cribbage and Barbu.
Games supply legacy identity extraction; progression does not require a trick
hand. It supports separate comparable scopes (Whist game/rubber and Gin scoring
agreements, plus Bridge bidding systems) without changing existing records.
Bridge records each fully played board once, including on resume, with a new
identity when advancing to the next board. Its shared record adapter projects
success against a contract objective, not a match win or ranking. Passed-out
boards and replay results do not earn additional records. Game-specific scoring and
goals remain outside it.
Milestones compare a newly accepted match with its prior records in the same
profile. The shared notice is a transient result presentation, not another
score or a persisted achievement that could fire twice. Shared character
reactions cover final win/tie/loss; game-specific hand reactions use settled
domain facts rather than inferred skill or intent.
Match challenges are game-owned objectives over existing per-opponent
match records (completion, first place or earned highlight). `matchChallenges`
derives the completion status of every objective and the completed count; the
shared Play checklist requires no selection and does not alter a saved match.
No separate mission save or rules variant is introduced. Newly completed
objectives reuse the result notice. Hearts, Whist, Gin, Spades, Bridge, Euchre, Belote, Canasta, Cribbage and Barbu supply their own objectives.
Pass progression data to `PlayTabPanel` instead of assembling separate picker,
challenge and record panels in game views. Use `MatchProgressionResult` for
celebrations, reactions and star summaries; the individual game supplies the
settlement data. Partnership displays use compass names without changing legacy
seat keys. Lesson templates accept the same seat-label mapping as gameplay.
Haptic feedback is a shared device preference and event adapter used by Hearts,
Whist, Gin, Spades, Bridge, Euchre, Belote, Canasta, Cribbage and Barbu independent and guided hands. `withHapticFeedback` observes accepted
state transitions. `reviewedTrickHaptics` adapts reviewed trick decisions and
Gin uses action-log growth; Euchre and Belote share `reviewedActionLogHaptics`
to observe that growth without pulsing on trick review advancement. Games supply success criteria and legal selections.
Emit from accepted interactions,
not table renders or domain transitions; resume, replay and automatic review
advance must not buzz. Tauri's mobile haptics plugin is restricted to selection,
light impact and success feedback. Unsupported devices remain fully playable.
The catalog header opens a central Settings screen. `createAppSettings` owns
the live preference stores and passes them through the game route factory;
the settings view and gameplay use the same instances and existing storage
keys. Register pace preferences through the shared `paceGames` list. Keep
match-specific rules and opponent choices with their game.
See the [Play progression roadmap](play-progression.md) for the full Hearts
feature inventory, the next-game integration order and acceptance checklist.
Reviewed algorithm dependencies may be explicitly allowlisted: `rummyMelds.ts`
uses `javascript-lp-solver` for non-overlapping meld and layoff selection.
`domain/cribbage.ts` wraps the pinned, MIT-licensed Toranpu Cribbage module for
scoring, legal moves and public-information opponents. Its session adapter owns
stepwise counting review; saving replays its action log, including deal scores and
pegging/counting achievements. Cribbage uses the shared progression factory and
keeps its three public-information opponent policies in the domain adapter.
Other games do not use
this dependency. See [Cribbage](cribbage.md) for scope and limitations.
Persistence depends on the domain, never on Svelte or game views. Shared components
and presentation helpers must not import game features; features compose them.
Card Counting deliberately reuses the other games' feedback for its unsaved hands.
`tests/domain/architecture.spec.js` checks these dependency boundaries.
Shared components may use individual `@lucide/svelte/icons/*` components for UI
icons; this does not permit domain code to depend on UI libraries. The shell and
learning templates are also checked for game-id branches and direct imports of
individual game definitions. Differences belong in metadata or feature adapters.

`GameRegistry.register` rejects duplicate or mismatched table ids instead of
silently replacing definitions. The table factory validates unique visible modes
and requires the default to be available; hidden Pro metadata is never a visible
mode. Catalog/registry coverage, activity-action uniqueness and globally unique
course-progress keys have regression checks. These guards preserve the shared
contracts when adding games without changing existing save/progress identifiers.

`lessons/courses.ts` assembles per-game courses; it is not a place to accumulate
new game prose. `lessons/courseTypes.ts` owns their shared structure. Generated
exercise templates stay in `content/` and deterministic generators in `domain/`.
Do not duplicate the authored TypeScript courses as JSON merely for symmetry.

Lesson result callbacks receive both the attempt outcome and exercise action so
game content can supply a topic-specific takeaway through the shared result
surface. `DecisionReview` expands each available decision inside Review decisions:
the original prompt, visible card groups, selected cards and the exact explanation.
`lessons/decisionReview.ts` adapts shared drills; custom passing, bidding, contract,
Gin and authored Barbu exercises supply the same presentation data. Keep these
snapshots in the current lesson only, separate from persisted `DrillResult` history
and completion evidence. Review is read-only: it neither replays cards nor awards
progress. Show only the original visible position, not scripted later plays or
concealed hands; winner questions do not duplicate their answer cards as a hand.
Guided Hearts reuses `ExerciseFeedback` for rule/advice and trick review;
its public-card review facts belong in `domain/heartsLearning.ts`. Do not add
game-name branches to shared UI or infer tactical mistakes from penalty totals.
Hearts guided selection uses only the player's cards and the public trick to
explain a proposed play; unfinished tricks explicitly retain uncertainty. Passing
describes the retained cards and possible suit gaps before unknown incoming cards,
not a forced answer. The hand recap offers one related lesson through the shared
`GuidedHandActions` recommendation slot. Following that link opens the normal
Learn exercise; the guided hand itself awards no lesson credit, records no review
evidence, and never changes the saved match. Hearts can prefer a concrete
last-seat card comparison and surface the same link in Learn during the current
table visit. **Try a fresh trick** opens one new, unhinted last-seat position
through the normal drill screen. It uses the shared Hearts grader, distinguishing
a heart penalty, an exposed queen and playing your own queen. This standalone
exercise does not award course credit or add evidence to **Practise what you missed**.
Whole-hand Replay and ordinary lesson links are unchanged.
`heartsDecisionReview.ts` reconstructs legal last-seat decisions from the
completed post-pass hand. Guided and optional independent review use
`HeartsHandRecap` to explain avoidance, safe discards, next-lead choices and
moon-defense alternatives, preserving the existing fresh-trick link. Passing
advice remains live; the completed save does not record exchanged cards.
Zero-penalty hands do not receive remedial recommendations unless moon scoring
requires an explanation. The review never changes a save or awards progress.
Hearts' six advanced topics live in `lessons/hearts/strategy.ts` and
`strategyCourses.ts`, registered through the existing Hearts definition,
course catalog and review adapter. Their 18 decisions and 18 distinct
companions reuse the shared drill, legality, scoring and review mechanisms.
Recap comparisons resolve to the registered spade, exit, moon or match-score
lesson; public master-card checks use the domain learning helper. The existing
progress and saved-session schema are unchanged.
Independent Play reviews in Hearts, Whist, Spades, Bridge, Gin Rummy, Barbu,
Belote, Euchre, Canasta and Cribbage compose
`components/IndependentHandReview.svelte`. Each game supplies a completed-hand
loader, a recap snippet and a recommendation resolver using its registered
lesson steps. The shared component owns the accessible expand/collapse control,
loads the read-only review once on demand, and renders the optional lesson link.
Keep it keyed to the completed hand in the caller so a new deal discards the
cached review. Bid, auction, trick and discard evaluations stay in each game's
domain; recap layouts and explanatory copy stay in its feature. Guided play
reuses the same recap content without the independent-review toggle.
Gin Rummy, Whist and Spades use that same recommendation slot and
`createGuidedLearningNavigation` to open a registered Learn exercise without
awarding credit for the guided hand. Hearts also uses this navigation helper;
its first-use entry remains separate. `guidedLessonRecommendation` resolves
labels from each game's existing step metadata, not a second curriculum list.
`domain/trickTakingLearning.ts` provides legal selected-card/public-winner facts
for Hearts, Whist and Spades. Each game retains its own objective and explanation:
Hearts avoids penalties; Whist counts partnership tricks; Spades separates books,
nil and bags. Gin snapshots a discard's own-hand meld connections, public opponent
pickups and lower-deadwood alternatives at decision time. These are unsaved teaching
facts, not hindsight grades or expert-play claims.
Bridge now uses that same navigation and selected-trick helper, passing the actual
active seat and that hand's legal cards so North dummy is never evaluated as South.
Its auction guidance compares South's own HCP/shape with the selected agreement;
opening notrump ranges must not be applied to responses or rebids. Existing call
meanings supply conventional semantics (for example Stayman and transfers), not a
new interpretation engine. Card-play review names the controlled hand's actual
cards and recommends a registered, system-aware lesson without changing a save or
awarding progress. When North declares and South is dummy, the learner takes over
North's declarer decisions and directs both North and South. The auction still
uses South's own hand; the additional declaring hand is revealed after the opening lead.
Barbu's six trick-taking contracts also reuse the selected-trick helper, with
contract scoring determining whether taking a trick is a penalty or a reward.
No Last Two advice distinguishes the score-free early tricks from tricks 12 and
13. Domino uses its own public-layout helper to explain which held cards a legal
placement immediately unblocks; it never predicts opponents' concealed cards.
Its unsaved teaching log records actual placements before opponents advance and
supplies a short recap. Both kinds of guided hand recommend the matching existing
lesson via registry metadata, without awarding credit or changing the saved
seven-contract training session.
Canasta also uses the shared navigation and recommendation slot. Its pure
discard helper compares the selected card with the learner's remaining matching
cards, legal additions to shared melds, closed ranks and held-card penalty
exposure. Reviews retain those decision-time facts before opponents advance;
they must not infer a bad choice from the eventual score or concealed cards.
Coaching copy lives in `features/canasta/canastaGuidance.ts`, not the engine.
Its eight existing lesson topics and save/progress keys are unchanged.
Euchre uses the same navigation and recommendation slot. Its selected-card facts
reuse effective-suit/bower legality and trick resolution, including the three
active seats in a lone hand. Calling describes the selected suit and Partner/Alone
format; dealer advice counts retained trumps and effective-suit voids without
claiming unknown winners. Trick reviews distinguish personal wins from partnership
tricks and recommend a registered topic. Its coaching copy lives in
`features/euchre`, outside the domain.
Euchre's ten-topic path includes a first-trick introduction, a linked dealer turn
and explicit Partner/Alone choices. The linked lesson reuses normal session
transitions and carries the actual selected discard into the next question,
including across a bounded reinforcement. Its guided deals vary the dealer seat;
existing progress and independent match keys are retained.
Belote also uses shared guided navigation, recap and lesson recommendations.
Its own selected-play helper respects compulsory trumping/overtrumping and the
winning-partner exception; standard follow-suit rules alone are insufficient.
Guidance shows card-point contributions and provisional winners, with public
trick review separating captured points from contract settlement. Its ten-topic
path starts with a self-contained first-trick introduction, preserving all seven
older progress keys and independent saves. Coaching copy lives in
`features/belote`, not the domain.
Both shorter-deck games reuse `completedOwnTrickPositions` to recover the
player's decision-time hand from completed tricks. Belote compares captured
card points under its trump obligations; Euchre compares partnership trick
ownership and maker pressure under its bower and lone-hand rules. Only legal
last-seat alternatives are compared. Their new tactics enter the existing
lesson and review registries, and passed-out deals retain their public calls.
Cribbage uses the same unsaved guided-hand controller, navigation and registered
lesson recommendations. Its public learning projection excludes concealed crib,
starter and opponent cards. Discard estimates use only the six known cards;
pegging previews separate running count from combinations without guessing go.
Decision-time facts are retained for move review before opponents advance, using
actual engine awards rather than later hand-count totals. Same-seed replay and
the final recap never update a match or award lesson credit. Its eight-topic path
opens with deal/crib/starter/pegging/counting foundations and adds kept-hand
potential and immediate pegging comparisons. Previous progress keys are unchanged.
Independent Play reconstructs the current completed deal from accepted actions
at the final counting row or match result, without rerunning opponent policy.
Alternatives compare hand-count averages across 46 possible starters or immediate
combination points, excluding unknown crib/pegging consequences and uncertain go.
Only counted rows are shown at a 121-point finish. Coaching copy lives in
`features/cribbage`.
Coached card decisions can opt into `TablePlaySurface.stableFeedback` paired with
`ExerciseFeedback.reserveSpace`. This reserves a viewport-responsive feedback
height plus the hand/action area across turns and reviews. Longer text scrolls
inside a keyboard-accessible guidance region and resets to its start on the next
decision; it must not resize the board. Ordinary Play and results keep their
existing layouts. Browser checks compare board and card-slot geometry throughout
all 13 tricks and after viewport resizing.

Scoring and display copy have separate owners. For example, `domain/whistScoring.ts`
settles the game, while `features/whist/whistPresentation.ts` formats the result.
Partnership trick totals are shared domain calculations in `trickTakingScore.ts`;
Spades and Card Counting must not import Whist presentation to count tricks.

The source-root `ProTabPanel` was unused and removed. `games/accessPolicy.ts`
owns the free catalog and Premium classification; the catalog factory
derives access metadata and gates entry/resume without per-game purchase checks.
The Premium previews do not grant paid access. Configured Android billing
builds use `features/premium`, `domain/premiumAccess.ts` and the native
RevenueCat plugin for purchase UI and verified-access checks. The normal iOS
distribution build hides Premium games. Check the dated acceptance and rollout
evidence in [premium setup](premium.md). Native
packaging, public assets, release artifacts and compatibility fixtures retain their
existing locations. The stylesheet move preserves CSS rules and load order; a
future stylesheet decomposition must be verified independently of file organization.

| Responsibility | Existing reference | Expectation |
| --- | --- | --- |
| Catalog and table metadata | `src/games/tableFactory.ts`, `src/games/whist.ts` | Use the factory and per-game definitions, not copied table markup. |
| Registration | `src/games/gameRegistry.ts`, `src/games/index.ts` | Register metadata through the existing registry. |
| Presentation | `GameTableShell`, `LearnPanel`, `CourseLesson`, `PlayTabPanel`, `TablePlaySurface`, `CardChoiceHand` | Reuse Learn/Guided/Play navigation, cards, selection, feedback, and responsive layout. |
| Feature coordination | `src/features/<game>/`, `src/features/GameLearning.svelte` | Own game-local interaction and saving; compose existing engines. |
| Hand rules and actions | `src/domain/handEngine.ts` | Keep deterministic transitions independent of UI, storage, and Tauri. |
| Match progression | `src/domain/whistSession.ts` | Own settlement, dealer rotation, replay, completion, and review state outside Svelte. |
| Persistence | `src/persistence/whistSave.ts` | Validate and restore saves through an adapter; preserve compatibility or explicitly migrate it. |
| Learning content | `content/`, `src/lessons/`, per-game lesson modules | Use structured content and the same rules as full play. |

Whist, Hearts, Spades and Bridge now use these TypeScript domain boundaries. They share the
hand-engine factory and registry, reviewed-hand transitions, storage factory,
standard trick-hand save validation, and seat-score primitives. Game-specific
session transitions and settlement remain explicit.
The Hearts, Whist and Spades Rust full-play implementations are removed. Their legacy
native saves are frozen compatibility fixtures, not a reason to retain a second
engine. Hearts practice uses `src/domain/heartsPractice.ts` with structured templates
in `content/hearts-practice.json`. Its legality and points reuse full-play rules;
frozen native outputs verify all 18 decisions and both passing patterns.
Spades uses the same hand, review and save factories, with bidding and settlement
in domain modules. Its forty-seven authored decisions and forty-seven bounded
follow-ups live under `src/lessons/spades/`, including the strategy modules.
`spadesRules.ts` supplies the same lead/follow legality to hands
and lessons; illegal unbroken-spade leads retain an `illegal_lead` reason rather
than being described as failures to follow suit.
`spadesBooksForSide` supplies the same positive-bid book count to settlement,
opponents, score summaries and guidance: failed-nil tricks are bags, not bid books.
See `docs/spades.md` for the selected rule baseline and remaining limitations.
Bridge adds auction and duplicate-scoring domain modules, a board session, and a
version-1 save adapter. Its native auction/scoring mirror is removed. Replay
restores the actual deal and contract; Next board commits one result, including
a zero-point passed-out board. Its authored decisions live in `src/lessons/bridge/exercises.ts`.
Barbu generated practice now follows the same domain/content split in
`src/domain/barbuPractice.ts` and `content/barbu-practice.json`. Four seeded
patterns per contract retain dynamic rank/suit choices. Scoring and Domino
placement share TypeScript play primitives. Barbu's six trick-taking contracts now
use the hand factory too, with a separate `barbuPolicy.ts` and a `barbuHandSave.ts`
compatibility boundary. Their Rust engine and generic native hand commands are
removed. Domino now uses `dominoHand.ts`, `dominoPolicy.ts` and `dominoSave.ts`,
sharing the start/transition pattern but retaining its own layout state and
placement rules. Native fixtures protect legacy positions and original deals; the
Rust engine and browser fallback are removed. `barbuSession.ts` owns the fixed-order
seven-contract progression, result recording, review and replay; `barbuSave.ts`
validates and restores the existing version-1 run through the save-store factory.
Svelte dispatches events and presents the resulting session, just as for Whist.
The unused `barbu-core` crate and `current_game` metadata command are removed.
Rust now owns only Tauri startup and native external-link openers. Future
game rules belong in the shared TypeScript domain, not new native command routes.
The metadata registry remains separate from engine selection. These references
do not imply that every game can be added using configuration alone.

`features/catalog/CommunityActions` owns the catalog's Share Barbu and Get out
and play actions. Sharing uses Web Share when available, then an explicit
copy/selectable-link fallback; the only shared content is the public Google Play
listing and description. Club discovery is an external Google Maps search, not
a curated directory or membership service. The native `open_card_clubs` command
opens a fixed HTTPS destination, not arbitrary frontend URLs. Neither action
uses gameplay state, contacts, location permissions, accounts or a server.

Share deck, deal, turn-order, legality, and trick mechanics where appropriate.
Keep each game's objectives, opponent policy, bidding, scoring, and variants
explicit. Hearts avoidance must not inherit Whist's trick-winning strategy.
Rummy-family games should reuse cards and presentation where useful, not be
forced into a trick-taking state model.

Gin Rummy is the first implemented rummy-family table. It reuses the deterministic
deck, saved-session controller, metadata factory, Learn flow and card surfaces.
Its draw/discard state and scoring live in `ginRummySession.ts`, with public-information
opponent decisions in `ginRummyPolicy.ts`. `features/gin-rummy/` owns only interaction
and rendering. Its version-1 action-log save is replay-validated. Fourteen authored
courses contain forty-three decisions and never write the match save. The settlement
and winning-finish topics show exposed hands and use normal `scoreGinHand`. The
intermediate comparison lessons count possible meld completions from public
information and compare equally costly discards. Finishing lessons share the
stock boundary and conditional deadwood scoring with the live engine.
Guided and optional completed-hand review share decision-time observation and
recap selection in `ginRummyLearning.ts`; independent review replays the
existing action log without changing saves or awarding lesson progress. See
[Gin Rummy](gin-rummy.md) for the classic scoring profile, source notes, automatic
meld/layoff declarations and remaining limitations.

Extract shared behavior when another real game needs it. Prefer composition and
small interfaces over a universal engine full of game-name conditionals. Do not
replace copy-pasted screens with copy-pasted session or save implementations.

## Frontend Isolation

Whist, Hearts, Spades, Bridge and Barbu have isolated frontends under their respective
`src/features/<game>/` directories:

- `WhistGame.svelte` composes the existing table metadata, Learn/Guided/Play panels,
  courses and exercises. Its topics use the shared worked/supported/
  independent sequence through `lessons/whist/learning.ts`, with 37 decisions
  and distinct bounded companions. New strategy positions use public card
  memory, shared legality/winner rules and minimum odd-trick score breakdowns.
  The original seven progress keys remain. `lessons/whist/foundations.ts` supplies three
  distinct winner/partnership/next-leader questions plus three bounded companions
  for the introductory course. They reuse `trickWinner` and shared identification
  mode, never append a fifth card, and leave the other six topic pools unchanged.
- `whistFeature.ts` creates an instance-local store for the match, selected card,
  mode, saving and resume. It dispatches existing domain session events rather
  than implementing rules. Storage and the seed source are injected.
- `WhistHandView.svelte` presents a session through `TablePlaySurface` and
  `CardChoiceHand`. Its callbacks belong to either the match controller or the
  shared unsaved guided-hand controller. The separate opening-lead controller
  and duplicate full-deal fixtures are removed: both lesson and Try cards now use
  the same three authored reduced-hand decisions. Lead/return choices identify
  a plan without inventing opponents' responses to an alternative lead suit.
- `HeartsGame.svelte` composes the same Learn template with Hearts passing and
  hand views. `heartsFeature.ts` owns the saved match, pass selection and resume,
  delegating pass rotation and settlement to `heartsSession.ts`.
- `HeartsPassExercise.svelte` owns only its three unsaved passing decisions.
  Match passing uses `HeartsPassing.svelte`; neither duplicates domain rules.
- `GameLearning.svelte` owns the common concept/example/exercise/review flow,
  topic replay and history display. Game definitions supply metadata; each
  feature supplies its exercise loader and any custom decision surface.
  Standard drills, Hearts passing and Gin exercises use `domain/learningSession.ts`
  for answer/feedback/completion transitions, checked-answer locking and bounded
  follow-ups. This controller accepts evaluated results and review snapshots; it
  knows neither cards nor UI/storage. Custom selection and grading stay in the
  game adapter. Retrying creates a fresh session, and leaving early cannot mark
  the session complete. Other custom game exercises retain their current controllers
  until migrated; this is not yet a catalog-wide custom-exercise migration.
- `SpadesGame.svelte` uses that Learn flow for fifteen distinct courses. Eight tactical
  pools use `lessons/spades/learning.ts`; foundations, thirteen-card bid estimates
  and scoring use `choices.ts` through `SpadesChoiceExercise` and `learningSession`.
  There are forty-seven base decisions and forty-seven fresh bounded reinforcements,
  with shared worked/supported/independent stages and decision review. Foundations
  identify winner, partnership and next leader without playing a fictitious fifth
  card. Numeric questions reuse the live bidding estimate and scorer. The five
  original progress keys and `spades-scoring` remain. `spades-leading`, `spades-nil`
  and `spades-settlement` add legal leads, personal nil play and successful-nil/set
  scoring. Lead questions use card-selection mode without fabricated later play;
  shared `DrillStep.showTable` metadata hides an empty board for these hand-only
  questions without altering other games' drill layouts.
  every legal plain-suit lead and every permitted all-spades lead receives credit
  when the question asks only for legality. Personal nil covers ducking, shedding
  a dangerous ace and leaving partner's needed book ahead after failure. Scoring
  covers successful nil with both made and missed partner bids, not only failed nil.
  `strategyChoices.ts`, `strategyPositions.ts` and `strategyCourses.ts` extend
  bidding risk, table pressure, public card reading, nil cover/attack and last-book
  scoring without adding a new exercise renderer. Both sides' last-book scores
  derive from the live scorer. Review position counts come from the lesson pools.
  `SpadesHandView.svelte` and `SpadesBids.svelte`
  preserve the deal-first table, bid toggle, player-only adjustment and hand review.
  Its feature controller delegates bid locking, nil, bags and completion to
  `spadesSession.ts`; lessons never write the match save.
- `BridgeGame.svelte` composes `BridgeAuction.svelte`, `BridgeHandView.svelte`
  and the same `GameLearning` flow. Topics use shared fading stages,
  decision review and bounded reinforcement through `lessons/bridge/learning.ts`.
  Contract targets, planning, scoring and bidding share `BridgeChoiceExercise`
  and `learningSession`; card decisions use
  the common drill screen with compass labels. Existing progress keys are unchanged;
  responding to 1NT and supporting partner's major have their own added keys.
  Keep topics in authored order: worked, supported, then independent.
  Bridge's `bridgeDefinitionFor` and `bridgeCoursesFor` supply profile-specific
  metadata through optional `GameLearning` course/settings inputs, not game-id
  branches in the shared template. Acol Foundation tracks bidding progress
  separately while sharing contract and card-play topics.
  `bridgeSystems.ts` owns agreements, `bridgeBidding.ts` applies them, and sessions
  retain the chosen system across resume/next board. Old saves default to Barbu
  Natural; changing a menu preference never reinterprets an existing auction.
  Standard American Foundation is the new-user choice, with eighteen topics
  and the shared mini-hand; Acol Foundation has seventeen topics and the mini-hand.
  Both add four profile-specific bidding topics in `advancedBidding.ts` and four
  common planning, trump-play, defense and duplicate-scoring topics. They retain
  distinct `bridge-american-*` and `bridge-acol-*` bidding keys. `bridgeNotrump.ts` shares Stayman
  mechanics and profile-dependent transfer continuations; `bridgeAmericanBidding.ts`
  adds suit/strong/weak-two sequences, not another auction engine. Convention
  exercises use `biddingLesson.ts` and the same lesson/course shell as Acol.
  Preserve the frozen Barbu Natural API/save interpretation; do not equate this
  SAYC-based beginner subset with complete SAYC. See `docs/bridge.md` for the matrix.
  Dummy excerpts supply visible information;
  the final declarer position gives both remaining hands and the trick target.
  `DrillStep.tableAfterByCard` supplies choice-specific scripted responses through
  the shared `drillTableCards` helper; other drills retain their default response.
  `bridgeFeature.ts` delegates auction, passed-out boards, replay and settlement
  to `bridgeSession.ts` and preserves the version-1 save. Its active-hand adapter
  lets the shared controller select and play either South's cards or the dummy,
  without duplicating rules or exposing the reference hand as selectable cards.
  `BridgeGuidedHand` uses `guidedHandFeature` and the normal session, from the
  natural auction through thirteen tricks or a passed-out board. Always-visible
  coaching receives a public observation from `bridgeLearningPosition`, never
  hidden defender hands or the shuffle seed. `bridgeControl.ts` shares the actual
  controlled seat and legal cards with the hand engine, guidance and presentation.
  The learner directs both North-South hands whenever their side declares;
  when defending, only South is controlled. Legacy saves retain their history,
  and earlier automatic North declarer plays are excluded from decision review.
  `bridgeDecisionReview.ts` reconstructs actual auction and controlled-card
  observations from the completed board, not a rerun of the opponent policy.
  `BridgeBoardReview` shares the auction history and compass `GuidedTrickRecap`
  between Guided and optional independent review, including passed-out boards.
  Recommendations route to the selected profile's registered lessons without
  changing the current Learn preference or saved board. Factual opening,
  decisive and final tricks provide fallback review. Replay restarts the same
  auction and deal; exit opens Learn or the Play menu. Guided boards and review
  never write saves or completion evidence.
  This remains basic natural bidding and introductory coaching, not expert-strength
  auction analysis, a complete bidding curriculum or a new rules variant.
- `BarbuPlay.svelte` owns contract introductions, trick hands, Domino and session
  results. `barbuFeature.ts` dispatches the existing seven-contract session;
  it does not add dealer-driven contract choice or change settlement.
  `BarbuHandView` and `DominoHandView` also render unsaved learning hands,
  while their saved Play controller remains isolated. Contract introductions
  and pure feedback/score presentation live beside these views.
- `savedSessionFeature.ts` shares saving, resume, navigation and double-tap
  selection across all five games without assuming a trick-taking hand.
  `reviewedMatchFeature.ts` composes it with trick review and next-hand behavior
  for Whist, Hearts, Spades and Bridge. Barbu composes the base directly because
  contract introductions and Domino do not fit the reviewed-match state.
  Passing, bids and Whist session mode remain in the game wrappers. This is an
  interaction helper for their existing session contract, not a universal game
  controller; it does not know rules, scoring, opponent policy or layout.
- `BarbuGame.svelte` composes the same Learn flow with authored guided tricks,
  contract navigation and review history. `barbuLearning.ts` selects existing
  generated scenarios and keeps the version-1 recent-pattern memory. Its four
  patterns per contract and seven-decision mixed review are unchanged.
  Each of the seven authored courses has three separate positions: a worked
  example, a hinted decision and an unassisted decision (21 in total). Guided
  feedback derives the actual winner and points from the gameplay rules, and
  decisions run through `learningSession`, `DrillScreen` and the shared result/history
  surface. Each has one distinct companion for a missed decision (21 companions);
  companions cannot recursively add more work. Forced legal penalties are
  shown as penalties but count as following the lesson correctly. Selecting a
  legal card does not reveal its explanation until the player commits it.
  `DominoLessonTable` supplies a shared layout for examples and decisions;
  `BarbuPracticeHand` uses `guidedHandFeature` and the `domain/barbuLearning`
  single-contract adapter, reusing normal hand engines and reviewed transitions.
  The Guided tab offers all seven contracts. Trick contracts automatically
  explain legality, the contract objective, winner and points, then recap actual
  opening, significant and final tricks. Domino keeps its lane layout, explains
  placements and forced passes, and reviews the actual finishing order/scores.
  Coaching and Domino opponents see public projections only. Guided hands preserve the original deal on
  replay and never write saved sessions, course progress or completion evidence.
  Both hand views reserve guidance/hand/action space; compact Domino ranges and
  a fixed-size finished count prevent layout growth during play.
  Shared Learn extensions are optional entry points, resource actions and
  presentation snippets, not game-specific rules inside `GameLearning`.

`App.svelte` mounts the feature and supplies catalog/reference navigation, the
shared seed source, course progress and exercise history. These are catalog-wide
services, not individual-game hand state. The controllers outlive mounted views so
leaving the game does not discard an in-memory match when storage is unavailable.

`features/catalog/HomeNavigation.svelte` presents the shared header and home tabs.
Learn a game opens `GameCatalog.svelte`, which groups games into beginner-facing
collections. Card Counting is a separate tab declared by `catalog.homeTab` on its
registered definition. A definition belongs to a collection or to a home tab, not
both. Collection membership is navigation metadata, not a replacement for each
game's family classification. Planned-only collections remain hidden. The game
catalog's resume list comes from the feature controllers'
validated saves, ordered by recency; it does not parse storage or change save
schemas. The Hearts introduction enters the shared learning flow directly with
three existing decisions in a fixed sequence: follow suit, avoid a heart, and
discard the queen. It records exercise history and a separate `hearts-introduction`
completion flag in the existing progress store, not course mastery. Completed
introductions lead from home to Learn instead of restarting. Leaving early does
not mark completion, and the introduction never replaces a saved match. The final Play action resumes Hearts
when a match exists. An optional next-game suggestion opens Barbu Learn without
starting or replacing a match; its copy belongs to Hearts introduction metadata.
Each definition owns its catalog title, placement, summary and card.
`games/catalog.ts` derives collections and home tabs from the registered
definitions and applies the shared visibility policy.

`DrillScreen.svelte` and `DrillResultScreen.svelte` are shared across games.
Pure decision/review and generated-scenario adapters live under `src/lessons/`.
Keep shared card layout and CSS in the existing components; do not copy them
into each feature or add game-specific viewport calculations.
The catalog, game menus, rules, and play surfaces use one centered content
column at every viewport width. Keep compact grids inside that column for
hands, compass tables, bidding, scores, and related controls.

Learning characters are presentation metadata in `presentation/learningCharacters.ts`.
`CharacterPortrait` displays purpose-made portraits without zooming into playing
cards: the existing Barbu logo and matching Queen/Jack artwork under
`public/characters/`. `LearningCoach` and `ExerciseFeedback` reuse it for
explanations and decision feedback. Barbu is
the default guide, with the Queen of Spades for Hearts and the Jack of Clubs on
the Card Counting menu. These guides do not represent player seats or change
opponent policy. Full-game avatars and character animation are not implemented.

`LearnPanel` shows an open, numbered path and the next unfinished topic; it never
locks other lessons. After Game rules, the next lesson and its Start/Continue
action come first, followed by progress and the numbered path. The Guided tab
uses the same panel as Play and is the only entry to the unsaved coached deal.
Optional game goals belong in `table.learn.guidedHandGoal`, not a new learning shell.
Saved-match resume belongs to
Play, not Learn. Results group Try again/Next lesson together and route to the
Play tab through Go to Play instead of silently starting or resuming a match.
After a fully finished topic leaves every path step complete, the shared result
acknowledges the game's learning path and promotes Go to Play beside the secondary
retry action. Guided hands remain available where supported. Paused attempts and
standalone extra exercises do not announce path completion; saved matches are
still opened only through Play.
Existing boolean completion in `barbu.courseProgress.v1`
remains navigation progress, not mastery. Completed attempts with decision results
also record their latest correct/total counts and attempt count through
`domain/learningEvidence.ts` and `persistence/learningEvidence.ts`, under the separate
`barbu.learningEvidence.v1` key. Earlier completions remain unscored. Early exits
do not record a full attempt; Hearts passing supplies all three decisions too.
The finished path recommends revisiting a topic whose latest attempt missed its
goal. This is not a spaced-repetition or mastery model. Resetting a game's lessons
clears only its completion flags and evidence, never its saved match or other games.

Hearts, Gin Rummy, Spades, Whist, Bridge, Barbu, Euchre, Belote, Cribbage and the Canasta preview additionally offer **Practise what you missed** through the
shared `LearningReview` feature. `domain/learningReview.ts` selects three to five
independent decisions from completed topics with an evidenced missed goal. It
prioritises weaker latest results, mixes topics round-robin and rotates each
topic's available companion positions. Boolean-only legacy completions, clean
attempts and other games' topics do not produce a recommendation. Learn keeps
Continue lesson available on unfinished paths; review is optional, not a new tab
or a replacement for the numbered path or guided hand.

Each participating game supplies a `LearningReviewAdapter` under `lessons/<game>/`
with action capacities and a loader. Hearts reuses generated companion tricks,
five foundation companions and its three passing companions; Gin reuses its
three authored companions per topic and the chosen scoring profile. Spades uses
its fifteen topic pools: card decisions use `DrillScreen`, while bidding,
book identification and scoring use single-position `SpadesChoiceExercise`
instances through `CustomExerciseContext.review`. All use the existing graders;
no Spades branches or curriculum lists are added to the shared shell. Whist's
seven topics load independent companions into `DrillScreen`, retaining trump,
winner-identification and selection-only lead semantics. No new question renderer
or scoring engine is added. Bridge uses its selected bidding system's companions
and progress keys, alongside shared contract, dummy, declarer and defense topics.
Choice decisions reuse `BridgeChoiceExercise`; card decisions retain compass
labels, the active hand and read-only reference hand through `DrillScreen`.
Changing systems leaves saved boards and other systems' evidence untouched.
Barbu selects its three authored companions by the existing contract skill ID,
including Domino through the same optional table renderer as normal lessons.
Its reinforcement tips appear only after selection, and forced legal penalties
retain their accepted-decision grading. The separate four-pattern generated
practice pools and their pattern memory are unchanged.
Barbu adds four tactical topics with three decisions and three fresh companions
each: shedding contract-specific danger cards, losing without wasting low cards,
preparing for the final two tricks, and winning economically in Hearts Trumps.
Guided and independent trick-contract recap use the same last-seat comparisons
from `domain/barbuDecisionReview.ts` and link to the relevant lesson. Completed
hands reconstruct only the player's original decision-time cards and exposed
trick prefix; comparisons are not predictions about the remainder of the hand.
Review is read-only and does not award progress. Domino retains its actual guided
placement recap and a lesson link from independent results; old saved layouts
do not record placement order, so no move history is invented.
Canasta loads independent companions for all ten topics into its existing
choice/card exercise. Legality, points and meld-risk grading use the normal
exercise evaluators, not a second rules engine. The shared result screen receives
the game's card comparator, preserving rank-first order in Canasta recaps.
Canasta replays the accepted actions in the latest completed hand to reconstruct
the same visible decisions as guided play, without running opponent policy again.
Legal discard comparisons use only own cards, public melds and pile state:
preserving matching support, discarding a closed rank, or reducing conditional
held-card penalties. The two new topics cover these tactical choices and special
hand declarations, with three staged decisions and three independent companions
each. Saved matches and evidence remain separate.
Euchre reuses three independent companions for each of its ten topics. Its
call-to-first-trick review checkpoints are unlinked: a review discard does not
change a later independent question. Complete-trick questions retain four cards,
and legal-card questions do not invent subsequent plays. Recap groups can declare
`preserveOrder` for position-specific ordering; Euchre supplies the active trump's
effective suits and bower order without putting game logic in the shared renderer.
Belote reuses the three companions for each of its ten topics through its
existing exercise renderer and domain grader. Complete-trick questions keep four
cards; legality questions retain only the public partial trick. Recaps preserve
anticlockwise compass labels and the active trump's jack/nine ranking.
Cribbage reuses three companions for each of its eight topics through its existing choice exercise,
with the same counting engine and discard heuristic. Running-count arithmetic
and the optional points sheet remain available; answer explanations and scored
hand breakdowns appear after selection. Recaps retain pegging chronology, separate
starters and rank-first hand ordering without changing the shared renderer.
These are
bounded pools, not unlimited new puzzles. Every review position is independent:
no worked answer is shown in advance and wrong answers do not insert additional
decisions. Gin's draw/discard/count positions each carry their own valid engine
state rather than linking an alternative choice to an unrelated later answer.
The existing card, choice, grading, feedback and result components render them.

Only a fully completed review writes optional per-skill `review` evidence under
the existing `barbu.learningEvidence.v1` key: completed review attempts, latest
correct/total and the next position cursor. It does not change the lesson's
attempt count or score, course completion, exercise history, or any saved match.
A clean review clears that topic's recommendation, not its original score; a
new lesson attempt replaces its old review evidence. Lesson/review attempt
snapshots reject stale or duplicate results. Early exits write nothing and
resetting lessons removes review evidence through the existing reset handler.
Storage failures retain progress for the current session without claiming durable
storage. The feature is topic-level review, not proof of mastery, spaced
repetition, per-card mistake tracking, or automatic assessment of normal Play.
Card Counting remains a Learn-only memory activity, not a lesson-based review
adapter or a duplicate Play mode.

Hearts' introduction and first topic share five decision-first foundations:
follow suit, identify the winner, assign a heart point, avoid a heart, then avoid
the queen. `lessons/hearts/introduction.ts` authors these reduced positions;
`domain/heartsLearning.ts` evaluates them using the normal Hearts legality and
trick-scoring primitives. Winner questions keep all four cards on the table and
never play the selected answer as a fifth card. Each missed concept adds one
different follow-up through `domain/learningSequence.ts`; both answers count in
the attempt evidence. Follow-ups do not recursively add more questions.
The same bounded sequence is used by Hearts, Gin Rummy, Spades and Whist topics.
`content/hearts-follow-ups.json` pairs fresh positions
with each original pattern, graded by `heartsPractice.ts`; the lesson adapter
attaches them without changing the seeded base generator. Gin pairs authored
hands in `lessons/gin-rummy/exercises.ts` and grades them with the existing meld
solver. A missed goal offers **Try another example**; correct answers keep the
original three-decision route. Legal-but-risky choices remain distinct from
illegal plays. Both attempts appear in decision review and completion evidence;
an early exit does not complete a topic. This is immediate reinforcement, not
adaptive mastery, and does not yet cover every game.
Hearts passing uses the same sequence helper: each of its three defensive plans
has a fresh thirteen-card companion in `content/hearts-practice.json`. Checked
passes become read-only, preserving the original choice in review. A risky pass
offers one companion; a sound alternative advances normally. The passing
evaluator distinguishes legal passes from the lesson's defensive goal, and both
attempts count toward evidence without modifying a saved match.
The shared `decisionFirst` step metadata keeps the written explanation available
through Read lesson without making it a prerequisite for playing cards.

Hearts topic exercises (including passing) and all seven Gin topics carry explicit
`Teaching` metadata: worked, supported, independent, with reinforcement for a
missed goal. The five-decision Hearts introduction keeps its existing foundation
sequence. Hearts topic positions use their authored order; passing can vary its
starting plan, but teaching stages are assigned before play and never shuffled.
All existing positions and their paired follow-ups remain available. This does
not change the domain generators or old saved games. Worked examples give a
concrete evaluated choice, supported decisions give a principle, and independent
decisions keep the question but omit advance guidance. Every answer gets feedback.
This is separate from the full guided hand, whose coaching remains always visible.

`lessons/learningPresentation.ts` defines teaching metadata and labelled feedback
rows. `ExerciseFeedback` and `DecisionReview` render the same `FeedbackBreakdown`:
Hearts adapters supply real winners/penalties or a before-receiving pass summary;
Gin supplies meld/deadwood calculations and marks stock draws as unknown. These
are factual breakdowns, not a shared scoring algorithm. No new progress keys,
mastery claims, hint toggles or generic card-game engine are introduced.

Guided play is part of the shared learning platform, alongside short lessons.
Hearts, Gin Rummy, Spades, Whist, Bridge, Barbu, Euchre, Belote, Cribbage and the
Canasta preview use `features/guidedHandFeature.ts` for an isolated session,
selection, errors and replay. The adapter supplies normal domain transitions;
the controller has no storage or course-completion dependency. All enter through
the Guided tab, use `TablePlaySurface` with reserved `ExerciseFeedback`, and
finish with `GuidedHandActions` (Replay, Play without guidance, Back to table).
New guided games should supply game-specific coaching and review facts, not clone
the lifecycle or add a second rules engine. The table factory requires a
`guided` brief with a plain-language goal and first decision. Treat Guided as
an entry point with no Learn prerequisites: explain the first move and define
unfamiliar terms at the point of use. Keep mandatory rules ahead of optional
advice, and distinguish known outcomes from possible ones. Do not expose a
guided entry until its adapter, one-deal recap and Learn links are verified.
The short topic-review adapter is separate
from this guided-hand lifecycle. Full hands do not record mistake evidence or
generate adaptive reviews; guided recap links select related lessons from public
events or a verifiable comparison within one trick, not a judgment of the whole hand.

`HeartsGuidedHand` offers an unsaved 13-trick hand from Guided. It composes the existing passing/hand views and normal
`heartsSession` transitions, with contextual coaching instead of a separate engine.
Passing, every card decision and every trick review show guidance automatically;
there are no hint or explanation toggles during guided play.
Help stays inside the reserved feedback region, so it cannot resize the board.
The result selects up to three distinct, actual tricks (Q♠, heart points and an
off-suit discard where one occurred), using `heartsLearningRecap` without hidden
cards or tactical grading. Replay repeats the deal; Play without guidance opens
the normal Play menu, preserving its existing Continue option. Back to table
returns to Guided; the practice recommendation opens Learn. The hand does not award topic completion or overwrite a saved
match. This is rules guidance, not expert tactical analysis.

`SpadesGuidedHand` uses normal `spadesSession` transitions, starting with the full
deal before the player edits their own bid. `SpadesBids` has a compact variant
that occupies the same reserved hand space; guidance and the board do not move
when toggling cards/bids. Coaching accepts `SpadesLearningPosition`, which omits
opponents' hands. It uses the existing bid heuristic, follow-suit/breaking rules,
partnership target and intact/failed nil state, without claiming optimal play.
`domain/spadesLearning.ts` supplies public trick facts and a score breakdown
backed by normal settlement: contract points, extra books, nil, ten-bag penalties
and carried bags. `spadesDecisionReview.ts` reconstructs original player cards
and visible decision-time positions from completed tricks. Guided and optional
independent review share `SpadesHandRecap`, the bid estimator, actual score
breakdowns and `GuidedTrickRecap` for up to two specific card decisions (or
factual trick recaps when no comparison exists). Legal last-seat alternatives
compare nil, positive books, bags and opposing bid feasibility; trump leads
retain uncertainty. Registered lesson links leave saved matches and learning
evidence unchanged. Hearts also uses `GuidedTrickRecap`.
Replay starts the same deal at bidding again; this one-hand activity cannot
advance a match, award course completion or overwrite a saved game.

`WhistGuidedHand` composes normal `whistSession` transitions and the shared
guided-hand lifecycle. Public-only `WhistLearningPosition` supplies the player's
cards, visible plays, dealer and turned trump, not concealed hands or a deal seed.
Coaching explains the dealer's last card setting trump, compulsory follow suit,
optional trumping/overtrumping, partnership habits and the six-trick scoring
baseline. Advice is a guideline, not an expert grade or guaranteed winner.
Every trick is explained automatically in the reserved coaching region.
`domain/whistLearning.ts` supplies actual winners and normal odd-trick points.
`domain/whistDecisionReview.ts` reconstructs the player's own decision-time hand
and public trick prefix from the completed hand, uses the pre-deal game score,
and selects up to three moments. Both Guided and independent result reviews use
the same analysis and `WhistDecisionRecap` with `GuidedTrickRecap`; older factual
recaps serve as a fallback. Independent review is optional, uses registered
lesson actions through `createGuidedLearningNavigation`, and writes neither
match state nor automatic learning evidence. `GuidedHandActions` handles exits.
Whist records the first last-seat follow-suit play that lost to an opponent
despite a legal winning card. Its recap names the immediate alternative and
uses the same **Try a fresh trick** link as Hearts to open one independent
practice position. It does not treat a forced loss, an earlier-seat choice or
an optional trump as a mistake, and the practice does not award course credit.
Replay recreates the same deal even if that hand would win a normal game; this
activity ends after thirteen tricks and neither settles a saved match nor awards
lesson completion. Normal single-game/rubber Play and version-1 saves are unchanged.

`GinGuidedHand` uses the normal Gin engine and public-information opponent policy.
Gin scoring settings are validated in `domain/ginRummyRules.ts` and embedded in
each session: Classic 20/10 or American 25/25, both playing to 100 hand points.
The fixed target belongs to the domain rules, not saved preferences.
The feature persists new-game preferences separately from version-1 match saves;
legacy saves without settings stay Classic/100. Per-profile definitions and
courses feed the existing `GameLearning` shell. Only American settlement has a
new progress key, since the other tested skills are unchanged. Guided play,
replay, scoring answers and final bonuses use the session's agreement rather than
the current menu preference. These are scoring profiles, not Oklahoma Gin.
`domain/ginRummyLearning.ts` pauses after each player action for review, records
only that player's observed card/deadwood changes, and stops after one hand.
The last action remains in the recap even when it ends the hand. Coaching accepts
`GinObservation`, never the opponent's hidden cards or stock order. It distinguishes
10-card counts from the temporary 11-card count, previews legal discards, explains
the opening offer and blocked upcard, and warns that a legal knock may be undercut.
Normal settlement supplies the final scores, layoffs and exposed melds. Replay
returns to the same opening offer; no new saved game or learning evidence is written.
The guided table moves its public turn message into feedback so the same reserved
two-row hand and controls fit small viewports without the board changing per move.
The presentation dependency check permits the existing launcher PNG as shared
artwork; native code remains outside the presentation layer.

This is an incremental frontend refactor, not another engine migration.
Game features and Card Counting are isolated; the shell launches them
and provides catalog-wide services. `features/card-counting/CardCountingGame`
uses `GameLearning`, `LearnPanel` and the shared flow-layout table. Its six
short techniques and four memory hands share a memory-question view
and decision reviews. The short techniques fade assistance using `learningSession`.
Pure question
generation and exercise transitions live in `domain/cardCountingQuestions` and
`domain/cardCountingSession`; the unused legacy practice engines were removed.
Card Counting reuses unsaved Hearts, Whist and No Queens hands and their
presentation helpers, never writing a saved match. It has no authored course
completion keys. Its metadata declares `availableTabs: ["learn"]`; games without
that option retain Learn/Guided/Play. Card Counting embeds the shared Learn
content in its home tab without a second header or tab rail. The home tabs hide
during an activity and return at the activity menu. Learn renders grouped activities
without inventing a lesson path or duplicating a Start lesson entry.
Read the table (established leads) and Who's out? (demonstrated voids) use
generated legal no-trump observations.
Count trumps uses card groups instead. All three share the same five-decision flow
and per-level local records. Their rules
live in `domain/cardMemoryChallenge`; they share a feature view and use
separate keys in the shared save-store factory rather than course completion
or match saves.
Cash your winner (Whist) and Dodge the points (Hearts) share the trick replay
view, with separate domain rules and best scores. Challenge titles and ruleset
labels come from the same metadata in the menu and during play.
Learn the techniques contains six short exercises; Play a full hand contains
the four full-hand memory activities. Count trumps is a third five-round challenge
that uses groups of four cards rather than legal tricks. It shares the challenge
flow, scoring and per-level records and replaces the old warm-up. Recognition
and boss-card questions include positive and negative
answers derived from played history. Exhausted suits do not produce boss-card
questions. Void spotting accepts every opponent shown void in the selected suit;
the domain grader and shared memory view use the same accepted-answer predicate.
Memory checkpoints show the completed trick before hiding its cards, and the
answer evidence reflects the actual question. Avoidance totals are hidden until
settlement to avoid leaking counts. See [Card Counting](card-counting.md).
Add the next game using the same boundaries. Reuse the common Learn flow and generalize
controller behavior only where it removes real complexity. Do not add a
universal controller or replace the existing metadata/engine factories.

Canasta extends the rummy collection with its own Modern American session and
meld rules, not Gin's knock/deadwood model. It shares deterministic shuffling,
the save-store/session controller, Learn/Guided/Play shell, card faces and completion
events. Double-pack identities are local to Canasta; existing single-deck IDs
and saves remain stable. Its policy projection removes hidden cards and stock
order. Ten topics use `learningSession`, worked/supported/independent teaching,
bounded companions, decision review and completion evidence. `canastaLearning.ts`
adapts the ordinary engine to a single unsaved guided hand with public-only
coaching and observed action recaps. Use immutable/raw lesson state when domain
transitions clone positions; do not pass Svelte proxies into `structuredClone`.
Large hands and public melds scroll in bounded regions rather than shrinking
the shared cards. Canasta shares `matchProgressionFeature`, the opponent picker,
achievement and challenge panels, and the device haptic preference. Its action-log
save retains profile/identity and reconstructs settled highlights; ratings are
game-owned in `canastaAchievements.ts`. Only the opposing partnership changes
policy, and guided hands stay independent of match records. See [Canasta](canasta.md) for the selected table agreements,
source differences and verification requirements.

Euchre registers the same Learn/Guided/Play metadata and shares the existing Premium
entitlement. Its 24-card deal, calling rounds, private dealer discard and lone-hand
seat skipping live in `domain/euchreSession.ts`, not the 13-card hand factory.
Only effective-suit/rank hooks extend the shared trick primitives; other games
retain their defaults. Opponents and coaching receive `euchrePosition` public
observations. Ten topics provide short decisions and bounded companions;
`euchreLearning.ts` grades them through the normal rules and adapts the same engine
to one unsaved guided hand. Features reuse `GameLearning`, `learningSession`,
the saved-session controller and shared table/card/review surfaces. The version-1
save replays legal actions and derives its summaries. Development preview access
does not bypass production Premium gating. See [Euchre](euchre.md) for its
North American profile, heuristic-opponent limits and remaining release checks.

Belote is registered as free through the same metadata and central access policy.
Its anticlockwise partial deal and compulsory trumping use a dedicated domain
session, sharing the deck/trick primitives rather than changing the standard
13-card hand model. Ten topics, guided deals and saved matches reuse the same
Learn, feedback, card/table and session factories. Public observations exclude
concealed cards and the seed; save restoration replays validated actions and
recomputes settlement. See [Belote](belote.md) for the precise Classic profile,
source differences and mobile release gates.

French Tarot is a development-only registry entry with its own 78-card deck
and 18-card hands. Its session uses the shared deterministic shuffle and
saved-session controller, while auction, chien, trick legality, Excuse ownership
and settlement remain in `domain/tarot*`. The public policy projection omits
concealed hands, hidden chien and seed. The save adapter validates the action
ledger and recalculates the individual scores. Learn and Play share the same
card values, contract settlement and legality functions; Tarot extends the
shared card face and table surfaces with illustrated cards rather than a new
table engine. See [French Tarot](french-tarot.md) for scope and remaining work.

`LearnPanel` places learning resources before the next lesson and learning path
for every game, with the rules action first. The table factory supplies one
shared label, `Game rules`, and description, `Read the rules, scoring and variations.`
Game definitions do not override this copy; the destination page is named
`<Game> rules`. Internal reference ids and routes remain unchanged. Do not add
game-specific resource-position branches.
Card Counting currently has no separate rules reference and supplies no resources.

### Independent Table Playback

Hearts, Whist, Spades, Bridge, Euchre and Belote opt in to the shared game-feel pass. `CardTable` supports short, keyed
card-arrival animations and an actual winning-card highlight via
`TablePlaySurface`. The animations are presentation-only, preserve seat and
card geometry, and respect reduced-motion preferences. Do not change the
deal, opponent decisions or saved hand to animate presentation.

`createTrickPacePreference` stores an optional automatic trick-advance setting
per game, separately from saves and learning evidence. Manual pacing is the
default. Choose the pace in Settings from the main catalog, not during the active hand. The
shared `SettingToggle` and `autoAdvanceReview` action allow a
review to advance after 2.4 seconds using its existing Next trick command.
Leaving the review, backgrounding the page or switching back to manual cancels
the timer. Guided hands retain manual progression. Hearts, Whist, Spades, Bridge, Euchre and Belote keep the remaining
hand visible but read-only during review, and `TableReaction` shows short,
game-owned end-of-hand copy based on the actual result. Keep animations and
reactions optional via feature adapters, not game-id branches in shared UI.

`AchievementSummary` renders a game's completed-hand or match rating and earned highlights;
it does not award progress or choose game-specific goals. Hearts derives these
from settled hands and final standings in `domain/heartsAchievements.ts`. Hand
stars depend only on settled points, match stars on placement; named
achievements remain separate. Its version-1 hand results optionally include
the human's trick count and moon-defense evidence, derived from actual
completed tricks and committed only when advancing the hand. Legacy scores
remain usable, but missing trick counts or defense evidence do not qualify for
those highlights. A completed guided or independent hand displays its own result
stars; guided hands, replays of uncommitted hands and abandoned matches do not
add match-level achievements. Timing is not currently tracked and is not part
of the rating.

### Shared Learning Formats

Teach a rule or tactic through a small decision, then give the learner a chance
to apply it when their choices carry forward. Give feedback after the decision:
explain the rule if a move is illegal, and describe the actual consequence of a
legal move. Show less help before later decisions, without removing feedback
afterwards. A mini-hand gives the learner a short bridge to a full guided hand;
the full hand keeps its coaching throughout.

Size a curriculum by the prerequisites and decisions a new player needs, not
by a fixed number of topics or exercises. Teach terms and mechanics before
using them in another lesson. Mark prerequisite-heavy steps with
`decisionFirst: false` so **Next lesson** opens the concept rather than
skipping straight to the exercise.

Keep introductory examples inside the skill's stated rules and objective.
Contrast positions by changing the relevant cards or game state, rather than
switching contracts within a focused lesson. Reserve explicit cross-contract
comparisons for later tactical topics where comparison is the learning goal.
Use the existing domain rules to derive the consequence, not a scripted
success message that assumes the learner selected the preferred answer.

| Label | What it means to the player | Shared behavior |
| --- | --- | --- |
| **Read lesson** | Read the explanation and see a worked example before trying the cards. | Shortcut on a `decisionFirst` topic, whose main row starts with a decision. |
| **Try cards** | Go straight to the focused exercise. | Shortcut on an explanation-first topic; it skips the concept and example. |
| **Play example** | Make a choice and see its actual consequence. | Optional `course.example.interactiveSteps` replaces the static example with authored `DrillStep` positions at the start of the normal course attempt. Custom exercise adapters can declare `customInteractive` and prepend their own typed positions when `fromCourse` is true. |
| **Mini-hand** | Play a short stretch of one deal. Your choices change what follows. | Non-interactive marker on a numbered `kind: "mini-hand"` step; the row opens the exercise directly, so it has no shortcut. |
| **Start guided hand** | Play a full deal with coaching through its normal stages. | Only in Guided. Learn contains the course and review, while Play starts or resumes independent matches. |

Guided results offer **Next guided hand** for a fresh deal and **Replay** for
the original deal. The shared `GuidedHandRun` keys the isolated guided session
by its seed. Starting another deal resets its review and selection state, keeps
the chosen game rules, and does not advance an independent saved match.

Use these meanings across games. A mini-hand should teach one concrete skill
through a few connected tricks or turns, not bundle unrelated quiz positions.
Use the normal game engine to carry moves and consequences forward, and use
visible information for coaching. Hearts is the reference: **Play your first
tricks** applies following suit and avoiding the queen across three tricks;
**Use a void** shows how a discard changes the next trick. Gin Rummy's
**Build a run over two turns** uses the same marker and result flow with two
draw/discard turns instead of tricks. Reuse each game's normal table where it
already supports the required choices.

Hearts' Queen of Spades course pilots interactive worked examples: the same
hand in two contrasting last-seat tricks, with winner and penalty calculated
by Hearts' existing learning rules. The course attempt includes both examples
and the existing three practice positions; the Try cards shortcut and review
pool retain the original practice set. Examples use the shared drill feedback,
progress and result flow, not a separate mode or a saved match.
Whist's Trump wins course uses the same format: play last to win cheaply
when an opponent is winning the trick, then preserve trump when North is already
winning. Both show the actual winning card and partnership. The existing
three practice positions remain available through the shortcut and review.
Each of these courses keeps its title and summary fields stable across
examples, practice and their follow-ups. `withTrickOutcomeSummary` supplies
the same winner metadata for a completed legal trick; the game adapters
provide the partnership or penalty fields. No winner is revealed before an
answer or for an illegal choice.
Spades' Avoid extra bags course contrasts the same last-seat position before
and after the side makes its bid. Its stable summary shows side bid, positive
books, bags in this hand and North's nil status, calculated by `spadesBooksForSide`.
The examples and existing three practice positions use the same summary;
failed nil tricks add bags without credit toward the positive bid.
Bridge's Declarer play course compares unblocking a king with saving that
same king to take a later trick in 3NT. The example and practice screens
keep dummy in a reserved reference-hand row, with the active South hand
separate. A highlighted trick winner describes the displayed line, not the
quality of the declarer's plan.
Gin Rummy's competing-melds course uses its existing custom exercise adapter.
The two opening positions differ by one card, changing the best discard.
The shared meld solver determines the remaining combinations and deadwood;
the discarded card is faded in place and the breakdown occupies a reserved
board region. The three practice positions and review pool remain unchanged.
Belote's Trump and overtrump course compares the same last-seat hand and
three table cards, moving the winning trump between West and North. The
custom adapter uses the existing legal-card and trick-winner rules to display
the player's legal choice, actual winner and captured card points. A partial
trick shows only the current leader; an illegal card stays in the hand.
The ordinary practice and review positions are unchanged.
Euchre's Follow the real suit course contrasts two last-seat tricks with
hearts trump and the same five-card hand. The diamond jack must follow a
heart lead but cannot follow a diamond lead when the player holds a real
diamond. The summary shows the left bower's effective suit and only reveals
the completed winner after legal play; the ordinary partial-trick practice
positions never invent other players' cards.
Cribbage's Choose a scoring play course contrasts the same three-card hand
after different preceding cards: making fifteen and a run together, then
scoring a pair. The custom adapter uses the normal pegging calculation to
append only a legal selected card, update the running count and show the
points actually earned. Earlier count-versus-score exercises and the existing
practice and review positions remain unchanged.
Canasta's Take the pile course compares the same natural pair and
150-point staged opening at the 125- and 155-point thresholds. Its custom
adapter uses the normal pickup transition to reveal the resulting melds and
remaining hand only after a successful pickup. A rejected pickup leaves the
position unchanged; choosing stock does not reveal a hidden draw. The
existing linked opening mini-hand remains the place to assemble groups
using the normal meld editor.

Barbu's Use trumps course stays within Hearts Trumps throughout. Its two
opening examples teach winning a club trick with a small trump, then needing
a higher trump when North has already trumped. The shared trick outcome
helper reveals the winner and reward after a legal choice. The existing
three practice decisions, companions and review pool remain intact.

Hearts, Spades and Whist share `TrickMiniHand` for selecting cards and revealing
the winner on review, and `createTrickMiniHandFlow` for stopping after a fixed
number of reviewed tricks. Each game supplies its normal session transitions
and coaching. Spades' **Save your trump** shows how overtaking a partner
changes the lead; Whist's **Win and return the suit** shows what earning the
lead lets the player do for their partner.
Bridge's **Play both hands** and **Save the entry to dummy** are shared across bidding systems.
The first uses a three-trick North-declaring position to practise selecting each
hand on its own turn before teaching more advanced bidding. The second uses
the normal Bridge engine, exposed-hand table and both declarer-controlled hands
in a four-trick no-trump ending. Credit requires getting back to dummy after
the club ace is out and actually winning a club there.
Euchre's **Protect your ace** uses the same mini-hand surface with its own
session and effective-suit rules: draw trump, then lead a side ace. Both
tricks use normal opponents and stop short of settling or saving a match.
Belote's **Play your two tens** uses the same surface: the learner adds ten
points to a secure partnership trick, then keeps a ten off an opponent's trick.
Canasta and Cribbage share a non-trick mini-hand surface with public cards,
labelled counts and a game-owned hand. Canasta opens and takes a discard pile
through the Play meld editor; Cribbage pegs 15 and 31 with normal opponent
replies. Both run unsaved, and only Finish records the path step.
Barbu's **Keep a low exit** uses tricks 11 and 12 from a No Last Two deal:
the learner must avoid winning trick 12 to finish. It does not settle the deal.

Register the mini-hand in the game's `learnSteps`. `LearnPanel` renders the
marker and `GameLearning` dispatches the game-owned scenario through its custom
exercise and result flow. For a goal-based mini-hand, state the goal before play
and award credit for demonstrating it, not simply reaching the last trick.
Offer the same deal again after a missed goal. An early exit earns no credit.
A mini-hand does not write a saved match or add review evidence by default.
Keep Game rules as reference and personalised review as a separate revisit
activity, not additional steps in this sequence.

Save keys, schemas, course progress identifiers, rules and native commands are
unchanged. Verify feature isolation, blocked storage, old-save resume, course
completion and compact-screen play before migrating the next game.

## New-Game And Migration Checklist

1. Document the object, players, cards, deal, turn order, legal actions, scoring,
   ending conditions, selected variant, and remaining club-play limitations.
2. Identify the game family and existing mechanics to reuse. State which domain
   runtime owns it; keep browser and native behavior consistent and testable.
3. Define the table and its catalog card together under `src/games/`. Register the definition in
   `games/index.ts` in display order within its group. Assign access in `games/accessPolicy.ts`;
   unassigned games stay hidden. Keep planned-only games in the roadmap.
4. Implement or adapt the hand and session boundaries. Keep rules and settlement
   in the domain, game-local interaction under `src/features/<game>/`, and only
   catalog-wide routing/services in `App.svelte`. Add one entry in `features/gameRoutes.ts` pairing
   the controller with its lazy-loaded game screen and saved-hand summary (see Belote).
   Learn-only activities can omit the controller and resume action (see Card Counting).
   Do not add another view branch, per-game surface flag or save subscription to the root shell.
5. Add save validation, resume, replay, and compatibility tests. Ensure advancing
   a completed hand cannot score it twice, and practice cannot overwrite a match.
6. Add guided lessons and topic exercises to the shared Learn panel. Use
   `CourseLesson` for concept/example/review and `TablePlaySurface` with
   `flowLayout` for decisions. Match activities to the shared learning formats
   above; add a mini-hand when a skill benefits from connected decisions.
   Keep course-progress keys stable. Preserve
   generated practice behavior during migration rather than silently replacing it.
7. Test legality, conservation where applicable, scoring, completion, and opponent
   information limits. Add native/TypeScript comparison fixtures during migration.
8. Exercise catalog, Learn topics and guided lessons, Play, save/resume, and completion in browser
   tests. Check small-screen layouts and a physical-device upgrade before release.
9. Record what is migrated, what remains native, and which limitations remain.
   Remove legacy implementations and dispatch routes after their replacements
   are verified. Keep golden fixtures; do not maintain two production engines.

See [the migration record](typescript-engine-prototype.md) for historical scope
and compatibility evidence. Use this checklist as a review gate for future
games, not as a requirement to build speculative abstractions in advance.
