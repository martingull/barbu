# Gin Rummy

## Rules and sources

Gin is the first draw-and-discard table, not a trick-taking variant. Parlett's
family framework is our starting point. We consulted his public
[Gin history](https://www.parlettgames.uk/histocs/ginrummy.html), not a verified
page of The Penguin Book of Card Games. Detailed play and the classic 20/10
scoring profile follow [Pagat](https://www.pagat.com/rummy/ginrummy.html).

Two players receive ten cards from a single standard pack. Non-dealer may take
or pass the opening upcard; dealer may then take or pass it. After two passes,
non-dealer draws stock. Subsequent turns draw one and discard one. A taken
upcard cannot be returned that turn. Aces are low; pictures count ten.

Sets use three or four matching ranks; runs use three or more consecutive
cards of one suit. A card cannot serve two melds. Knock with at most ten
unmatched points after discarding. Defenders can meld and lay off onto the
knocker's exposed melds. Equal or lower defending deadwood undercuts.

Choose the scoring agreement before Learn, guided play or a new game:

| Profile | Gin bonus | Undercut bonus | Box bonus per hand won |
| --- | --- | --- | --- |
| Classic 20/10 (default) | 20 | 10 | 20 |
| American 25/25 | 25 | 25 | 25 |

Pagat documents both bonus agreements in its rules and variations. American
25/25 is a named scoring option, not a claim of universal US club rules or
Gin Rummy Association tournament compliance. Both profiles play to 100 hand
points; there is no separate target setting.

Gin adds the selected bonus to defending deadwood; an undercut adds its bonus
to the deadwood difference; otherwise score only the deadwood difference.
No layoffs against gin. At two stock cards, a non-knocking discard draws the
hand without scoring. Winner deals next; drawn hands retain their dealer.
First to 100 hand points ends the game. Add the selected box bonus per hand
won and a 100 game bonus, doubled if the loser never scored. These end bonuses
do not advance the target. Both profiles keep the same deal and play rules.

## Implementation

- `domain/deck.ts` extracts the existing deterministic shuffle unchanged.
- `domain/rummyMelds.ts` enumerates valid sets/runs. The existing open-source
  [javascript-lp-solver](https://github.com/JWally/jsLPSolver) 1.0.3 (Unlicense)
  solves the non-overlapping maximum-value selection. Defender melds and
  chained layoffs share one optimization; separate greedy choices are unsafe.
- `ginRummySession.ts` owns opening offers, turns, hand scoring, game completion
  and replay. It never imports UI or storage.
- `ginRummyRules.ts` owns validated scoring settings. New-game preferences use
  `barbu.ginSettings.v1`; sessions embed their own scoring profile. Changing preferences
  never changes a saved match, its next deal or replay.
- `ginRummyPolicy.ts` sees its own cards, the upcard, known public pickups,
  stock count, scores and scoring agreement. On independent Play's existing
  status line the player sees Barbu's draw source and discard together; a
  face-up pickup is named, but a stock draw is never identified.
  No hidden opponent hand or stock order is passed to its decision function.
- `ginRummySave.ts` uses the shared save-store factory. Version-1 saves keep
  explicit actions, replayed and validated to rebuild state and score summaries.
  They preserve results across reloads and do not re-run a changed AI policy.
  Missing settings on older saves mean Classic 20/10, target 100; invalid explicit
  settings are rejected rather than silently changing the agreement.
- The feature composes `savedSessionFeature`, `GameLearning`, `TablePlaySurface`
  and `CardChoiceHand`. Learn has fourteen topics (43 authored decisions) and a
  two-turn mini-hand: melds, deadwood, draw choices, a linked turn, knocking, gin,
  layoffs/undercuts, competing melds, possible completions, defensive discards
  winning finishes, knock timing, late-stock play and match-score pressure. Counting and finishing
  topics fade hints across their decisions. Feedback shows melds and the
  unmatched-card total using the same meld engine as Play. Custom decisions
  feed the shared result summary and never modify match saves. Existing topic
  progress remains valid; new topics begin incomplete.

All topics use the shared worked/supported/independent sequence, bounded
reinforcement and read-only decision review. `domain/learningSession.ts` owns
checked-answer locking and progression; game-specific grading stays with Gin.
Every topic reserves the shared guidance area so feedback does not move the
cards or actions. Checked hands are read-only; answer buttons remain visible
with the original selection locked. Longer feedback scrolls within that area.
The separate guided hand reuses the normal session and table with automatic
public-information coaching and a recap of up to three actual decisions.
It preserves the deal on replay and writes neither match saves nor course
completion. See [game architecture](game-architecture.md) for shared contracts.

Browser coverage follows a new player from the first lesson into guidance,
independent Play and a saved-hand reload. It also checks card/action geometry
before and after incorrect answers and reinforcement in every topic, alongside
the existing full-path, knock/gin, settlement and guided-hand checks.

Complete a turn (`gin-turn`) links three decisions: draw, discard, then count
the ten cards kept. Its authored position starts after the opening offers;
`createGinLearningTurn` conserves a full pack, and normal `transitionGinSession`
actions supply the next position. The stock card stays hidden until drawn, and
a taken upcard cannot be immediately discarded. `advanceGinLearningSession`
adapts the shared lesson controller, carrying the actual draw/discard forward,
including after a fresh reinforcement position. Reviews retain only the cards
visible for each decision. Existing six-topic progress and match saves are
unchanged; the new topic begins incomplete.

**Build a run over two turns** is the next numbered lesson, marked **Mini-hand**.
It starts mid-deal with both draw options and runs two live draw/discard turns,
with normal Barbu play between them. On turn one, discarding K♣ or Q♠ can leave
the same deadwood. Keeping Q♠ alongside K♠ creates a possible run when J♠
appears on the next turn. The hint never names a future card. Turn two leaves
the choice to the learner, and each review reports the actual deadwood change
and whether the pair became a run. Credit requires keeping a legal run containing
Q♠ and K♠ after the second discard, not a particular deadwood score or sequence
of discards. Otherwise the learner can retry the same deal. The lesson does not settle a hand, change a
saved match, or write scored review evidence. Its completion is shared by both
scoring profiles.

The settlement topic exposes both ten-card hands after a knock. Its three
decisions select a layoff card, score a lower-deadwood undercut, and score an
equal-deadwood undercut. Three distinct companions reinforce missed decisions.
Answers and score breakdowns call `scoreGinHand`, exactly as Play does; review
preserves both exposed hands. The new `gin-settlement` key does not reset the
five earlier completions or any match save. The American profile uses
`gin-american-settlement` because its scoring answers differ; the new winning
finish and match-pressure topics similarly use profile-specific progress keys.
Other skill keys are shared. Lesson text,
choices, reinforcement and score breakdowns use the selected rules. This teaches
settlement, not optimal knock timing or a prediction from hidden cards.

The intermediate lessons extend this foundation: choose among competing meld
arrangements with the normal meld solver, count unseen completions for two
specific pairs, compare equally costly discards against a known opponent pickup,
and score successful knocks and gin using exposed hands and normal settlement.
The public-information comparisons are constrained decisions, not claims that
one move is universally optimal. Every authored decision has a fresh companion
for reinforcement and review. The strategic distinction between draw, discard
and knock decisions is informed by the original research
[Extracting Learned Discard and Knocking Strategies from a Gin Rummy Bot](https://cdn.aaai.org/ojs/17827/17827-13-21321-1-2-20210518.pdf);
the rules remain those of the selected Pagat scoring profile. Existing progress
and saves are retained.

The finishing strategy lessons distinguish ending a hand from trying for gin
on a hypothetical future draw, identify the highest defending total that can
undercut a particular knock, and teach the two-card stock boundary using the
same exhaustion predicate as Play. Match-score examples use conditional
defending totals after any permitted layoffs and the shared `scoreGinDeadwood`
calculation, not an exposed opponent hand before a knock. They compare the
resulting hand-point score against 100, without including the end bonuses.
The final match decision asks how to avoid an immediate game-ending undercut
on one's own knock, while acknowledging that waiting could still lose.
The American agreement has separate match-pressure progress because the
undercut and gin bonuses change the answers. Guided play also explains the
undercut threshold for the selected discard and the last-stock consequence.
The lessons do not assert that knocking or waiting is always optimal.

## Learning-to-play transfer

| Skill | Guided hand | Independent hand / review |
| --- | --- | --- |
| Sets, runs and deadwood | Explain the chosen discard, retained melds and a lower-deadwood alternative | Same meld solver and legal choices; recap compares actual discard with alternatives |
| Draw and discard | Compare the visible upcard before drawing; acknowledge stock uncertainty | Unassisted draw; recap reconstructs the visible upcard and the actual draw |
| Competing melds and connections | Explain changed melds and nearby cards; the two-turn mini-hand practises preserving a pair | Free choice of discard; no claim of exhaustive future-draw counting |
| Defensive discard | Compare equally costly discards with fewer links to known pickups | Public opponent pickups; recap describes a possible safer alternative, not a guaranteed safe discard |
| Knock, gin, layoffs and stock | Explain legal finishing options, undercut threshold and final stock rule | Actual settlement and recap of the finishing decision |
| Match score | One-hand guidance cannot demonstrate the race to 100 | Live match score; review identifies a potential game-ending undercut using the score and agreement at the decision |

The hand recap prioritizes a relevant alternative, an example of keeping melds
or a useful draw, and the final decision, in chronological order. When score
pressure is relevant it can replace the positive example. The same capture
function serves both modes and receives only the visible decision-time
observation and the player's own cards after acting. Independent Play exposes
an optional **Review your decisions** button only after a hand ends. It
reconstructs the completed hand from the existing action log using normal
transitions, not a freshly generated opponent policy; opening the review writes
no additional save fields or learning evidence. The recommendation uses an existing lesson
and can be opened without changing the saved match. If the currently selected
scoring agreement differs from the saved match, the review retains the match's
agreement and does not silently switch the learning preference.

This audit verifies opportunities to apply skills, not measured improvement.
For a learner pilot, observe a first independent hand, complete the relevant
lesson and a guided hand, then play another independent hand without hints.
Compare similar decision opportunities (such as a useful upcard, equally costly
defensive discards, or a legal knock), rather than win rate or total points.
Record whether learners can explain their choices; different deals offer
different opportunities. Automatic mastery credit or long-term transfer
measurement is deliberately not inferred from these recaps.

## Independent play progression

The shared Play picker offers Jack of Clubs (Easy), Black Lady (Medium) and
Barbu (Hard). Jack discards high unmatched cards and takes an upcard when it
forms a new meld and reduces deadwood. Black Lady compares possible discards
for immediate deadwood reduction. Both knock at the normal legal threshold.
Hard retains the existing connection-aware, defensive discard and contextual
knock policy described below. Guided and legacy saves retain that original
policy. All levels use the same legal turns, deck, settlement and scoring
agreements. A seeded comparison across 128 common deals per agreement checks
relative difficulty against the same player policy, not expert strength.

Hand stars reward completion, a hand win, and a gin or undercut win. Game
stars reward completion, victory, and a victory by at least 50 hand points
(before final bonuses). A shutout is a separate accomplishment. The displayed
final score still includes the selected agreement's normal bonuses.
Achievements count actual successful knocks, gins and undercuts; the counters
are reconstructed by replaying the existing action log, not separately saved.

Classic and American have distinct personal records and challenge completion
scopes. The new version-1 save metadata contains a stable match identity and
the opponent profile; missing profile means Hard. Changing the preferences
affects a new game only. Records are awarded once when the game finishes,
never from a guided or abandoned hand. The completed result remains available
after reload, including decision review; independent replay is disabled once
the match has been recorded. Unfinished games retain the existing hand replay
behaviour and reconstruct the actual deal.

The shared device haptic preference covers accepted selections, draws, passes
and discards in Guided and Play. The exposed upcard has a short arrival animation
which respects reduced motion. There is no trick winner or automatic trick
advance setting for Gin; the draw/discard turn remains unchanged.

## Deliberate boundaries

This is a local classic-Gin table, not certified tournament play. Meld declarations
and defensive layoffs are automatically optimized; players cannot choose a
different equally good declaration to restrict layoffs. The Hard AI
reduces deadwood, preserves nearby cards and avoids feeding known pickups. It
usually knocks promptly in Classic. It becomes more cautious if an undercut
bonus alone would give the opponent the match. With American scoring it also
tightens its knock threshold as the stock shrinks, since an undercut costs
25 points rather than 10. Gin is never delayed. This is a timing heuristic,
not a change to the player's legal knock limit or expert probabilistic search.
Oklahoma Gin, Big Gin, Hollywood scoring, multiplayer, gambling
and tournament settlement are not implemented. Final points are informational;
there are no wagers. Physical iOS/Android checks are required before release.
