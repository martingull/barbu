# Card Counting I

Card Counting is a free, Learn-only skill activity for traditional trick-taking
games. It teaches remembering publicly played cards and using that information
at a real table; it is not a separate competitive game or casino counting system.
No other Barbu course is required. Follow the [product methodology](product-methodology.md)
and the [shared architecture](game-architecture.md#shared-learning-formats).

## Learning Journey

The shared activity menu starts with two repeatable challenges, Read the Table
and Who's Out?, then offers six techniques, a longer warm-up and four practice
hands. Each short technique contains a worked, supported and
independent observation/recall position; a missed independent decision offers
one different reinforcement position. Earlier observed groups are hidden before
the next group or question. Known cards in the player's hand remain visible.

| Technique | Objective |
| --- | --- |
| Count one suit | Keep a running tally across groups, rather than remembering every card. |
| Count cards outside your hand | Subtract played cards and known own cards from thirteen in a standard deck. |
| Remember a danger card | Establish whether the queen of spades has already appeared. |
| Find the highest remaining card | Eliminate played high ranks to identify the highest unplayed card. |
| Identify voids | Infer a player has no cards left in the led suit when they legally play another suit. |
| Use your memory | Decide whether a lead is guaranteed to win a trick in a no-trump position. |

The observation groups in the short techniques and warm-up are not a simulated
deal; only a position explicitly showing an off-suit clue represents a legal
trick. Questions use the standard 52-card deck. The no-trump example must not
be generalized to trump contracts, where a lower card of another suit can win.

## Applying the Skill

Read the Table is a five-decision memory minigame. It shows one to three legal
no-trump tricks from a generated position, one at a time, then hides them.
Choose which of two possible South leads is guaranteed to win: all higher
cards in its suit have been played. The other lead could lose to an unseen
higher card, not necessarily to a particular opponent. There is no timer and
no claim to simulate the rest of the hand. Feedback highlights the higher cards
already out and names the unplayed card that can beat the other lead. Jack shows
one trick with two suits: the safe lead can be in either the led or the discarded
suit. Black Lady and Barbu use longer observations and a wider range of ranks.
Each fresh session has five seeded positions. Results offer another run to beat
the player's best, or the next difficulty after a perfect score when one is
available.

Who's Out? uses the same five-round format for a different decision. After
watching one to three legal tricks, identify the opponent whose off-suit
discard showed they ran out of the named suit. Longer observations can show
several different players unable to follow different suits. The question asks
for the demonstrated player, not a guess about another player's unseen hand.
Feedback brings back the relevant trick and highlights the discard. Each
challenge keeps its own best score and perfect rounds per level on the device.
Unfinished rounds are not saved. Neither challenge needs a subscription or an
online ranking.

Count trumps displays thirteen groups of four cards; three segment questions
test the number and identity of hearts. The full memory hands use the existing
TypeScript Hearts, Whist and No Queens engines. They are unsaved single deals,
not matches: Hearts starts with an already prepared hand, without passing;
Whist uses the normal turned trump and North partnership; No Queens uses the
Barbu training contract (six penalty points per queen).

Every full-hand memory checkpoint first displays all four completed trick
cards, then hides the table only when the learner chooses Answer memory.
Hearts and No Queens omit the running aggregate penalty totals because those
can reveal the count; final settlement still shows the correct game score.
Feedback always explains the actual answer. In Whist, boss-card reviews show
the relevant played suit and its highest unplayed rank; void reviews show
the observed tricks that prove the accepted seats were unable to follow.
Every demonstrated correct seat is accepted. Results retain three checked
answers and their visible evidence in memory so Review decisions is useful.
Replay resets the checks on the original deal; Next hand starts a new seed.

## Implementation and Acceptance

- `games/cardCounting.ts` registers thirteen unique activities in the shared
  Learn-only menu. There is no synthetic Play tab or compulsory progress path.
- `domain/cardCountingQuestions.ts` derives counts, highest ranks and void
  evidence from played cards and known own cards, never opponent hands.
- `domain/cardCountingSession.ts` gates observation, answers and review and
  keeps temporary answer snapshots. It reuses the existing hand engine.
- `domain/cardMemoryChallenge.ts` owns the two generated positions, shared
  challenge flow and scoring. Who's Out? reuses the public void inference from
  `cardCountingQuestions.ts`. The records adapter keeps the original Read the
  Table key and gives Who's Out? a separate key.
- `lessons/card-counting/skills.ts` provides the authored technique positions;
  `MemorySkill` reuses `learningSession`, `MemoryPrompt`, `TablePlaySurface`
  and the shared decision result/review components. Full memory hands reuse
  the normal card table and feedback regions. No gameplay logic goes in Svelte.
- `tests/domain/cardCounting*.spec.ts` verifies grading, evidence, checkpoint
  gating, bounded reinforcement, replay and settlement. Browser tests check
  the thirteen activities, narrow and wide layouts, hidden cards and recap.

These checks establish functional quality, not long-term memory improvement.
The short technique positions are authored; the full-hand and warm-up exercises
vary by seed. There is no persistent mastery level or spaced repetition yet;
the challenge records measure scores within the game, not general memory ability.
Physical-device and learner transfer evaluation remain release/future work.
