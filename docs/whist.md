# Whist Table Baseline

Barbu's Whist table models classic four-player partnership Whist, not Bid Whist
or a whist drive. Partners sit opposite, play proceeds clockwise, each seat has
13 cards, and the dealer's last card sets trump. Follow suit when possible;
otherwise any card is legal. Highest trump wins, otherwise highest led suit.

Each trick above six scores one point. A game ends at five or more points.
The session selector offers a single game or best-of-three games (a rubber).
Game points reset between games; two game wins end the rubber. Honours and
traditional rubber stake settlement are not scored. Clubs using drive movements,
fixed numbers of deals, scheduled trumps, or honours need separate named formats.

## Computer Play

The acting hand, public trick history, and the exposed dealer card are the only
inputs to `WhistPosition`. No other concealed hand is passed to the policy.
The policy develops long suits, leads fourth highest from broken length and the
top of touching honour sequences, returns partner's suits including trumps when
useful, recognizes public voids and promoted winners, and conserves winners when
discarding. Second-, third-, and fourth-hand choices have distinct policies.

These are deterministic teaching heuristics, not an expert solver. They do not
perform probabilistic deal sampling, deep lookahead, advanced signal inference,
or full entry/endplay planning. Club-player review and a broader tactical corpus
remain necessary before making claims about opponent strength.

## Implementation And Verification

- Shared browser/native policy: `src/domain/whistPolicy.ts`; scoring: `src/domain/whistScoring.ts`.
- Hand/session engine: `src/domain/handEngine.ts` and `src/domain/whistSession.ts`.
  The duplicate Rust hand engine, opponent policy, and settlement are removed.
- Table metadata and learning path: `src/games/whist.ts` and the shared table factory.
- Authored decisions: `src/lessons/whist/exercises.ts`; concepts and examples: `src/lessons/whist/courses.ts`.
  Learn covers the same clockwise deal/play, exposed trump, five-point games,
  honours-off scoring and optional rubber as Play. The original 18 basic tactical
  decisions retain their existing identifiers and policy checks.
- Foundations: `src/lessons/whist/foundations.ts` gives the first lesson three
  distinct winner-identification positions, not a repeat of Follow suit. Learners
  identify the winning card, its partnership and the next leader, including a
  small trump beating an ace and an off-suit ace losing. The shared winner rule
  grades each answer; it never plays the chosen answer as a fifth card. One fresh
  companion per question covers a missed goal, and decision review shows only the
  original four-card trick. The existing `whist-object` progress key is preserved.
- Shared learning adapter: `src/lessons/whist/learning.ts`. Topics follow worked,
  supported and independent stages, with one fresh reinforcement per missed
  decision (37 base positions and 37 companions across twelve topics, plus one
  mini-hand). The original seven progress keys are unchanged.
  Opening leads and suit returns identify a plan rather than showing fabricated
  responses to a different lead. The old standalone opening-lead controller is
  removed; both Learn entry points now use the same feedback and attempt evidence.
- Numbered mini-hand: **Win and return the suit**, after **Invite a suit**,
  applies third-hand play and a suit return to two live tricks. The learner sees
  the actual trump and first lead, then gets the lead only if their card wins.
  Returning clubs and switching suits can give different winners. The second
  trick offers no advance advice. The recap counts tricks for the partnership;
  credit requires winning the first lead and returning the opening suit, not
  a particular score. Missing that goal offers the same deal again without
  recording scored review evidence or changing a saved match.
- Personalised review: `src/lessons/whist/review.ts` connects every authored topic to
  **Practise what you missed**. The shared planner mixes three to five independent
  questions from completed topics with recorded missed goals. Existing companion
  positions retain their trump context, scoring breakdowns and normal graders;
  worked answers and additional follow-ups are disabled during review. These
  are bounded authored pools, not unlimited new questions. Only a completed
  review updates review evidence: lesson scores, completion, exercise history,
  saved single games/rubbers and other games stay unchanged. An early exit writes
  nothing, and a clean review removes that topic's recommendation.
- Guided hand: `WhistGuidedHand` uses the shared unsaved controller and normal
  session transitions. Public-only coaching explains trump, legality and partnership
  play automatically. A recap shows actual tricks and points above six, including
  the honours-off and single-game/rubber distinction. Replay repeats the same deal;
  exiting never replaces a match save or completes a lesson.
- Intermediate curriculum: `lessons/whist/strategy.ts` and `strategyCourses.ts`
  cover second/last-hand economy, promoted winners, trump control, defensive
  discards and game-score pressure. Lead and second-hand questions choose a
  stated plan without inventing opponents' later plays. Fourth-hand decisions
  use the actual shared winner rule. Score-pressure positions use odd-trick
  arithmetic to show the minimum eventual game score, without settling an
  unfinished hand. Guided lead advice shares the public-card memory helper
  `whistOutsideSuit`; last-hand advice identifies cheaper winning alternatives.
  These are teaching conventions and conditional goals, not optimal-play
  claims or new house rules.
- Club preparation: Game rules names classic partnership Whist explicitly and
  explains what to ask an organiser about trumps, deals, scoring and movement.
  Whist-drive arrangements and Bid/Solo Whist are distinguished from this table,
  not advertised as implemented formats. Scoring copy includes an 8-5 trick
  result scoring 2-0 and how those points accumulate towards a five-point game.
- Common tactical and scoring fixtures: `tests/fixtures/whist-*.json`.
- Domain tests cover golden policy/scoring fixtures, seeded full deals,
  hidden-hand independence, dealer metadata, native-save compatibility and replay.
  Browser tests cover resume, game boundaries, lessons, and responsive layouts.

## Learning-to-play transfer

| Skill | Guided | Independent hand review |
| --- | --- | --- |
| Card economy and partnership | Compare last-seat winning alternatives | Show a cheaper winner, missed immediate trick, or a way to leave partner ahead |
| Promoted cards | Recognise high cards against public card memory | Explain an actual lead of an established card, including possible ruffs |
| Trump control | Count outside trumps before the selected lead | Explain the actual trump lead and whether outside trumps remained |
| Discard planning | Compare a discard of a master with a weaker discard | Identify a preserved or unnecessarily spent resource without claiming it would win later |
| Game pressure | Explain odd tricks and a secured five-point target in the single guided hand | Compare minimum game points using the match score before the deal |

Both modes use `domain/whistDecisionReview.ts`. After a complete hand, reconstruct
each decision from the player's own recorded cards and the preceding trick
history. Do not consult later opponent cards to evaluate a choice or rerun the
opponent policy. The recap selects up to three actual decisions and links to
an existing lesson. Guided retains the concrete fresh-trick link when available.
Independent Play offers **Review your decisions** only on the result screen.
Alternative wins are factual only when the player acts last; leads and discards
are conditional tactical advice. A lost trick alone is not an error. If no
specific comparison exists, the recap explains the actual scoring/trump facts.
No new match save fields, mastery credit or automatic review evidence are added.
Opening a lesson does not modify the saved match; completing the lesson follows
the normal Learn workflow. As with Gin, learning transfer should be assessed
by comparing similar unassisted opportunities before and after instruction,
not by win rate or the number of recap suggestions.

The deal seed and dealer are independent on subsequent hands. Existing native
hand IDs retain dealer information; saves with explicit turned-card metadata
preserve it. Older saves without that card do not invent it from the new shuffle.
Version-1 saves without a session mode resume as a single game. Replaying a hand
does not settle it or rotate the dealer. Continuing settles once and advances
the dealer clockwise, including between rubber games.

Legacy native and current TypeScript shuffles differ. Frozen native-save
snapshots check compatibility without retaining a second engine.

## Independent play progression

The Play tab uses the same three opponent profiles as Hearts. North remains
the player's partner at every level; the two opposing seats use the chosen
policy. Jack leads high and spends strong winners without partner awareness;
Black Lady preserves a partner's winner and prefers cheaper winners; Hard
retains the original public-card-memory and partnership policy. Guided play
uses the original policy. The shuffle, trump, scoring and legal moves do not
depend on difficulty. The profile remains fixed throughout the saved game or
rubber, including replay and the next deal. Old saves default to Hard.

Hand stars are one for finishing, two for at least seven partnership tricks,
and three for at least nine. Taking all thirteen earns a clean sweep. Terminal
game/rubber stars are one for completion, two for victory, and three for a
shutout (no opposing points in a single game; no games lost in a rubber).
These are product feedback goals, not additional Whist scoring rules.

The shared match progression factory keeps independent single-game and rubber
records, with best winning margin in points or games respectively. Records
include completed matches, wins, nine-or-more-trick hands, sweeps and shutouts.
The six challenges use those records and automatically complete at the terminal
result; winning an intermediate game in a rubber does not record a finished
rubber. The stable match identity prevents duplicate rewards after resume.
Guided hands and abandoned matches do not award records or challenges.

The shared card table animates independent card arrivals, highlights the actual
winner and keeps the remaining hand visible but read-only during trick review.
Settings offers separate automatic Whist trick pacing; it defaults off and
never advances guided hands. Whist and Hearts use the same haptic preference
and reviewed-trick feedback adapter. The original policy is tested against
golden cases, and a seeded comparison of 128 common deals per level verifies
relative difficulty against the same player policy, not expert strength.

The November 19 content pass keeps the normal session, opponent policy, save
schema, seven progress keys and shared responsive Learn/Play surfaces unchanged.
It does not reset completed lessons. Use Learn -> Win tricks together -> Try
cards to revisit the new foundation decisions.

Verification for that pass: `task domain:test` (290 passed), `task build`, and
the Whist learning, Play, feature-isolation and native-runtime browser files on
Galaxy S9 / Chromium and iPhone XR / WebKit (38 passed). Screenshots of the new
lesson at 320/360 pixels and the club-format reference were visually inspected.
The native-runtime fixture explicitly supplies disabled billing availability;
it still rejects any Whist gameplay command routed through Tauri. No signed
device build was made for this content pass. The previously prepared Android
bundle `1000011` does not include these later edits; preserve its artifacts rather
than relabelling them as the latest source.

Run `task domain:test`, `task ui:test`, `task build`,
and `task tauri:check`. Browser testing does not replace a signed
device build and physical-device smoke test.

## Rules And Conventions

The repository's starting reference remains David Parlett's *The Penguin Book
of Card Games*. Online cross-checks for this pass:

- [Pagat: Whist](https://www.pagat.com/whist/whist.html), classic deal, exposed
  trump, five-point game, and format distinctions.
- [Brian Furniss: Whist tips](https://www.simonlucasbridgesupplies.co.uk/blog/how-to-play-whist-complete-guide-with-tips-and-tricks/),
  practical partnership conventions. These are guidelines, not legal-play rules.
- [Cavendish: The Laws and Principles of Whist](https://www.gutenberg.org/ebooks/51039),
  historical teaching reference for second-hand play, trump management and
  established suits. Intermediate positions are original and retain our
  honours-off scoring agreement, not the historical game's honours rules.
