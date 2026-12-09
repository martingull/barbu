// Original, short web lessons aligned with the released game references.
export const guides = [
  {
    id: 'hearts', name: 'Hearts', family: 'Penalty avoidance',
    intro: 'Learn Black Lady Hearts: follow suit, avoid penalty cards and keep your score low.',
    facts: [['Players', '4, each playing for themselves'], ['Deck', '52 cards, 13 each'], ['Trump', 'None'], ['Objective', 'Fewest penalty points']],
    sections: [
      ['Deal and pass', 'Deal thirteen cards to each player. Before playing, exchange three cards: left on the first hand, right on the second, across on the third, and keep your hand on the fourth. Repeat this cycle. The holder of 2♣ after passing leads it to the first trick.'],
      ['Play a trick', 'A trick is one card from each player. Follow the suit of the first card if you can. If you cannot, you may play another suit, except that penalty cards are restricted on the opening trick when a safe alternative is available. The highest card of the led suit wins and leads next. Hearts cannot be led until a heart has been discarded on another suit, unless your hand contains only hearts.'],
      ['Count the penalties', 'Every heart captured costs one point; Q♠ costs thirteen. If one player captures all twenty-six points, that player scores zero and the others each score twenty-six (shooting the moon). When a player reaches 100 or more at the end of a hand, the lowest total wins.']
    ],
    decision: { prompt: 'Hearts are already broken. It is your turn to play last. West led 4♣, North played K♣ and East discarded Q♠. Which card avoids the penalty?', table: ['4_of_clubs', 'king_of_clubs', 'queen_of_spades'], choices: [
      ['ace_of_clubs', 'Risky choice. Your ace wins the trick and the queen of spades costs you thirteen points.'],
      ['3_of_clubs', 'Good choice. You follow suit, but North wins with the king and takes the penalty.'],
      ['5_of_hearts', 'Illegal. You still have clubs, so you must follow suit.']
    ]},
    variant: 'Some clubs restrict passing the queen of spades or use a different target. This guide follows Barbu’s Black Lady rules.',
    practice: 'Start with the objective and following suit, then practise passing cards and avoiding the queen of spades.',
    source: ['Pagat: Hearts', 'https://www.pagat.com/reverse/hearts.html']
  },
  {
    id: 'whist', name: 'Whist', family: 'Partnership trick-taking',
    intro: 'Learn classic Whist: win tricks with your partner, use trumps and score the odd tricks.',
    facts: [['Players', '4, two partnerships'], ['Deck', '52 cards, 13 each'], ['Trump', 'Dealer’s last card']],
    sections: [
      ['Deal and choose trumps', 'Partners sit opposite each other. Deal thirteen cards each, turning the dealer’s final card face up to establish trump. The player to the dealer’s left leads first. There is no bidding in classic Whist.'],
      ['Follow suit and win tricks', 'Each player contributes one card in clockwise order. Follow the led suit when possible. When you have none, you may discard or play a trump. The highest trump wins; if no trump was played, the highest card of the led suit wins. The winner leads the next trick.'],
      ['Score as a partnership', 'Your first six tricks are called book. Each trick above six earns one point: eight tricks earn two points. The classic game ends at five points. A rubber is won by the first partnership to win two games. Barbu uses this format without honours or stake settlement.']
    ],
    decision: { prompt: 'Hearts are trump. West led A♣, North played 8♣ and East played K♣. You have no clubs. Which card wins for your partnership?', table: ['ace_of_clubs', '8_of_clubs', 'king_of_clubs'], choices: [
      ['2_of_hearts', 'Good choice. Even the lowest heart beats the ace of clubs because hearts are trump.'],
      ['ace_of_spades', 'Legal, but it does not win. A discard in a non-trump suit cannot beat the led suit.'],
      ['3_of_diamonds', 'Legal, but West wins. This may preserve a trump for later; it does not win this trick.']
    ]},
    variant: 'Whist drives may use scheduled trumps and a fixed number of deals. Ask how your club scores and moves players between tables.',
    practice: 'Try winning tricks together and supporting your partner, followed by a guided hand.',
    source: ['Pagat: Whist', 'https://www.pagat.com/whist/whist.html']
  },
  {
    id: 'spades', name: 'Spades', family: 'Partnership trick-taking',
    intro: 'Learn to bid, follow suit and manage bags in partnership Spades.',
    facts: [['Players', '4, two partnerships'], ['Deck', '52 cards, 13 each'], ['Trump', 'Always spades']],
    sections: [
      ['Bid your likely tricks', 'After seeing your cards, estimate how many tricks you can win. Your positive bid and your partner’s positive bid combine into a team target. A nil bid is an individual promise to win no tricks. Aces, high spades and long suits can help you estimate winners, but no estimate is guaranteed.'],
      ['Play the hand', 'The player to the dealer’s left leads first. Everyone must follow suit when able. Otherwise you may discard or trump with a spade. The highest trump wins, or the highest card of the led suit if no trump appears. You cannot lead a spade until spades have been broken, unless you hold only spades.'],
      ['Score bids, nil and bags', 'Making a positive partnership bid earns ten points per bid trick, plus one per overtrick (bag). Missing the bid loses ten per bid trick. Successful nil earns 100 points; failed nil loses 100. In Barbu’s selected rules, failed-nil tricks count as bags rather than fulfilling the partner’s bid. Ten accumulated bags cost 100 points. The match target is 500.']
    ],
    decision: { prompt: 'Your partnership bid is four tricks and you still need one. West led A♦, North played 4♦ and East played K♦. You have no diamonds. Which card wins this trick?', table: ['ace_of_diamonds', '4_of_diamonds', 'king_of_diamonds'], choices: [
      ['3_of_spades', 'Good choice. Spades are always trump, so your three wins the trick.'],
      ['ace_of_hearts', 'Legal, but it cannot win this trick. West’s diamond ace remains highest.'],
      ['5_of_clubs', 'Legal, but you do not win the trick your team still needs.']
    ]},
    variant: 'Agree on nil, blind nil, bag penalties and the match target before joining a new table.',
    practice: 'Learn bidding, nil protection, legal leads and scoring before trying a partnership match.',
    source: ['Pagat: Spades', 'https://www.pagat.com/auctionwhist/spades.html']
  },
  {
    id: 'bridge', name: 'Bridge', family: 'Contract trick-taking',
    intro: 'Learn Contract Bridge: the auction, declarer, dummy and how a contract is won.',
    facts: [['Players', '4, two partnerships'], ['Deck', '52 cards, 13 each'], ['Target', '6 plus the contract level']],
    sections: [
      ['Bid for a contract', 'The dealer calls first. Players bid in rotation, pass, double or redouble when allowed. A bid names a level and a trump suit or no trump. After a bid and three consecutive passes, the auction ends. Four opening passes mean the hand is passed out. A contract of 3NT requires nine tricks with no trump.'],
      ['Meet declarer and dummy', 'The first player on the winning side to bid the final denomination becomes declarer. The opponent on declarer’s left makes the opening lead. Declarer’s partner then exposes their hand as dummy. Declarer chooses cards for both hands; defenders each play their own cards.'],
      ['Play and score', 'Follow suit if you can. Otherwise discard or, in a suit contract, play a trump. Highest trump wins; without a trump, the highest card of the suit led wins. Winners lead next. Declarer tries to make the contract; defenders try to defeat it. Contract level, denomination, vulnerability and doubles affect duplicate scoring.'],
      ['Choose a bidding agreement', 'Count high-card points (ace 4, king 3, queen 2, jack 1). Barbu teaches Standard American Foundation with five-card majors and a 15–17 balanced 1NT, and Acol Foundation with four-card majors and a 12–14 balanced 1NT. These are beginner agreements, not complete competitive bidding systems.']
    ],
    decision: { prompt: 'You are South, declarer in 3NT. West leads 4♣. North is dummy and holds the cards below. Which card can ensure you win this trick?', table: ['4_of_clubs'], choices: [
      ['ace_of_clubs', 'Good choice. The ace of the led suit is unbeatable in no trump. You direct dummy to play it.'],
      ['5_of_clubs', 'Legal, but not a sure winner: East can play a higher club. There may be tactical reasons to hold up on other hands.'],
      ['ace_of_hearts', 'Illegal. Dummy has clubs and must follow the suit West led.']
    ]},
    variant: 'Ask your club which bidding system and scoring format it uses. Barbu teaches foundations and local duplicate contract scores, not ranked duplicate competition.',
    practice: 'Choose Standard American or Acol, then work through opening bids, dummy play and defense.',
    source: ['Pagat: Contract Bridge', 'https://www.pagat.com/auctionwhist/bridge.html']
  }
];

export const glossary = [
  ['Bags', 'Extra tricks beyond a made positive bid in Spades. Accumulating bags can trigger a penalty.', 'spades'],
  ['Bid', 'A call that estimates tricks or proposes a contract in a bidding game.', 'bridge'],
  ['Book', 'The first six tricks in classic Whist; in Spades, book can also mean a trick.', 'whist'],
  ['Broken suit', 'A suit that was restricted as a lead until someone played it on another suit.', 'hearts'],
  ['Contract', 'The agreed target and trump denomination in Bridge, or the objective governing a Barbu deal.', 'bridge'],
  ['Deadwood', 'Cards in Gin Rummy that do not belong to a meld.', 'gin-rummy'],
  ['Declarer', 'The player who directs both hands of the contracting partnership in Bridge.', 'bridge'],
  ['Discard', 'Play a card outside the led suit when legal, or remove a card from a rummy hand.', 'gin-rummy'],
  ['Dummy', 'Declarer’s partner in Bridge, whose cards are exposed after the opening lead.', 'bridge'],
  ['Follow suit', 'Play a card of the suit that was led, when you hold one.', 'whist'],
  ['Gin', 'End a Gin Rummy hand with all ten cards covered by melds and no deadwood.', 'gin-rummy'],
  ['High-card points', 'A bidding estimate assigning four to an ace, three to a king, two to a queen and one to a jack.', 'bridge'],
  ['Knock', 'End a Gin Rummy hand with deadwood within the permitted limit.', 'gin-rummy'],
  ['Lead', 'The first card played to a trick, which establishes the suit others must follow.', 'whist'],
  ['Meld', 'A valid set or run of cards in a rummy game.', 'gin-rummy'],
  ['Nil', 'An individual Spades bid promising zero tricks.', 'spades'],
  ['No trump', 'A contract in which no suit can defeat the led suit by trumping.', 'bridge'],
  ['Rubber', 'In classic Whist, a contest won by the first partnership to win two games.', 'whist'],
  ['Shoot the moon', 'Capture every penalty point in a Hearts hand.', 'hearts'],
  ['Trick', 'A round of play in which each player contributes one card and one player wins.', 'whist'],
  ['Trump', 'A suit whose cards can win over cards of the led suit when played legally.', 'whist'],
  ['Undercut', 'In Gin Rummy, the opponent of a knocker finishes with equal or lower deadwood after permitted layoffs.', 'gin-rummy'],
  ['Void', 'A hand containing no cards of a particular suit.', 'spades']
];
