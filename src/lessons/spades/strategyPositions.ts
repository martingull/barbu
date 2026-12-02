import type { SpadesTacticPosition } from "./tactics";

export type SpadesStrategyCardTopic = "counting" | "cover-nil" | "attack-nil";

export const spadesStrategyCardPrinciples: Record<SpadesStrategyCardTopic, string> = {
  counting: "Remember which trumps have appeared and which players have shown a void. Infer only what public play establishes.",
  "cover-nil": "Protect an intact partner nil by taking away a dangerous winning card. If someone else already covers it, save your own strength.",
  "attack-nil": "An intact opposing nil is vulnerable when winning a trick. Leave that card ahead when you can afford to lose; secure your own needed books when you cannot."
};

export const spadesStrategyPositions: Record<SpadesStrategyCardTopic, [SpadesTacticPosition[], SpadesTacticPosition[]]> = {
  counting: [[
    { id: "boss", title: "Recognise the remaining trump winner", hand: "JS 6H 8D", broken: true,
      prompt: "You lead. A♠, K♠ and Q♠ have already been played. Neither partner bid nil; you need one book. Choose the certain winner.", good: ["JS"],
      feedback: { JS: "J♠ is now the highest remaining trump. It cannot lose this lead.", "6H": "A heart could still lose. J♠ has become the highest remaining trump.", "8D": "A diamond could still lose. The higher spades are all gone." } },
    { id: "void", title: "Remember partner's void", hand: "5C 7H 8D", broken: true,
      prompt: "You lead. Barbu discarded a diamond on a club lead earlier. Both partners bid positive books. Which suit gives Barbu a chance to trump again?", good: ["5C"],
      feedback: { "5C": "The earlier discard proves Barbu has no clubs. A club lead may let Barbu trump, if he still holds spades. It does not guarantee a book.", "7H": "You do not know that Barbu is void in hearts. Relead the suit where you saw him discard.", "8D": "Discarding a diamond did not prove a diamond void. It proved a club void." } },
    { id: "draw", title: "Draw the last outstanding trump", hand: "AS KS QH", broken: true,
      prompt: "You hold two of the three remaining spades; ten were played. Your side needs a book and no one bid nil. Draw the outstanding trump with a sure winner.", good: ["AS", "KS"],
      feedback: { AS: "A♠ wins and forces the last outstanding spade to be played. K♠ becomes a sure winner too.", KS: "K♠ wins because you hold A♠. The last outstanding spade must follow, leaving your ace available.", QH: "The outstanding trump could cut hearts. Draw it with either top spade first." } }
  ], [
    { id: "boss-again", title: "Find the promoted spade", hand: "10S 4C 7D", broken: true,
      prompt: "A♠, K♠, Q♠ and J♠ are gone. You lead; need a book, with no nil to consider. Which card is certain to win?", good: ["10S"],
      feedback: { "10S": "No higher spade remains, so 10♠ controls the trick.", "4C": "A club is not guaranteed. 10♠ is the new top trump.", "7D": "A diamond is not guaranteed; all higher spades are gone." } },
    { id: "void-again", title: "Use a known short suit", hand: "6D 8H 9C", broken: true,
      prompt: "Barbu played a spade on a diamond lead earlier. You lead, and both partners bid positive books. In which suit might Barbu trump if he has a spade left?", good: ["6D"],
      feedback: { "6D": "Barbu has shown a diamond void. He might still have trump to cut another diamond.", "8H": "There is no evidence that Barbu is void in hearts.", "9C": "There is no evidence that Barbu is void in clubs." } },
    { id: "draw-again", title: "Use the counted trump suit", hand: "KS QS 8C", broken: true,
      prompt: "Ten spades have been played, including A♠. You have two of the last three. You lead and need a book; no nils. Draw the final outside trump.", good: ["KS", "QS"],
      feedback: { KS: "K♠ draws the only spade outside your hand and wins.", QS: "Q♠ cannot be beaten because A♠ is gone and K♠ is yours. It draws the final outside trump.", "8C": "The last outside spade could trump clubs. Draw it with K♠ or Q♠." } }
  ]],
  "cover-nil": [[
    { id: "overtake", title: "Take the trick away from partner", hand: "4H AH 7S", table: "6H QH 9H",
      prompt: "Barbu bid nil and has no books. His Q♥ is winning. You play last; protect his nil.", good: ["AH"],
      feedback: { AH: "A♥ beats Barbu's queen. Your trick protects his chance at +100 for nil.", "4H": "Barbu's Q♥ would win and his nil would fail. Take it away with the ace.", "7S": "You must follow hearts, so the spade is illegal." } },
    { id: "already-covered", title: "Recognise safe cover", hand: "3D KD 8S", table: "AD QD 6D",
      prompt: "Barbu's nil is intact. Left's A♦ already beats Barbu's Q♦. Play last and save your stronger diamond.", good: ["3D"],
      feedback: { "3D": "Left already wins. Your 3♦ keeps K♦ available for later cover.", KD: "K♦ cannot beat A♦ and is unnecessarily spent. Keep it for a later trick.", "8S": "You still have diamonds and must follow suit." } },
    { id: "overtrump", title: "Cover a partner's trump", hand: "9S 2S 4D", table: "AH 7S 3H",
      prompt: "Hearts were led. Barbu's nil is intact, and his 7♠ is winning. You have no hearts. Play last and cover it.", good: ["9S"],
      feedback: { "9S": "9♠ beats Barbu's spade and preserves his nil.", "2S": "2♠ cannot beat 7♠. Barbu would win and lose nil.", "4D": "Discarding leaves Barbu's 7♠ winning. Cover with 9♠." } }
  ], [
    { id: "overtake-again", title: "Cover a dangerous queen", hand: "3C KC 6S", table: "8C QC 5C",
      prompt: "No tricks yet for nil bidder Barbu. Q♣ is winning, and you are last. Protect nil.", good: ["KC"],
      feedback: { KC: "K♣ beats the queen, taking the trick for you instead of Barbu.", "3C": "This leaves Barbu winning, breaking nil.", "6S": "You have clubs and cannot trump." } },
    { id: "already-covered-again", title: "Keep cover for later", hand: "2H QH 5S", table: "8H JH KH",
      prompt: "Right's king already beats nil bidder Barbu's jack. Play last, follow hearts and keep the stronger cover card.", good: ["2H"],
      feedback: { "2H": "The king already protects Barbu's nil. Save Q♥ for another trick.", QH: "Q♥ cannot beat the king. There is no need to spend it now.", "5S": "You must follow hearts." } },
    { id: "overtrump-again", title: "Cover with higher trump", hand: "JS 5S 8H", table: "KD 9S 4D",
      prompt: "Diamonds were led. Nil bidder Barbu has a winning 9♠. You are void in diamonds. Protect the intact nil.", good: ["JS"],
      feedback: { JS: "J♠ wins instead of Barbu, keeping his nil alive.", "5S": "5♠ is too low to cover 9♠.", "8H": "An off-suit discard cannot beat Barbu's trump." } }
  ]],
  "attack-nil": [[
    { id: "duck", title: "Leave the nil bidder winning", hand: "2C AC 5S", table: "6C 8C QC",
      prompt: "Right bid nil and still has no tricks. Both partners on your side bid positive books and have made their target. Right's queen is winning. Play last to break nil.", good: ["2C"],
      feedback: { "2C": "2♣ leaves Right winning, breaking the nil. A♣ would rescue Right by overtaking.", AC: "A♣ wins a bag for your team and saves Right's nil.", "5S": "Clubs were led and you hold clubs." } },
    { id: "discard", title: "Let an opposing nil take the trump trick", hand: "3D KS 8S", table: "AH 4H 9S",
      prompt: "Right bid nil and has no books. You are void in hearts and your side has met its positive bid. Right's 9♠ is winning. Lose without spending trump.", good: ["3D"],
      feedback: { "3D": "Your diamond cannot win, so Right's nil fails. You keep both spades.", KS: "K♠ wins instead, protecting the opposing nil.", "8S": "8♠ loses too, but needlessly spends a trump when an ordinary discard works." } },
    { id: "own-bid", title: "Take the needed book", hand: "2H AH 4S", table: "8H 9H KH",
      prompt: "Right bid nil but already took a book earlier, so nil has failed. Right's K♥ is winning. Your side still needs a book. Play last.", good: ["AH"],
      feedback: { AH: "A♥ wins a book for your positive bid. Right's nil has already failed; letting Right win again would not cause another nil penalty.", "2H": "Ducking adds another failed-nil bag to Right but misses a needed book for your side.", "4S": "You must follow hearts." } }
  ], [
    { id: "duck-again", title: "Avoid rescuing a nil", hand: "3D KD 7S", table: "4D 6D QD",
      prompt: "Your partnership made its positive bid. Right's nil is intact and Q♦ is winning. You play last; break nil.", good: ["3D"],
      feedback: { "3D": "Right takes the book and loses nil.", KD: "The king overtakes Right and keeps the opposing nil intact.", "7S": "Diamonds must be followed." } },
    { id: "discard-again", title: "Keep your trump when nil is exposed", hand: "4C AS 6S", table: "KD 2D 7S",
      prompt: "Right's intact nil is winning with 7♠. You have no diamonds; your positive partnership bid is covered. Break nil and keep your spades.", good: ["4C"],
      feedback: { "4C": "An off-suit discard leaves Right winning and saves your trumps.", AS: "A♠ rescues Right by winning the trick yourself.", "6S": "6♠ also loses but spends trump without benefit." } },
    { id: "own-bid-again", title: "Change plan after nil fails", hand: "3C AC 5S", table: "7C 8C KC",
      prompt: "Right's nil failed earlier. Your positive partnership bid still needs one book. Right is winning with K♣. Take the clear winner.", good: ["AC"],
      feedback: { AC: "A♣ gets a needed book. There is no second nil penalty to earn by ducking now.", "3C": "Right already failed nil. Losing this trick misses a chance to make your own bid.", "5S": "You must follow clubs." } }
  ]]
};
