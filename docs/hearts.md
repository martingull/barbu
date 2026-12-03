# Hearts Table Baseline

Barbu's Hearts table uses four-player Black Lady with independent seats, not
partnerships. Each player receives 13 cards. Passing rotates left, right,
across, then hold. The holder of 2C opens with that card. Players follow suit
when possible; the highest card of the led suit wins, with no trumps.

The first trick disallows penalty discards when a nonpenalty alternative exists.
Hearts cannot be led until a heart has been played, unless only hearts remain.
An all-heart lead also breaks hearts. Followers must still follow hearts when
able; a player with no hearts may discard another suit. Once hearts are broken,
the next leader may choose any suit, not necessarily hearts.
The queen of spades alone does not break hearts. Each heart scores one penalty
point and the queen of spades scores 13. Taking all 26 scores zero for that
player and 26 for each opponent. After a complete hand, reaching 100 or more
ends the match; the lowest score wins, with joint winners on a tie.

This is the documented 2C-opening product variant, rather than an assertion
that every club uses the same conventions. Bonus jacks, locked danger spades,
alternative moon settlements, and other house rules are not active.

## Computer Play

`HeartsPosition` contains only the acting player's hand, legal cards, and public
trick history. It does not expose other concealed hands or distinguish a human
opponent from a computer opponent. Publicly demonstrated voids and played high
cards inform leads and danger management.

Barbu's policy ducks loaded tricks where possible, disposes of high cards safely in
fourth seat, avoids exposing high spades while the queen is outside its hand,
and discards the queen against any opponent. Passing considers suit length,
unprotected high spades, high hearts, and opportunities to create a void instead
of automatically discarding low hearts.

Moon defense starts when one player has captured all penalties so far, totalling
at least eight points. A computer player pursues its own possible moon only with
at least two controlling hearts or at least 20 captured points. These thresholds
are teaching heuristics, not rules or evidence of expert strength. Authored
passing exercises retain their scenario-specific recommendations.

### Opponent difficulty

Independent Play offers Jack of Clubs (Easy), Black Lady (Medium), and Barbu
(Hard). Jack generally plays low cards and discards high ones; Lady also ducks with the
highest losing card, sheds penalties when void, and uses safe last-seat exits.
Barbu retains the public card-memory, suit-length, queen-risk and moon policy
above. All three computer seats use the selected policy. Deals, legal moves,
scoring, and learning exercises remain unchanged. Difficulty is fixed for the
match and older saves use Barbu. A deterministic comparison against the same
player policy over 64 starting deals checks relative difficulty; this is not
an expert-strength rating or a guarantee for any particular hand.
Live and final score displays identify that match's difficulty without changing
the official penalty totals or star goals.
The main game catalog's Settings menu exposes a persistent device haptics
switch (on by default).
Card selections, accepted passes and plays use brief feedback; clean hands,
moon accomplishments and first-place matches use success feedback. Guided
hands share the setting. Resume, replay, illegal moves, and automatic trick
advance do not vibrate; unsupported hardware is harmless.

## Passing Practice

Pass three contains three full-hand decisions: remove exposed high spades,
preserve low exits, and create a diamond void. Each gives a defensive objective
and explains the selected pass. The low-exits hand also accepts passing the queen
with both diamonds as an alternative to passing the queen and high hearts.
Other legal passes are labelled risky for the exercise's plan, not illegal or
universally wrong. Incoming cards can refill a void or change the hand's risks.
These replace the two legacy exercises that both required QS, KH and AH.

## Guided Learning

The Hearts path includes two mini-hands after **Avoid hearts**:

- **Play your first tricks** highlights the legal clubs on the opening trick,
  then offers a lighter hint about the exposed queen. Finishing earns credit,
  even if the learner takes penalty points.
- **Use a void** starts after the opening trick, with no clubs left to follow.
  Credit requires discarding Q♠ on this club trick, not a zero-point finish.
  Other legal discards play out before the learner can retry the same deal.

Both follow three connected decisions with normal rules and opponent play. Each
shows the actual winner and penalty cards. Neither
activity modifies a saved match or adds review evidence.

Learn offers a separate unsaved guided hand. Before a turn, rule text is separated
from tactical advice. After each trick, the coach identifies the highest card of
the led suit, explains the heart/queen points and names the next leader. Feedback
describes the player's actual card without treating a forced penalty or a clean
win as a tactical error. The final trick remains available in the hand result.
Review facts come from `domain/heartsLearning.ts` using the shared winner and point
rules; display copy stays in `features/hearts/heartsGuidance.ts`.

When the player acts last, a completed guided hand can recommend a targeted
exercise if the player took points but had a legal losing card. Two different
seats must already have taken points so this comparison does not mistake a
possible moon attempt or defense for an avoidance lesson. The guided session
keeps one example from the actual decision, preferring a queen penalty. The recap
links directly to the matching exercise; returning to Learn first shows the same
link during the current table visit. Forced plays and uncertain alternatives use
the usual recap suggestions instead. A zero-penalty result offers independent
play without a lesson recommendation. Shooting the moon still gets its own
explanation and exercise, even if the learner did not win a trick. The guided hand does not change lesson
progress, personalised review evidence, or the saved match.

## Learning-to-play transfer

`domain/heartsDecisionReview.ts` reconstructs the player's remaining post-pass
cards and visible trick prefix from the completed hand. Guided selection and
both result reviews compare legal last-seat choices using the same rules.
The comparison distinguishes taking or avoiding the queen and hearts, sending
different penalty cards away when void, and changing the next leader on a
point-free trick. Ordinary avoidance comparisons require two distinct penalty
collectors before the decision. When an opponent alone has collected points,
the analysis instead identifies an alternative that would stop their possible
moon; it does not assume their intention. Earlier-seat outcomes and forced
plays are not graded by hindsight.

The result highlights one specific comparison and up to two factual recap
tricks, retaining the queen example. Independent Play offers **Review your
decisions** after a hand, using the shared recap and a registered lesson link.
Guided retains its fresh-trick recommendation and in-session Learn link.
Successful zero-point hands do not receive unnecessary remedial lessons; an
opponent's moon still merits explanation. Review neither modifies the saved
match nor adds automatic mastery or review evidence. No new save fields are
needed. Passing advice remains live because completed saves do not record the
pre-pass cards and the exchanged cards; the review does not infer them from
the seed or run the opponents' passing policy again.

Six strategy topics extend the original nine steps: **Shape your passing hand**,
**Manage dangerous spades**, **Save your low exits**, **Remember played cards**,
**Read a moon attempt**, and **Play to the match score**. Each includes a
concept, a worked example, three graded decisions (worked, supported,
independent), and one distinct companion per decision. The same companions
feed **Practise what you missed**. The original progress ids are retained.
Passing decisions complete an explicitly specified three-card plan rather than
claiming a universally optimal pass. Public card-memory situations teach
promoted ranks and known voids, not hidden-hand prediction. Match-score feedback
applies the actual moon settlement once all 26 points are allocated; otherwise
it shows minimum projected totals only in positions where a moon is impossible.
Guided leads identify known master cards from public play; completed-hand
comparisons recommend the relevant new strategy topic. When both alternatives
allocate all points and change whether or how the match ends, the comparison
uses the real match settlement. The existing single fresh-trick route remains.

The extra opening exercise is labelled "Opening trick rules". Its three goals
are following clubs, leaving the next lead to another player, and choosing a legal
non-penalty discard when void. Only the second is a tactical preference. A legal
high club still wins for zero points, even when it misses that exercise's goal.
Per-topic takeaways live in `lessons/hearts/takeaways.ts` and appear in the shared
lesson result. Existing progress and match-save keys are unchanged. Completion
and latest-attempt results do not claim independent mastery.

For the next beginner test, observe without explaining the controls: can the
player find a guided hand, explain the winner and points after a trick, apply the
rule to different cards, and return to their next lesson or saved match? Record
where they hesitate and what they misunderstood. Automated flow tests cannot
establish whether a new player understood the lesson.

## Remaining Strength Gaps

- Match-score-aware decisions, including late-match risk and leader targeting.
- Pass-direction-sensitive planning and memory of cards passed to another seat.
- Stronger inference about unseen cards and lookahead over plausible deals.
- More deliberate moon planning and tactical review by experienced club players.

The rules support a complete local match, but the deterministic opponents should
not yet be described as expert or validated club-strength players.

## Match achievements

Both ordinary and guided hand results show the official penalty score and
one star for completion, two for 1--5 points, or three for zero points
(including shooting the moon). The threshold of five is a product choice
below the ordinary 6.5-point per-seat average; clean tricks are not penalised
in the rating. Independent match results instead award three stars for first,
two for second, and one for third or fourth; tied places use the same rating.

Separate earned highlights recognise Untouchable (no tricks and no points),
Clean hand (zero points without a moon), Moonshot (all 26 penalties captured),
Moon defender (capture a penalty when one opponent has every previously
captured penalty and at least 13), Perfect match (zero match points), and
King of Hearts (first place, including shared first). Moon defense records
the observable prevention of a possible moon, not the opponent's intent.
A trickless hand conceding a moon does not earn successful avoidance credit.
Earlier saved hands without trick counts or defense evidence do not get
inferred highlights. These accomplishments do not alter the official score.
Play records retain the best match stars, completed matches, first places
(including tied first), lowest winning score, and accumulated clean hands,
Untouchable hands, moonshots and moon defenses separately for each opponent.
Only a terminal independent match is recorded. Unfinished or replayed hands
and guided feedback do not count. Legacy saved matches can contribute on
completion, but previous completed matches are not reconstructed. Records
are local to the device. Time spent is deliberately not scored.
The Play tab lists six optional challenges from the existing match records:
complete a Jack match, finish first against Jack, record a clean hand against
Black Lady, finish first against Black Lady, shoot the moon against any
opponent, and finish first against Barbu. All six can be earned out of order;
all opponents remain available. A clean hand or moon counts on match completion,
not in a guided or abandoned hand. A shared first place counts as first.
Nothing needs to be selected or activated; every qualifying result counts.
The result recognises newly completed challenges without creating another
saved progress system or repeating a recovered completion.
The completed-match result celebrates the initial first-place finish (including
shared first), a strictly lower winning score, or an improved best star rating
against that opponent. Recovered matches already recorded in the ledger do not
repeat celebrations. Jack reacts encouragingly, Lady with tactical perspective,
and Barbu competitively; hand reactions use actual penalties and moon defense,
not guesses about player intent. These messages do not change the legal moves,
points, or guided teaching feedback.

## Implementation And Verification

- Shared browser/native gameplay: `src/domain/heartsPolicy.ts`, `src/domain/handEngine.ts`,
  and `src/domain/trickTakingHand.ts` on main; the migration is complete.
- The duplicate Rust full-hand engine and opponent policy have been removed.
- Match progression: `src/domain/heartsSession.ts`; legacy save compatibility:
  `src/persistence/heartsSave.ts`. Replay restarts the actual post-pass deal.
- Practice uses shared TypeScript domain logic and structured content on browser and native builds.
- Shared tactical and passing cases: `tests/fixtures/hearts-*.json`.
- Tactical cases rotate through every seat to catch seat-dependent behavior.
- Domain tests audit 256 complete deals, covering every
  pass direction, legality, trick winners, and conservation of cards and points.
- Existing match tests cover the 100-point boundary, moon scoring, ties, saves,
  and completion announcements.

Legacy native saves use a different shuffle. Frozen native-save snapshots test
continuation and replay without retaining the old Rust engine.
Run `task domain:test`, `task ui:test`,
`task build`, and `task tauri:check`.
Browser coverage does not replace a signed physical-device smoke test.
