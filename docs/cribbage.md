# Cribbage

## Profile

Two-player, six-card Cribbage to 121. The adding-game family follows the
Parlett framework; no edition or page citation has been verified. Rules were
cross-checked against [Pagat's six-card rules](https://www.pagat.com/adders/crib6.html).
The [American Cribbage Congress rules](https://www.cribbage.org/NewSite/rules/)
are a further tournament reference, not a claim of tournament certification.

The seed chooses whether You or Barbu has the first deal; dealer then alternates.
Both discard two to the dealer's crib. The separate starter, heels, pegging,
automatic go/reset, last card, ordered hand/crib counting and immediate finish
at 121 are active. Scores are computed, not declared by the player. No muggins,
five-card game, partnership play or multi-game/skunk settlement is implemented.

## Boundaries

- `domain/cribbage.ts` is the sole adapter to pinned
  `@johnmorrisdotca/toranpu@2.17.0` (MIT, zero transitive dependencies).
  It reuses the library's rules, counting and legal computer moves rather than
  introducing a second scoring implementation. Every counting review stops
  before the next deal becomes playable. The score advances in counting order.
- Computer discard estimates average over unseen starters and approximate the
  crib contribution; pegging values immediate combinations and avoids some
  dangerous counts. Only own cards and public running cards inform choices.
  This is a heuristic opponent, not expert tournament play.
- `persistence/cribbageSave.ts` stores the seed and validated actions, not trusted
  hand snapshots. Restore recomputes legality, scores and current review.
- `features/cribbage` composes the saved-session, Learn, card, feedback and play
  surfaces. Guided deals use separate in-memory state and never overwrite a match.
  `domain/cribbageLearning.ts` uses the normal engine with the shared guided-hand
  controller/navigation. Legal discard/pegging selections explain kept cards,
  possible hand totals across unknown starters, count arithmetic and immediate
  combinations. The public learning projection excludes the opponent hand, crib,
  concealed starter and seed; it does not assume go from concealed cards.
  Actual move reviews pause before opponents advance, separating scored go/last
  card from combinations and from the later hand count. Counting stays in order;
  the guided deal stops at the last count. Replay restores the original deal.
  A short visual recap offers one registered lesson via the shared recommendation
  slot without awarding progress or changing saved games. Independent Play offers
  the same recap at the final counting row and match result, reconstructing the
  current deal from the accepted action log without running the opponent again.
  Comparisons use only decision-time information: the average kept-hand count
  over the 46 possible starters or guaranteed immediate combination points.
  They do not predict the crib, go or later scoring. A game ending at 121 shows
  only the actual counted rows. Copy lives in
  `features/cribbage/cribbageGuidance.ts`, not in the engine.
- Eight topics each have three staged decisions and three distinct bounded
  reinforcements. Scoring examples use the same counter as Play. Discard advice
  is labelled as a heuristic, not the only legal choice.
  The values lesson starts with a self-contained explanation of the deal, crib,
  starter, pegging and counting order. **Keep a stronger hand** and **Choose a
  scoring play** compare alternatives against an explicit goal; equal-scoring
  legal choices are accepted. All six earlier progress keys are unchanged.
- Optional **Practise what you missed** uses the shared review planner and the
  three existing companions per topic through `lessons/cribbage/review.ts`.
  Three to five independent decisions revisit recorded mistakes in completed
  topics, without worked answers or extra follow-ups. The normal counter and
  discard heuristic still supply answers; the points sheet stays available.
  Recaps preserve pegging order, keep the starter separate, and sort hands by
  Cribbage rank. Only a finished review writes review evidence; it does not
  change lesson credit, exercise history or a saved match. Clean results and
  unscored legacy completion flags do not create a review recommendation.
- Learn and each exercise offer a compact points sheet separating pegging,
  hand/crib counting and starter bonuses. Counted hands and cribs show their
  actual fifteens, pairs, repeated runs, flush and nobs points with calculations
  and a total; lesson feedback and decision review use the same presentation data.

## Independent Play Progression

Jack uses simple legal discards and plays, Black Lady maximizes the expected
kept-hand count and immediate pegging points, and Barbu retains the original
crib-aware discard and pegging heuristic. These are heuristic difficulty levels,
not expert ratings. All see only their own hand and public pegging information.
The selected profile is saved for the entire match; legacy saves default to
Barbu. Guided deals retain the original opponent and never record match results.

Deal stars reward completion, outscoring the opponent, and a lead of at least
ten points earned in that deal. Match stars reward completion, reaching 121
first, and winning before the opponent reaches 91. Official scoring is unchanged.
Highlights count actual fifteens and thirty-ones pegged, immediate pegging
combinations worth at least four points, and own hands counted for at least
twelve (excluding the crib). Counting stops at the actual winning row; later
unawarded counts cannot earn highlights. Replay reconstructs evidence from the
accepted actions. Records and challenges update once at the terminal result.
The shared device haptic preference applies to accepted selections/plays and
scoring milestones. Results scroll independently of the fixed playing table.

## Availability And Testing

Cribbage is assigned to the existing Premium entitlement and appears in configured
Premium builds or the development preview. Public builds without billing hide it.
It has not been packaged or uploaded to a store in this change. Browser
development preview: `http://localhost:1420/?preview=cribbage&tab=learn`.
Use `tab=play` to deal immediately. `seed=42` selects a deterministic initial game
when there is no saved match. Do not claim a paid release or native verification.

Run `task domain:test`, `task ui:test`, and `task build`. Domain tests cover
combinations, end conditions, ordered review, replay and lesson answers; browser
tests exercise Learn, independent and guided play on compact phone viewports,
with selected-card/review geometry at 320, 360 and 820 pixels, same-deal replay,
recommendation routing, and saved-game/progress isolation.
`tests/e2e/cribbage-review.spec.ts` also covers mixed reviews, all eight topics,
points-sheet continuity, scoring recaps, abandonment, reload and scoped reset.
