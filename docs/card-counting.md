# Card Counting I

Card Counting has its own free home tab beside Learn a game. It teaches players
to remember publicly played cards and use that information at a trick-taking
table. It is not a separate competitive game or casino counting system.
No other Barbu course is required. Follow the [product methodology](product-methodology.md)
and the [shared architecture](game-architecture.md#shared-learning-formats).

## Learning Journey

Open Card Counting from the home tabs. The shared activity menu leads with
the Read the table, Who's out?, Count trumps, Cash your winner and Dodge the points challenges.
Each shows its personal best (and the difficulty where applicable), or the
number of rounds for a new player. Next are four
13-trick practice hands, followed by six techniques at the bottom. The full hands use the deck art
to identify what the player will track. Each short
technique contains a worked, supported and
independent observation/recall position; a missed independent decision offers
one different reinforcement position. Earlier observed groups are hidden before
the next group or question. Known cards in the player's hand remain visible.

Card Counting uses the shared **Settings > Haptic feedback** switch. Supported
devices give feedback for legal selections, played cards and checked answers.
Watching, advancing and replaying the evidence do not trigger haptics.

| Technique | Objective |
| --- | --- |
| Count one suit | Keep a running tally across groups, rather than remembering every card. |
| Count what's left | Subtract played cards and known own cards from thirteen in a standard deck. |
| Track a danger card | Establish whether the queen of spades has already appeared. |
| Highest card left | Eliminate played high ranks to identify the highest unplayed card. |
| Spot a void | Infer a player has no cards left in the led suit when they legally play another suit. |
| Find a safe lead | Decide whether a lead is guaranteed to win a trick in a no-trump position. |

The observation groups in the short techniques and Count trumps are not a simulated
deal; only a position explicitly showing an off-suit clue represents a legal
trick. Questions use the standard 52-card deck. The no-trump example must not
be generalized to trump contracts, where a lower card of another suit can win.

## Applying the Skill

Read the table is a five-decision memory minigame. It shows one to three legal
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

Who's out? uses the same five-round format for a different decision. After
watching one to three legal tricks, identify the opponent whose off-suit
discard showed they ran out of the named suit. Longer observations can show
several different players unable to follow different suits. The question asks
for the demonstrated player, not a guess about another player's unseen hand.
Feedback brings back the relevant trick and highlights the discard. Each
challenge keeps its own best score and perfect rounds per level on the device.
Unfinished runs are not saved. None of the challenges needs a subscription or an
online ranking.

Count trumps uses the same five rounds, stars and difficulty progression. Count
the designated suit across one, two or three groups of four cards. Jack always
uses hearts; Black Lady and Barbu can change suits between rounds. Each group
replaces the previous one, and the cards are hidden before the answer is chosen.
Feedback lets the player replay each group on the same table with its trumps
highlighted and a running total, including groups that add zero. A missed
answer that matches an earlier subtotal is identified without guessing why
the player missed it. The next round remains available throughout the replay.
The groups are not legal tricks or a full deal. This replaces the old warm-up.

Cash your winner presents five short Whist endings. In the
promotion round, lead the higher card to force out the blocker and establish the
lower one. In the ruff round, win the led trick with a low trump, then use the
ace to draw West's last outside trump before cashing the side winner. Both rounds
play out with standard follow-suit and trump rules and award one point for taking
every trick as South. The sweep judgment asks whether the known cards force the
two outside trumps to be split; review shows a legal two-trick line or a
counterexample. In the recall round, watch two legal tricks without a recap
between them. The cards are hidden before the choice: is the lead safe, is a
higher card still out, or can a trump still beat it? Review can replay both
tricks and highlights the threats that fell. In the final round, lead a low trump
to North so your partner can cash an established winner. Let that winner stand
and save your ace for the last trick. Either partner can win each trick.
New runs vary suits, ranks and clues. Only the local best is saved; the five-round
format keeps its record separate from earlier scores. No timer, levels or saved hands.

Dodge the points uses five late-hand positions under Black Lady rules,
with no trumps. Watch two legal tricks, then pick a lead or identify who showed
a void. Lead low if the queen can still cost you points, recognise that a player
out of spades can discard a heart even after the queen has gone, and shed a high
club once the last point card is gone. Next, compare two winning aces when one
lead allows a discard. The final round asks whether taking the last heart
stops East from shooting the moon, based on who took the previous point.
Which penalties appear and which seat shows a void vary by run. Both tricks are
available for replay after every answer, and the final round also replays your
card choice. The five-round personal best is kept separately from the old
three-round score; neither is a Hearts match save.

Play a full hand names each exercise by the game and what the player tracks.
The two Whist exercises sit together: Track a winner follows one suit from
the opening hand, while Trumps and voids uses several kinds of table evidence.
These hands use the existing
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

Whist: Track a winner uses three checkpoints: notice whether a high card has
been played, identify the highest card left in the focus suit (including cards
still in South's hand), then decide whether a higher card of the same suit can
beat a card South holds. If South is out of the focus suit, the last question
uses another held card. Feedback shows played high cards and distinguishes a
top card from a safe lead when trumps are still unaccounted for. Missed checks
offer a link to Highest card left. No checkpoint alters the deal or scoring.

In Whist: Trumps and voids, the first checkpoint with an eligible opponent void
in a non-trump suit pairs recall with a lead decision. The player first identifies
who showed out, then uses the known void and trump evidence to decide whether
that opponent could trump a high lead. It is a hypothetical lead, so it does not
change the deal. Only the recall counts toward the three memory checks. The result
recaps the application and links to Spot a void when the recall was missed.

## Implementation and Acceptance

- `games/cardCounting.ts` registers fifteen unique activities in the shared
  Learn-only menu. There is no synthetic Play tab or compulsory progress path.
- `domain/cardCountingQuestions.ts` derives counts, highest ranks and void
  evidence from played cards and known own cards, never opponent hands.
- `domain/cardCountingSession.ts` gates observation, answers and review and
  keeps temporary answer snapshots. It reuses the existing hand engine.
- `domain/cardMemoryChallenge.ts` owns the three general memory challenges, shared
  challenge flow and scoring. Who's out? reuses the public void inference from
  `cardCountingQuestions.ts`. The records adapter keeps a separate key for
  each challenge. The Whist and Hearts challenges also keep separate records.
- `lessons/card-counting/skills.ts` provides the authored technique positions;
  `MemorySkill` reuses `learningSession`, `MemoryPrompt`, `TablePlaySurface`
  and the shared decision result/review components. Full memory hands reuse
  the normal card table and feedback regions. No gameplay logic goes in Svelte.
- `tests/domain/cardCounting*.spec.ts` verifies grading, evidence, checkpoint
  gating, bounded reinforcement, replay and settlement. Browser tests check
  all fifteen activities, narrow and wide layouts, hidden cards and recap.

These checks establish functional quality, not long-term memory improvement.
The short technique positions are authored; the full-hand and challenge exercises
vary by seed. There is no persistent mastery level or spaced repetition yet;
the challenge records measure scores within the game, not general memory ability.
Physical-device and learner transfer evaluation remain release/future work.
