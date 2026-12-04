# Spades Table Baseline

Four players form fixed partnerships: You (South) and North against East and West.
Use a standard 52-card pack, aces high, with spades always trump. Deal thirteen
cards each clockwise. The first dealer is seed-selected; subsequent dealers
rotate clockwise independently of shuffle or lesson seeds. The seat to dealer's
left opens. Follow suit when able. A void player may discard or trump. Spades
cannot be led before being broken unless the leader holds only spades. Highest
spade wins; otherwise highest card of the led suit wins. The winner leads next.

This is a deliberate partnership baseline informed by
[Pagat's Spades rules](https://www.pagat.com/auctionwhist/spades.html), within
Parlett's Whist-family organization, not a claim that every club uses these rules.
Club players should confirm nil, bags, bidding and match-target conventions.

## Bidding And Scoring

The player sees all thirteen cards before locking their own bid, including nil.
All other seats bid from their own hands using the same deterministic starter
estimate: side-suit aces, protected side-suit kings, high spades and extra spade
length. Nil is considered separately. This is a teaching heuristic, not a
guarantee of tricks. The three automated bids are displayed together rather
than announced through a sequential club auction.

Positive bids combine into a partnership target. Made contracts score ten per
bid book plus one per excess book (a bag); set contracts lose ten per bid book.
Nil scores +100 for no tricks and -100 otherwise, independently of the contract.
Failed-nil tricks do not fulfil the partner's bid. They count as one-point bags
even if the partner is set. Every ten accumulated bags costs 100 points; the
remainder carries forward.

Examples for You and North:

- Bid 3 + 2, win 4 + 2: +50 contract and one bag = +51.
- Bid nil + 4, win 1 + 3: -40 contract, -100 nil and one bag = -139.
- Bid 2 + 2, win 3 + 3 with nine bags carried in: +40 + 2 - 100 = -58;
  one bag carries forward.

Score the entire hand before checking the 500-point target. The higher score
wins; tied scores at or above 500 require another hand. Blind nil, jokers,
deuces-high packs and alternative bag/failed-nil conventions are not included.

## Learning And Computer Play

Fifteen topics have worked/supported/independent decisions and one fresh
companion per missed decision. There are 47 base decisions plus 47 bounded follow-ups,
with three or four decisions per topic,
and the two-trick mini-hand. Foundations ask for the winning seat, partnership
and next leader. Bid questions show thirteen actual cards and use the same
estimate as Play. Scoring questions call the live scorer, including ordinary set
contracts and successful nil with both made and missed partner bids. All six
existing lesson keys remain. New topics use `spades-leading`, `spades-nil` and
`spades-settlement`; no prior learning evidence or match saves are reset.

The six additional topics extend the self-contained path from rules into
club decisions, following the Bridge curriculum's separate skill approach:

- **Judge bidding risk:** recognise unbeatable trump, long low trump, exposed
  kings and useful voids on actual thirteen-card hands. The estimate remains a guide, not an expert bid.
- **Read the total bids:** compare positive partnership targets with thirteen
  books; distinguish guaranteed pressure from possible outcomes.
- **Read the played cards:** recognise a promoted top trump, an observed void,
  and drawing the last outstanding trump. No unplayed opponent cards are assumed.
- **Cover partner's nil:** overtake partner's dangerous winner, retain cover when
  another player already beats it, and overtrump when legally void.
- **Challenge an opponent's nil:** duck or discard to leave an opposing nil ahead;
  change back to making the positive contract once nil has failed.
- **Set or avoid bags:** compare two possible last-book outcomes using
  the live scorer for both partnerships, including when setting the other side is
  worth crossing the ten-bag threshold. These exercises
  optimise the hand's score difference, not an assumed match-winning strategy.

Instructional inspiration: [Spades Tactics and Trickery: Playing](https://www.sharkfeeder.com/spadsbook/playing.html)
separates ordinary contract play from nil, nil cover and bag-avoidance tactics.
[Pagat's partnership profile](https://www.pagat.com/auctionwhist/spades.html)
provides the rules/scoring boundary and records alternate club agreements.
The exercises and wording are original; the new topics do not adopt different
trump ranks, scoring, sequential bidding or signalling conventions. The practice
and review capacities are derived from the registered lesson pools.

The numbered **Save your trump** mini-hand follows the bidding lessons. It starts
after the bids are locked, with North winning and the learner last to play.
Trumping North or letting North win both earn the team a book, but the winner leads
the next trick. Letting North lead keeps the learner's spades available when
East trumps the next diamond lead. Turn two gives no advance advice. The
normal session resolves both tricks. Credit requires letting North win and
then winning with a saved spade. Even two books by a different route do not
demonstrate that tactic. Missing the goal offers the same deal again without
settling the deal, scoring review evidence, or touching a saved match.

Learn also offers **Practise what you missed** for completed topics whose latest
scored attempt missed a goal. The shared review planner selects three to five
independent decisions from the companion pools across all fifteen topics,
mixing weaker topics without showing worked answers or inserting more questions.
These are bounded authored positions, not unlimited generated puzzles. Completing
a review updates only review evidence; lesson scores/completion, exercise history
and saved matches stay unchanged. An abandoned review records nothing. A clean
review removes that topic's recommendation until another lesson attempt needs it.

Lead questions use `legalSpadesCards`, also used by normal hands. They cover
unbroken spades, an earlier trump breaking spades, and holding only spades.
These are hand-only selection questions with no empty board, not completed tricks: no scripted future cards
are displayed or included in review. All legal alternatives are credited when
the prompt asks only for permission, rather than a specific tactical plan.
Nil decisions cover shedding the higher loser, discarding a dangerous ace and
leaving partner's needed winner ahead after personal nil fails. Existing tactical
prompts explicitly state when neither partner bid nil or a protected nil is intact.

Guided hands use the normal session without writing a match save. Public bids
and trick history inform coaching and opponents. Nil-specific ducking, covering
and attacking stop once the nil bidder has won a trick; protecting an intact
partner nil takes priority over avoiding bags. Failed-nil tricks do not advance
the displayed or coached partnership contract. The policy remains a deterministic
heuristic, not an expert solver or a model of every club signalling convention.
Guided recommendations distinguish a personal nil from covering a partner's nil
or attacking an opposing nil after the positive bid was made. They describe the
hand's circumstances, not proof of a player's weakness.

## Learning-to-play transfer

`domain/spadesDecisionReview.ts` reconstructs the original thirteen player cards,
locked bids and each public decision-time position from completed tricks. Both
Guided and independent Play use this analysis without rerunning the opponent
policy or reading hidden hands. Shared scoring supplies bid books, nil winners,
carried bags and penalties for the comparisons.

| Skill | Evidence in a completed hand |
| --- | --- |
| Bidding | Locked bid versus the original-hand estimate, with its component counts and total table bids |
| Nil and cover | A last-seat alternative that keeps or breaks a nil, including competing nil objectives |
| Contract and bags | Compare immediate positive books and bags, excluding failed-nil tricks from bid books |
| Score pressure | Compare a tenth-bag penalty and whether enough tricks remain for the opponents' bid |
| Trump economy | Compare saving a spade while partner wins, cheaper winners, or count outside trumps on a lead |

The recap shows the bid, up to two selected card decisions and actual hand
scoring, with factual trick recaps as a fallback. Alternatives compare only
the same completed last-seat trick; trump leads describe a plan, not a predicted
winner. It does not grade the original bid by its result, assume a lost trick
was wrong, or claim that a favourable immediate result is the best whole-hand
strategy. **Review your decisions** is optional after independent hands.
Guided shows the same recap automatically. Both link to existing lessons or
the trump mini-hand and leave saved matches and learning evidence unchanged
until the learner completes a normal exercise. No new save fields are needed.
As with the other teaching games, actual learning transfer needs learner
testing at comparable decisions before and after instruction.

## Independent Play Progression

Play offers Jack of Clubs (Easy), Black Lady (Medium) and Barbu (Hard).
Both opponents use the chosen difficulty; North remains the player's partner
on the original policy. Jack counts spades and outside aces when bidding and
plays high winners even when a partner is winning. Black Lady uses the existing
positive-bid estimate, avoids nil and plays cheaper winners with partnership
awareness. Hard retains the original nil-aware estimate and card policy,
including contract and bag management. The human's suggested bid, deal, legal
plays and scoring are unchanged. Guided hands retain the original policy.
Seeded comparisons exercise all three levels; they are not expert-strength claims.

Hand ratings award one star for completion, two for making the partnership's
positive bid and all its nils, and three for an exact bid without bags. Failed
nil tricks never count as bid books. Match ratings award one star for completion,
two for winning, and three for winning by at least 100 settled points. Named
highlights, personal records and the automatic challenges use actual settled
results and do not change official scoring. Only completed independent matches
are recorded; guided practice and abandoned matches do not contribute.

The saved match retains its chosen difficulty across hands, resume and replay;
legacy saves default to Hard. The shared settings control haptics and optional
automatic trick advancement. Independent review keeps the remaining cards
visible and highlights the winning card. Guided review remains manual.

## Boundaries And Compatibility

- `spadesBidding.ts`: one estimate shared by Play and bidding exercises.
- `spadesScoring.ts`: contract books, nil, bag penalties and match completion.
- `spadesRules.ts`: shared lead/follow legality and detection of broken spades.
- `trickTakingHand.ts`: shared hand mechanics and policy dispatch.
- `spadesPolicy.ts`: profile-specific card decisions from the acting seat's
  cards, locked bids and public trick history.
- `spadesAchievements.ts`: settled hand and match ratings and completion records.
- `spadesSession.ts`: bid locking, review, settlement and dealer rotation.
- `features/spades`: shared table/learning surfaces and presentation adapters.
- `lessons/spades`: courses, tactical decisions, numeric/foundation questions and
  the adapter to the shared personalised-review flow.

The version-1 save key, stored deals and settled result history remain unchanged.
Loading does not recompute historical totals. Unsettled hands use the corrected
scorer, and continuing settles exactly once. Dealer metadata survives replay;
older hand IDs recover dealer from the first recorded lead. Frozen native
fixtures verify saved history and actual-deal recovery, not permanent parity
with superseded nil tactics. No Rust gameplay implementation is retained.

Run `task domain:test`, focused Spades browser tests and `task build`. Browser
mode uses the same engine as native builds; installation, native integrations
and physical-screen testing still require a device build.
