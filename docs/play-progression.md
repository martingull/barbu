# Play Progression Roadmap

Inventory as of 3 December 2026, based on the Hearts implementation included in
internal TestFlight 1.0.13 (13). These are independent-play improvements intended
to give players reasons to return after learning a game. Keep Learn, Guided and
Play separate; progression must not change official rules, lesson credit or the
availability of free games.

The [product methodology](product-methodology.md#3-engagement-and-replayability)
explains why these features exist: player competence, choice and a reason to
return to play. This roadmap records their shared implementation and technical
acceptance, not proof that they improve retention.

## Features Introduced in Hearts

| Feature | Shared foundation | Game-specific work |
| --- | --- | --- |
| Three opponent difficulties: Jack of Clubs (Easy), Black Lady (Medium), Barbu (Hard) | `domain/opponentProfiles.ts`, `opponentProfilePreference.ts`, `OpponentProfilePicker` and character portraits | Distinct legal opponent policies, appropriate to the game objective; save the selected profile for the entire match. |
| Difficulty shown on the table, results and saved-match summary | `presentation/opponentProfiles.ts` | Supply the actual session profile, not the new-game preference. |
| Hand and match stars | `AchievementSummary`, `MatchStars` | Derive a rating from settled results. Hearts uses penalty thresholds for hands and placement for matches. |
| Named achievements | `AchievementSummary`, completed-match highlight counts | Define meaningful, verifiable game-specific feats (Hearts: clean hand, no tricks, moonshot, moon defense, perfect match and first place). |
| Personal records and opponent progression | `matchRecords`, `matchRecordsSave`, `matchRecordsFeature`, `MatchRecordsPanel`, picker progress | Stable match identity, terminal-result adapter, appropriate winning score and comparison scope. |
| Automatic challenge checklist on Play | `matchChallenges`, `MatchChallengesPanel` | Author a small set of objectives from actual wins, completions and highlights. No activation or separate challenge save. |
| Milestone celebrations | `matchMilestone`, `MatchMilestoneNotice` | First victory, improved best score or stars, newly completed challenges; celebrate only a newly accepted result. |
| Character reactions | `TableReaction`, shared portraits | Write short reactions to actual results and the selected difficulty. Preserve existing guided coaching. |
| Card arrival animation and winning-card highlight | `CardTable`, `TablePlaySurface` | Provide reviewed trick data and opt in to animation; for non-trick games use meaningful action-specific feedback instead. |
| Stable trick review, remaining hand visible, optional automatic advancement | `autoAdvanceReview`, `createTrickPacePreference`, shared table layout | Connect to the existing next-trick transition; cancel on exit/background and keep guided play manual. |
| Haptic feedback | `hapticFeedback`, native haptics integration | Emit only on accepted selections, plays and meaningful success; reuse the same device preference in guided and independent play. |
| Central Settings page | `features/settings/appSettings.ts`, `SettingsScreen`, catalog menu | Register supported preferences in one place; no duplicated settings screens. Match rule variants and difficulty selection stay with the game. |

Hearts is the first complete adapter. Whist is the second implementation, with
the shared progression factory, separate game/rubber records, shared trick
haptic adapter and registered pace settings. Gin Rummy is the first non-trick
adapter, sharing the progression factory, the device haptic setting and result
components, with records scoped to each scoring agreement. Spades reuses the
partnership integration, with difficulty-dependent bidding and a nil-aware
Hard policy, exact-bid achievements and winning-margin records. Bridge adapts
the system to completed boards and contract objectives, with bidding-system
scopes and first-attempt board identities. Euchre uses the existing action-log
session for trump-calling difficulty, lone-hand and march achievements, and
ten-point game records. Belote reuses that action-log approach, with
card-point ratings, capots and personal Belote pairs; Euchre and Belote share
the review-safe haptic adapter. Canasta uses the draw/meld/discard approach,
with partnership canasta/go-out highlights, settled hand ratings and 8,500-point
match records; completed melds are highlighted and the shared haptic setting
applies to legal actions. Cribbage shares the non-trick progression factory with
three discard/pegging policies, deal and 121-point match achievements and
accepted-action haptics. Barbu completes the rollout with seven-contract
training-session progression, contract-specific ratings, Domino finishing-order
achievements, trick review pacing and accepted-action haptics. Physical-device
acceptance is still pending.
Winner highlighting also exists in some mini-hands and the Tarot preview;
do not confuse that with adoption of the full Play progression system.

## Generalize Through Actual Reuse

- The ten completed adapters supply `PlayTabPanel` with progression data
  (selected profile, scoped records, challenges, record rows and optional
  partnership note). The panel owns the picker and both progress sections.
  `MatchProgressionResult` owns the celebration, reaction and achievement order;
  each game still computes its own rating and scorecard. Guided results retain
  their coaching and do not render independent celebrations or reactions.
- Use `partnershipSeatLabels` for conventional four-seat partnership displays;
  North is the computer partner, East and West are opponents, and You is South.
  Internal seat identifiers and save schemas do not change. Barbu names the
  Hard opponent profile or the coach, not the partner. Pass seat labels through
  the existing lesson, drill, mini-hand and recap props.
- Keep the shared Play panel and result components. Each game supplies data and
  callbacks, rather than copying Hearts markup or introducing a game-id branch.
- Use the existing saved-session/reviewed-match factories. Extract common
  progression wiring when the second game demonstrates duplication: profile
  preference, match identity, completion recording, milestone and challenge
  projection. Rules and achievements remain in the game domain and feature.
- Keep one shared haptic preference. Expand the central settings service to
  supply supported game pace preferences instead of adding one-off switches to
  Play. No automatic trick pacing in draw/discard or pegging games unless a
  meaningful equivalent review transition exists.
- Difficulty must represent different policies, not different deals, illegal
  moves, hidden-card knowledge or altered scoring. In partnership games distinguish
  the player's partner from their opponents; decide and document which seats use
  each policy. A saved match's difficulty must never change on resume.
- Keep achievements separate from official points and educational mastery.
  Grade actual outcomes; do not award credit based on time or inferring intent.
  Challenges use the concise persona-based wording from Hearts (for example,
  "Win a match against Barbu"). The opponent picker identifies each difficulty;
  the challenge refers to that profile, not an individual seat.
- Define the unit of completion before recording results. A single hand, rubber,
  match, training session and duplicate board are not interchangeable. Compare
  records only within compatible rules/targets/modes; Whist game vs rubber and
  Gin's scoring agreements need particular care. Extend record metadata or
  aggregation if required, preserving existing Hearts records. Do not use the
  UI-only `barbu:game-completed` event to award progress.
- Keep rewards local, deduplicated and earned at the terminal independent result.
  Guided hands may show hand feedback but must not inflate independent records.
  Legacy saves retain their actual positions; missing historical evidence cannot
  earn achievements retrospectively.

## Rollout Order

| Order | Game | Main adaptation |
| --- | --- | --- |
| 1 | Whist | Implemented: reviewed trick playback, difficulty, partnership game/rubber completion and scoped records. See [Whist progression](whist.md#independent-play-progression). |
| 2 | Gin Rummy | Implemented: draw/discard difficulty, gin/undercut/knock highlights, scoring-agreement records and shared haptics. See [Gin progression](gin-rummy.md#independent-play-progression). |
| 3 | Spades | Implemented: shared trick-taking integration, difficulty-dependent bidding and card play, bid and nil achievements, and partnership margin records. See [Spades progression](spades.md#independent-play-progression). |
| 4 | Bridge | Implemented: card-play difficulty, objective-based board ratings, bidding-system-scoped records, challenges and shared trick feedback. No tournament ranking is inferred. See [Bridge progression](bridge.md#independent-play-progression). |
| 5 | Euchre | Implemented: calling and card-play difficulty, contract/euchre/march/lone-hand achievements, ten-point game records and shared trick feedback. See [Euchre progression](euchre.md#independent-play-progression). |
| 6 | Belote | Implemented: taking and card-play difficulty, captured-point ratings, contract/capot/Belote highlights, 1,000-point game records, and shared trick feedback. See [Belote progression](belote.md#independent-play-progression). |
| 7 | Canasta | Implemented: draw/pile/discard difficulty, meld and go-out highlights, hand/match ratings, shared haptics and records. See [Canasta progression](canasta.md#independent-play-progression). |
| 8 | Cribbage | Implemented: discard and pegging difficulty, settled deal/match ratings, pegging and counted-hand highlights, shared haptics and 121-point match records. See [Cribbage progression](cribbage.md#independent-play-progression). |
| 9 | Barbu | Implemented: three public-information policies for all computer seats, seven-contract training-session records and contract-specific achievements including Domino. See [Barbu training progression](#barbu-training-progression). |

French Tarot remains a development preview and follows only after its core
learning/play readiness work. Card Counting is a learning skill, not an
opponent-based match; use memory accuracy and skill progress rather than forcing
the three-difficulty match template onto it.

## Barbu Training Progression

The existing fixed-order seven-contract training session remains unchanged,
not a canonical dealer-selected Barbu settlement. Jack plays straightforward
legal cards; Black Lady ducks immediate tricks or takes available trump tricks
without the original policy's danger-card and endgame priorities. Domino's
levels choose the first legal card, favor a long suit, or retain the original
lane-opening policy. Barbu (Hard) is the unchanged baseline. All three computer
seats use the chosen level, which persists throughout the session and replays.
Guided and standalone contract practice retain the original policy.

Avoidance-contract stars reward completion, at most one quarter of the
available penalties, and zero penalties. Hearts Trumps rewards four or five
tricks; Domino rewards second or first out. Session stars reward completion,
top-two placement and first place (including a shared first). Records compare
signed net scores at the same difficulty and count only settled contracts of
a completed session. Replay replaces the previous contract result. Challenges
and celebrations reuse the common record store. Trick pacing is available in
Settings; guided tricks and Domino placements remain manual.

For each game, first port the shared table/haptic feedback where applicable,
then policies and persistence, then result ratings/records, then challenges
and celebrations. Finish one complete game before expanding the abstraction.

## Acceptance Checklist

- Every level is legal, uses appropriate public information and has tested,
  meaningfully distinct behaviour; retain the existing policy as a documented
  baseline. Compare seeded outcomes rather than claim expert strength.
- Start, resume, replay and finish using existing save boundaries. A completed
  result is recorded once, including recovery of a terminal save; a level change
  affects only new games. Guided and abandoned hands never affect match records.
- Match stars, highlights, first-win celebration, records and automatic challenge
  completion agree with that game's scoring, tie policy and rules profile.
- Check preference persistence, reduced motion, backgrounding, haptic errors,
  fixed table geometry and phone-sized result scrolling.
- Each completed adapter's browser test uses `expectProgressionResultLayout`
  to check celebration, reaction, stars, and reachable result controls at 320,
  360 and 820 pixels. Keep the shared assertion when adding a game; the game's
  own tests still verify actual settlement, scope, and record deduplication.
- Run domain and focused browser tests plus a packaged iPhone and Android device
  check before claiming equivalent game feel. Haptic feel requires physical
  devices; simulated vibration tests are not hardware verification.

## Consolidated Acceptance

On 4 December 2026, all ten adapters were exercised together on iPhone XR and
Galaxy S9 browser profiles, including compact and tablet widths. The 645 domain
tests passed on the build source. All 338 browser scenarios passed across the
initial run and the full 156-case result-layout rerun, which now checks that
scrollable score sections and action rows can each be reached without overlap.
Compiled iOS preview and public-catalog isolation checks also passed.

Internal TestFlight `1.0.13 (14)` contains the complete rollout. See
[the December 4 release record](app-store-release.md#december-4-candidate)
for the artifact and tester checklist. Physical iPhone and Samsung acceptance
remains outstanding; no production rollout is implied by these checks.
