# Barbu Product Methodology

**Learn here. Play together.** Adopted December 5, 2026.

This is Barbu's product design standard for learning and engagement. It explains
why we build particular experiences and how to decide whether a new game, lesson
or Play feature is good enough. The [feature map](../FEATURES.md) describes
current scope, the [screen plan](../SCREEN_PLAN.md) describes presentation,
and the [game architecture](game-architecture.md) describes implementation.
This document is neither store copy nor a claim of measured learning outcomes.

## 1. Purpose

Prepare people to enjoy traditional card games at a real table. Barbu serves
complete beginners, existing club players refreshing their knowledge, and people
exploring another game. Organisers and teachers should be able to recommend an
individual lesson or guided hand between real sessions.

Our advantage over a video or rulebook is that the learner must make decisions
and experience their consequences. Our advantage over a pure card simulator is
that we explain unfamiliar rules and help a player recognize their own progress.
Neither advantage is established merely by adding more lessons or rewards.

Two equal product goals:

- **Learn confidently:** understand the game, make legal and purposeful choices,
  and become comfortable enough to join an in-person table.
- **Enjoy playing:** choose to return because the decisions, challenges and
  progress are satisfying, including after finishing the learning path.

## 2. The Learning Journey

Teach by doing, with a scaffold that can be removed. Each game is self-contained;
a learner must not need to know Hearts before learning Whist or Spades.

| Stage | Learner's job | Barbu's responsibility |
| --- | --- | --- |
| Orientation | Understand who plays, what the goal is and what to do first. | Introduce the minimum prerequisites; keep Game rules accessible. |
| Worked example | Make a choice with help and see what happens. | Demonstrate one principle on a readable, legal position. |
| Supported decision | Apply the principle to a slightly different position. | Give a short cue, without doing all the reasoning for the learner. |
| Independent decision | Recognize and apply the rule unaided. | Remove advance hints, not the explanation after the answer. |
| Mini-hand | Apply the skill over connected turns. | Use normal game transitions so earlier choices affect later ones. |
| Guided hand | Put the skills together in a complete deal. | Give automatic, timely coaching and a review of meaningful decisions. |
| Independent play | Make their own decisions in a genuine game. | Provide fair opponents, clear results, save/resume and optional review. |
| Revisit | Recall and apply a weak or forgotten skill. | Offer a fresh relevant decision rather than the same answer from memory. |

This is a teaching sequence, not a mandatory route through the interface.
Experienced players can enter any available lesson, Guided or Play. The numbered
path recommends an order; it does not lock the next game or force a beginner
through a reference page before any interaction.

### Lesson Design Rules

1. Name one specific learning objective. Teach the necessary terminology before
   asking about it; allow a short explanation first for prerequisites.
2. Use contrasting positions to isolate the important difference. In Barbu's
   Use trumps, first a small heart beats clubs, then a higher heart is needed to
   beat an existing trump. Both are Hearts Trumps. Do not silently switch to an
   avoidance contract. Broader comparisons belong in explicit strategy lessons.
3. Use the smallest meaningful position. Reduced hands are fine for isolated
   decisions; use realistic full hands when the decision depends on hand shape,
   passing, bidding, melds or planning. All visible cards and turn order must be
   consistent with the named rules profile.
4. Ask a concrete question about a card, bid, meld, discard, winner or score.
   Do not require the learner to infer an unstated objective. A question about
   which move wins is different from which legal move is most economical.
5. Fade guidance as understanding grows. Vary the relevant situation, not just
   the order of answer buttons. Let correct alternatives pass when they satisfy
   the stated goal.
6. Give bounded reinforcement after a missed goal: where supported, one fresh
   companion decision teaches the same idea. Do not loop until the learner
   clicks the intended card, or penalize a forced legal decision.
7. Size the course by what a beginner needs to understand, not a fixed quota of
   three decisions per topic or ten topics per game. Add a foundation or extend
   a topic when a genuine gap is found. Remove redundant questions.

### Feedback Contract

Every decision should answer three questions: **Was it legal? What happened?
What can I learn from it?** Use the shared Good, Risky, Penalty and Illegal
outcomes where applicable, with a reason and factual breakdown.

- A legal winning choice is not necessarily the best tactic; a losing trick is
  not necessarily a mistake. Judge the declared objective, not a generic desire
  to win. In Hearts, zero tricks can be excellent; in Whist it usually is not.
- Explain the actual answer first, then a reasonable alternative and its purpose.
  Show the winning card, points, legal meld, or other result derived from the
  same game rules as Play. Never show a completed result after an illegal move.
- Do not claim certainty about concealed hands or the remainder of a deal.
  A better choice is a recommendation based on the visible information, not a
  guarantee of a better match result. If the situation offered no meaningful
  better choice, do not manufacture a weakness or recommend a remedial lesson.
- Keep explanations brief and direct. Use a stable table, hand and action row;
  feedback may scroll in its reserved space but must not move the cards.

### Learn, Guided and Play

The three main tabs have distinct purposes. Learn is the structured curriculum,
with Game rules, decisions, mini-hands and Practise what you missed. Guided is a
full unsaved deal with the normal engine and coaching shown automatically. Play
is independent saved play with a chosen difficulty. Card Counting is a Learn-only
skill activity; development previews may declare incomplete mode coverage.

An isolated quiz can teach a rule, but a mini-hand teaches how decisions affect
subsequent turns. A guided hand integrates that skill with the rest of the game;
it is not another quiz or a renamed saved match. Help the player move between
these modes, not through duplicate lists of content. After a hand, offer a fresh
deal, replay where appropriate, independent play or a relevant lesson, rather
than forcing the player back to the beginning.

## 3. Engagement and Replayability

Fun is a product outcome, not a count of engagement features. The core game
must have interesting decisions, readable feedback, meaningful stakes and an
appropriate opponent. Rewards should make that experience more visible, not
substitute for it. Use three complementary motivations as design lenses:

| Motivation | What it means for Barbu | Existing implementation |
| --- | --- | --- |
| Competence | I can see that I am becoming a better player. | Short lessons, accurate feedback, guided practice, three stars, score records, victories and skill-specific achievements. |
| Autonomy | I choose what to learn, how hard to play and when to stop. | Open learning paths, independent Play, replay or new deal, three difficulties, saved matches and shared settings. |
| Relatedness | I have a reason to take my knowledge to a real table. | Card-deck coach identity, share/download and club-search routes, organiser teaching pilots. No claim of online multiplayer or human relationships with bots. |

### Make the Game Itself Enjoyable

- **A challenge that fits the player.** Jack of Clubs (Easy), Black Lady
  (Medium) and Barbu (Hard) are recognizable opponent profiles. Difficulty must
  affect legal decision policies, not the deck distribution, official rules or
  access to concealed cards. The selected profile stays fixed for the saved
  match. Be honest about heuristic opponents and the absence of an Elo model.
- **Meaningful choices and consequences.** Prefer a good tactical dilemma, a
  new deal or a close match over a longer explanation or more taps. Preserve the
  uncertainty of real card games instead of making every hand a puzzle with one
  predetermined answer. Independent play should feel like a game, not a lesson.
- **An understandable finish.** Show real hand/match scores first, then stars
  and achievements based on that game's objectives. Rate the result rather
  than speed, volume of taps or merely displaying an animation. Personal records
  compare equivalent rules profiles and difficulties. Good tactical play can
  coexist with a lost deal, so do not equate victory with educational mastery.
- **A reason to return.** Automatic challenges and milestones recognize actual
  settled accomplishments: a first victory, a clean Hearts hand, reaching a
  contract or improving a record. Challenges are available without activation;
  replay, abandoned games and guided practice cannot inflate independent records.
- **Tactile clarity.** Stable cards, clear legal selection, card arrival and
  winner highlights, short character reactions and optional haptics reinforce
  meaningful actions. Respect reduced motion and device settings. Do not let
  decorative animations interrupt turns, hide cards or change the table size.

These foundations are implemented across the ten main games; the shared
[Play progression roadmap](play-progression.md) defines scoring and technical
boundaries. This is not evidence that the games have equally strong opponents
or that every player finds them fun.

### What We Will Not Optimize For

Do not manufacture urgency, punish players for taking a break, require a streak,
use artificial losses to sell access, or add randomness to achievements unrelated
to play. No compulsory usage timers, lives or advertising interruption are part
of the current methodology. A future monetization proposal must preserve the
free learning experience, clear pricing and voluntary play. Sound, daily goals,
spaced review and adaptive difficulty can be evaluated separately; they are not
requirements for a new game and must solve a demonstrated player problem.

## 4. Evidence and Progression

Keep educational evidence distinct from play results:

| Signal | What it establishes | What it does not establish |
| --- | --- | --- |
| Completed lesson | The player reached the end of a topic. | Independent mastery. |
| Decision results and fresh companion answers | How a player did on the presented skill. | Long-term retention or competence in every variant. |
| Completed review | Performance on a small set of independent positions. | Permanent mastery or a validated spaced-repetition schedule. |
| Mini-hand and guided recap | Application and opportunities in the observed deal. | Expert judgement of unseen alternatives. |
| Independent record, challenge and stars | Actual settled game performance at a defined rules profile/difficulty. | Educational credit, rating versus human club players or tournament ranking. |

Practise what you missed currently uses evidence from completed lesson and
review attempts. Hand recaps can point to relevant lessons; a recap or a bad
score alone must not overwrite a lesson result. Keep saved play, unsaved guided
sessions, lesson progress and independent records separate. Persist only accepted
events; retry and resume must not award duplicate credit. Reset lessons should
not reset unrelated held games or match records.

Longer-term retention and adaptive review are opportunities, not existing
mastery capabilities. Before adding them, define what counts as an unaided
successful decision, when to show an unseen related position, and how to measure
retention after a delay. Do not call the current latest-attempt count mastery.

## 5. How We Evaluate Quality

Automated tests establish legality, scoring, feedback, navigation, saving and
layout correctness. They do not establish understanding, enjoyment or retention.
Pair them with observation of actual people who are new to the game.

| Question | Evidence to collect |
| --- | --- |
| Can a beginner start? | Can they complete the first meaningful decision without an explanation from us? Where did they get stuck? |
| Does the lesson teach? | Can they explain why the selected move works, then choose well in a fresh position without the hint? Record rules misunderstandings and confusing wording. |
| Does learning transfer? | Can they use the skill across a mini-hand and a complete guided hand, then recognize it independently? Ask a club teacher to check the rules and assess readiness for a real table. |
| Is Play enjoyable? | Would they voluntarily start another hand? Which difficulty fits? What made them stop? Compare actual challenge, result clarity and time spent waiting with their own account of enjoyment. |
| Do people return? | Use aggregate store retention/active-user data where available; collect voluntary pilot feedback about return visits and playing at a club. Separate acquisition, return rates and actual learning transfer. |

Start with small moderated pilots using a new player and an experienced club
player or teacher; test the same named rules profile. Record which version,
device, game, skill and outcome were observed. Review a lesson in that context
before increasing scope. A few successful pilots are qualitative evidence,
not statistically reliable proof of product-wide learning or retention.

The product runs locally without a gameplay account or analytics server.
These evaluation measures are a research plan, not telemetry we currently
collect. Any future instrumentation needs its own privacy review, clear purpose,
minimal data collection and updated disclosure where required. Do not infer
learners' behaviour from install counts or use outbound marketing as evidence
that a teaching method works.

## 6. Definition of Done

Use this checklist for every new game or substantial curriculum/engagement change:

- [ ] State the exact player problem, named rules profile and intended skill or
  motivation; explain why existing features cannot solve it.
- [ ] Teach from a standalone beginner perspective. Specify concept, example,
  supported/independent practice, relevant mini-hand and full guided transfer.
- [ ] Provide legal, sound and risky alternatives where meaningful; independently
  test the actual consequences and grading using normal domain transitions.
- [ ] Reuse the game registry, table factory, learning flow, review adapter and
  play progression components where applicable. Do not create a separate shell.
- [ ] Preserve existing progress/save keys or document a migration. Keep
  learning, guided and independent match records distinct.
- [ ] Where a game supports Play progression, test distinct fair opponent
  policies, settlement, scoped records, achievements, and automatic challenges.
- [ ] Verify stable and readable layout on narrow phones, larger phones and
  wide/tablet-sized windows. Test actual native integrations on physical devices.
- [ ] Verify the journey from first decision to guided play and independent
  resume; observe at least the affected skill with learners or record that
  human evaluation remains pending before making effectiveness claims.
- [ ] Update the game profile and relevant architectural documentation. Keep
  planned features separate from user-facing rules and store descriptions.

## 7. Evidence and Inspiration

These sources inform design choices; none has directly tested Barbu. Borrow
methods, not competitors' proprietary lessons, characters, artwork or UI.

| Source | Implication for our design |
| --- | --- |
| Renkl et al. (2002), [From Example Study to Problem Solving: Smooth Transitions Help Learning](https://doi.org/10.1080/00220970209599510); Atkinson, Renkl & Merrill (2003), [Transitioning From Studying Examples to Solving Problems](https://doi.org/10.1037/0022-0663.95.4.774) | Gradually remove worked assistance and prompt reasoning. Evidence for near transfer motivates worked, supported and independent decisions; applying it to a full card game still needs testing. |
| Karpicke & Roediger (2008), [The Critical Importance of Retrieval for Learning](https://doi.org/10.1126/science.1152408); Butler (2010), [Repeated Testing Produces Superior Transfer of Learning Relative to Repeated Studying](https://doi.org/10.1037/a0019902) | Actively retrieve a rule or tactic in a new position rather than only rereading it. This supports review and fresh companions, not a claim of proven Barbu retention. |
| Ryan, Rigby & Przybylski (2006), [The Motivational Pull of Video Games: A Self-Determination Theory Approach](https://doi.org/10.1007/s11031-006-9051-8) | Perceived competence, choice and social connection help explain game enjoyment and intentions to return. We use these motivations to judge features, not as a formula that guarantees engagement. |
| [Duolingo's guidance on its chess course](https://blog.duolingo.com/chess-course/) and [chess game review](https://blog.duolingo.com/chess-game-review/) | Short interactive puzzles, an approachable named opponent, sequenced skills and post-play review are useful product patterns. These are descriptions of a product, not independent efficacy research. |
| [Tricky Bridge](https://www.trickybridge.com/) | A bridge-specific example of short beginner modules, characters, challenges and separate robot play. It illustrates how learning can lead to independent play within the same product. |

Prefer Parlett and documented rules sources when deciding game mechanics.
Prefer evidence from learning research and actual player observation when deciding
how to teach them. Competitor feature lists are inspiration, not evidence that
adding every feature will be effective for our audience.
