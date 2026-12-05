import type { CourseContent } from "../courseTypes";
import { spadesDef } from "../../games/spades";
import { spadesStrategyCourses } from "./strategyCourses";
import { spadesBagExamples } from "./interactiveExamples";

const foundationalCourses: CourseContent[] = [
  {
    id: "spades-object",
    game: "spades",
    pathStepId: "spades-object",
    practiceTarget: { kind: "practice", game: "spades", action: "object" },
    contract: "Spades",
    title: "Win your books",
    concept: {
      heading: "Spades is partnership trick-taking with a promised target.",
      body:
        "You and North sit opposite each other, against West and East. Everyone gets 13 cards. Before playing, each player bids how many tricks they expect to win. Add the partners' bids to get their target. The two sides' bids do not have to add up to 13.",
      points: [
        { marker: "Trick", text: "One card from each player makes a trick, also called a book. Follow the suit of the first card when you can." },
        { marker: "Winner", text: "Ace is high. Spades are always trump: the highest spade wins. With no spades played, the highest card of the first suit wins. The winner plays first next." },
        { marker: "Target", text: "Both partners can win tricks toward the same bid. Nil is different: the player who bids zero must not win any tricks." }
      ]
    },
    example: {
      heading: "North wins a club trick for your side.",
      body:
        "West led clubs and North's king is highest. No spade was played. North takes one book for your partnership and leads next. If your side bid five and this is its first bid book, four more are needed.",
      sequence: [
        { label: "Sides", text: "You and North share one score." },
        { label: "Bid", text: "If you bid two and North bids three, your side needs at least five tricks." },
        { label: "Next", text: "North won, so North leads the next trick." }
      ],
      ariaLabel: "Spades object example table",
      tableCards: [
        { seat: "Left", card: { id: "9C", rank: "9", suit: "C", label: "9C" } },
        { seat: "Tutor", card: { id: "KC", rank: "K", suit: "C", label: "KC" } },
        { seat: "Right", card: { id: "4C", rank: "4", suit: "C", label: "4C" } },
        { seat: "You", card: { id: "3C", rank: "3", suit: "C", label: "3C" } }
      ],
      pendingBySeat: {}
    },
    review: {
      heading: "The bid gives every Spades hand its plan.",
      body:
        "You identified who won, which partnership took the book, and who leads next. Use those facts to track the partnership target.",
      points: [
        { marker: "OK", text: "Each trick is one book." },
        { marker: "OK", text: "Partners combine tricks for the side bid." },
        { marker: "OK", text: "Nil means the bidder must avoid every trick." }
      ]
    }
  },
  {
    id: "spades-follow-suit",
    game: "spades",
    pathStepId: "spades-follow-suit",
    practiceTarget: { kind: "practice", game: "spades", action: "follow" },
    contract: "Spades",
    title: "Follow suit first",
    concept: {
      heading: "Spades are trump, but the led suit still controls legal play.",
      body:
        "When a suit is led, you must play that suit if you have it. On a plain-suit lead, a spade is only available when you are void. If spades are led, you must follow spades when possible.",
      points: [
        { marker: "1", text: "Identify the first card led to the trick." },
        { marker: "2", text: "Check whether your hand contains that suit." },
        { marker: "3", text: "Only think about trump after you know you are void." }
      ]
    },
    example: {
      heading: "West leads clubs and you still hold clubs.",
      body:
        "Even with a tempting spade in hand, clubs were led and you can follow clubs. The legal Spades decision starts with the led suit.",
      sequence: [
        { label: "Lead", text: "West plays 10C, so clubs are led." },
        { label: "Then", text: "North follows with 7C." },
        { label: "Your turn", text: "You have clubs, so you must follow clubs." }
      ],
      ariaLabel: "Spades follow suit example table",
      tableCards: [
        { seat: "Left", card: { id: "10C", rank: "10", suit: "C", label: "10C" } },
        { seat: "Tutor", card: { id: "7C", rank: "7", suit: "C", label: "7C" } },
        { seat: "Right", card: { id: "3C", rank: "3", suit: "C", label: "3C" } }
      ],
      pendingBySeat: { You: "follow clubs" }
    },
    review: {
      heading: "Following suit keeps trump honest.",
      body:
        "You practiced checking legality before tactics. That habit prevents illegal spades and makes every later trump decision clearer.",
      points: [
        { marker: "OK", text: "The first card sets the led suit." },
        { marker: "OK", text: "You must follow suit when you can." },
        { marker: "OK", text: "Spades matter after you are void." }
      ]
    }
  },
  {
    id: "spades-trump",
    game: "spades",
    pathStepId: "spades-trump",
    practiceTarget: { kind: "practice", game: "spades", action: "trump" },
    contract: "Spades",
    title: "Spades always trump",
    concept: {
      heading: "A low spade can beat every plain-suit card.",
      body:
        "Spades are fixed trump for the whole hand. When you cannot follow the led suit, a spade can cut the trick and beat all clubs, diamonds, and hearts.",
      points: [
        { marker: "1", text: "Confirm you are void in the led suit." },
        { marker: "2", text: "Ask whether winning this trick helps the bid or protects nil." },
        { marker: "3", text: "Save spades when partner already has the trick under control." }
      ]
    },
    example: {
      heading: "Hearts were led and East is winning with AH.",
      body:
        "You are void in hearts. Playing a spade cuts the trick; discarding a plain suit lets East keep it. The right choice depends on the bid target.",
      sequence: [
        { label: "Lead", text: "West plays 9H and East plays AH." },
        { label: "Void", text: "You have no hearts." },
        { label: "Choice", text: "A spade wins; a plain-suit discard does not." }
      ],
      ariaLabel: "Spades trump example table",
      tableCards: [
        { seat: "Left", card: { id: "9H", rank: "9", suit: "H", label: "9H" } },
        { seat: "Tutor", card: { id: "4H", rank: "4", suit: "H", label: "4H" } },
        { seat: "Right", card: { id: "AH", rank: "A", suit: "H", label: "AH" } }
      ],
      pendingBySeat: { You: "cut or discard" }
    },
    review: {
      heading: "Trump is a tool for the contract, not an automatic play.",
      body:
        "You practiced seeing when a spade changes the winner and when saving it keeps your side flexible for later tricks.",
      points: [
        { marker: "OK", text: "Any spade beats a non-spade." },
        { marker: "OK", text: "You can trump only when you cannot follow suit." },
        { marker: "OK", text: "Spend trump for the bid, partner, or nil defense." }
      ]
    }
  },
  {
    id: "spades-leading", game: "spades", pathStepId: "spades-leading",
    practiceTarget: { kind: "practice", game: "spades", action: "lead" }, contract: "Spades", title: "Lead spades legally",
    concept: {
      heading: "Being trump does not always make spades a legal lead.",
      body: "Before any spade is played, lead another suit if you have one. Playing a spade on another suit's lead breaks spades. After that, a spade lead is permitted.",
      points: [{ marker: "1", text: "Unbroken spades: lead a plain suit while you have one." },
        { marker: "2", text: "Broken spades: any suit may be led." },
        { marker: "3", text: "Only spades left: you may lead one even if none has been played." }]
    },
    example: {
      heading: "An ace of trumps can still be an illegal lead.",
      body: "These are your four remaining cards. No spade has appeared yet, so lead 4♣ or 5♦, not A♠ or Q♠. This decides a legal lead, not how the unknown opposing cards will respond.",
      sequence: [{ label: "Later", text: "Once a spade is used to trump, spade leads become legal. If your whole remaining hand is spades, the exception already permits one." }],
      ariaLabel: "Spades legal lead example hand",
      tableCards: [
        { seat: "You", card: { id: "4C", rank: "4", suit: "C", label: "4C" } },
        { seat: "You", card: { id: "5D", rank: "5", suit: "D", label: "5D" } },
        { seat: "You", card: { id: "QS", rank: "Q", suit: "S", label: "QS" } },
        { seat: "You", card: { id: "AS", rank: "A", suit: "S", label: "AS" } }
      ], pendingBySeat: {}
    },
    review: {
      heading: "Check permission before choosing the tactic.",
      body: "You distinguished unbroken spades, broken spades and an all-spade hand. Several cards can be legal; that does not make every card an equally useful lead.",
      points: [{ marker: "OK", text: "Unbroken spades cannot be led while another suit remains." },
        { marker: "OK", text: "A spade played on a plain-suit trick breaks spades." },
        { marker: "OK", text: "Holding only spades permits a spade lead." }]
    }
  },
  {
    id: "spades-bidding",
    game: "spades",
    pathStepId: "spades-books",
    practiceTarget: { kind: "practice", game: "spades", action: "bid" },
    contract: "Spades",
    title: "Count books",
    concept: {
      heading: "Bid from likely winners, then check whether nil is realistic.",
      body:
        "Estimate from your own cards, then check whether nil (zero tricks) looks realistic. These counts are a starting point, not guaranteed winners.",
      points: [
        { marker: "A", text: "Count one for each ace outside spades." },
        { marker: "K", text: "Count one for each king outside spades if you also hold another card in that suit. The small card can be played first if the ace is led." },
        { marker: "S", text: "Count one each for A♠, K♠ and Q♠. Add one for each spade beyond your first three." }
      ]
    },
    example: {
      heading: "An excerpt: two high spades, an ace and a protected king.",
      body:
        "A♠ and K♠, A♥, and K♦ protected by 8♦ suggest four likely books. Check the rest of your hand for extra spade length and other winners before deciding. This is not a nil shape.",
      sequence: [
        { label: "Sure", text: "Aces usually point to books." },
        { label: "Spades", text: "High spades can win late control." },
        { label: "Nil check", text: "Too many winners means do not bid nil." }
      ],
      ariaLabel: "Spades bidding example table",
      tableCards: [
        { seat: "You", card: { id: "AS", rank: "A", suit: "S", label: "AS" } },
        { seat: "You", card: { id: "KS", rank: "K", suit: "S", label: "KS" } },
        { seat: "You", card: { id: "AH", rank: "A", suit: "H", label: "AH" } },
        { seat: "You", card: { id: "KD", rank: "K", suit: "D", label: "KD" } },
        { seat: "You", card: { id: "8D", rank: "8", suit: "D", label: "8D" } }
      ],
      pendingBySeat: {}
    },
    review: {
      heading: "A practical bid is an estimate, not a promise of perfect control.",
      body:
        "You estimated bids from full thirteen-card hands and considered nil separately. The starter estimate is a practical guideline, not a guaranteed trick count.",
      points: [
        { marker: "OK", text: "Aces and high spades are the first count." },
        { marker: "OK", text: "Protected kings can add books." },
        { marker: "OK", text: "Nil asks whether you can avoid every trick." }
      ]
    }
  },
  {
    id: "spades-nil", game: "spades", pathStepId: "spades-nil",
    practiceTarget: { kind: "practice", game: "spades", action: "nil" }, contract: "Spades", title: "Play nil",
    concept: {
      heading: "Nil means avoiding every trick, not just winning fewer.",
      body: "While your nil is intact, follow suit with a card that loses. When possible, shed the highest card that still loses. When void, discard dangerous plain-suit winners instead of trumping.",
      points: [{ marker: "Duck", text: "Look at every card already played. A high loser may be safer to shed now than later." },
        { marker: "Discard", text: "An off-suit ace cannot win unless it is a trump. Use a safe discard to remove danger." },
        { marker: "Failed", text: "One trick loses the nil bonus. Your later tricks are bags, not books toward partner's positive bid; leave partner's needed winners ahead." }]
    },
    example: {
      heading: "Let the king cover your queen.",
      body: "Your nil is intact and you play last. Clubs were led and East's K♣ is winning. Your Q♣ stays below that king, so you can shed it without taking a trick. Keeping the queen for later could leave you without a safe escape.",
      sequence: [{ label: "Compare", text: "Both 3♣ and Q♣ lose here. Shed Q♣, the higher danger; a spade is illegal while clubs remain." }],
      ariaLabel: "Spades nil example table",
      tableCards: [
        { seat: "Left", card: { id: "9C", rank: "9", suit: "C", label: "9C" } },
        { seat: "Tutor", card: { id: "JC", rank: "J", suit: "C", label: "JC" } },
        { seat: "Right", card: { id: "KC", rank: "K", suit: "C", label: "KC" } },
        { seat: "You", card: { id: "QC", rank: "Q", suit: "C", label: "QC" } }
      ], pendingBySeat: {}
    },
    review: {
      heading: "Protect nil, then adapt if it fails.",
      body: "You ducked, discarded a dangerous ace and changed plans after failure. Partner's contract still matters even after your nil is lost.",
      points: [{ marker: "OK", text: "Follow suit even when playing nil." }, { marker: "OK", text: "Discard dangerous winners when safely void." },
        { marker: "OK", text: "After failure, do not mistake your bags for partner's bid books." }]
    }
  },
  {
    id: "spades-bags",
    game: "spades",
    pathStepId: "spades-bags",
    practiceTarget: { kind: "practice", game: "spades", action: "bags" },
    contract: "Spades",
    title: "Avoid extra bags",
    concept: {
      heading: "Making the bid is good; taking too many extras creates bag pressure.",
      body:
        "Each extra book adds one point and becomes a bag. Ten accumulated bags cost 100 points, so good Spades play knows when to stop winning.",
      points: [
        { marker: "1", text: "Track how many books your side already has." },
        { marker: "2", text: "After making the bid, avoid unnecessary winners." },
        { marker: "3", text: "Protect a partner's intact nil even when you must accept a bag. A failed nil trick is a bag, not a book toward the bid." }
      ]
    },
    example: {
      heading: "The same cards, a different target.",
      body:
        "Compare needing your fifth book with already having five. A winning card may help you make the bid or add an unnecessary bag.",
      sequence: [
        { label: "Target", text: "Bid five, won four. You need another book." },
        { label: "Choice", text: "East is winning with KD. Can you win the needed book?" },
        { label: "Contrast", text: "If you already had five books, an extra one would become a bag." }
      ],
      ariaLabel: "Spades bags example table",
      interactiveSteps: spadesBagExamples(),
      tableCards: [
        { seat: "Left", card: { id: "8D", rank: "8", suit: "D", label: "8D" } },
        { seat: "Tutor", card: { id: "4D", rank: "4", suit: "D", label: "4D" } },
        { seat: "Right", card: { id: "KD", rank: "K", suit: "D", label: "KD" } }
      ],
      pendingBySeat: { You: "Your turn" }
    },
    review: {
      heading: "Bags turn extra tricks into a long-term scoring problem.",
      body:
        "You practiced changing gears after the bid is safe. Strong club players make the contract, then avoid handing themselves future penalties.",
      points: [
        { marker: "OK", text: "Extra books are bags." },
        { marker: "OK", text: "Ten bags trigger a score penalty." },
        { marker: "OK", text: "After the bid, ducking can be the best play." }
      ]
    }
  },
  {
    id: "spades-scoring", game: "spades", pathStepId: "spades-scoring",
    practiceTarget: { kind: "practice", game: "spades", action: "score" }, contract: "Spades", title: "Score a hand",
    concept: {
      heading: "Keep the bid, nil and bags separate.",
      body: "A made contract earns ten points per bid book; a failed contract loses ten per bid book. Bags add one point each, but ten accumulated bags cost 100 points.",
      points: [
        { marker: "Bid", text: "Add partners' positive bids. Only tricks taken by non-nil bidders count toward this target." },
        { marker: "Nil", text: "Nil earns +100 for zero tricks or -100 for any trick. Failed-nil tricks become bags even when partner misses the bid." },
        { marker: "Bags", text: "Add this hand's bags to the carried total. Subtract 100 per ten bags and carry the remainder. Play to 500; a tie at the target continues." }
      ]
    },
    example: {
      heading: "A failed nil cannot rescue partner's contract.",
      body: "You bid nil and take one trick. North bids four but takes only three. The contract loses 40, nil loses 100, and your nil trick adds one bag point: -139 for the hand before any ten-bag penalty.",
      sequence: [{ label: "Separate", text: "North's three books do not meet the bid of four. Your nil trick is a bag, not the fourth bid book." }],
      ariaLabel: "Spades scoring example", tableCards: [], pendingBySeat: {}
    },
    review: {
      heading: "Check each part of the hand score.",
      body: "Score the contract, add bags and nil, then subtract any ten-bag penalty. Nil tricks never fulfil partner's bid.",
      points: [{ marker: "OK", text: "A made bid is ten points per book; a failed bid loses the same amount." },
        { marker: "OK", text: "Nil is scored separately from the contract." }, { marker: "OK", text: "Keep the remaining bags for the next hand." }]
    }
  },
  {
    id: "spades-settlement", game: "spades", pathStepId: "spades-settlement",
    practiceTarget: { kind: "practice", game: "spades", action: "settle" }, contract: "Spades", title: "Nil and set bids",
    concept: {
      heading: "Nil and partner's contract are scored independently.",
      body: "A missed positive bid loses ten points for every book bid, not just the shortfall. A successful nil earns +100 even if partner fails to make the positive bid.",
      points: [{ marker: "Set", text: "Bid five, take four: -50, not -10 and not +40." },
        { marker: "Nil", text: "Take no tricks after bidding nil: +100." },
        { marker: "Together", text: "Add the nil result to the positive contract result, bags and any ten-bag penalty." }]
    },
    example: {
      heading: "Successful nil can accompany a missed contract.",
      body: "You bid nil and take no tricks: +100. North bids four but takes three: -40. Your side scores +60 for the hand, with no bags. If North instead takes exactly four, the total is +140.",
      sequence: [{ label: "Separate", text: "Your nil succeeded in both cases. Partner's book count changes only the contract part." }],
      ariaLabel: "Spades nil and set bid scoring example", tableCards: [], pendingBySeat: {}
    },
    review: {
      heading: "A lost contract does not erase a successful nil.",
      body: "You scored an ordinary set, nil with a made contract, and nil with a set partner. Apply each promise's result separately.",
      points: [{ marker: "OK", text: "A set loses ten per bid book, not per missing trick." },
        { marker: "OK", text: "Nil success earns +100 independently of partner's result." },
        { marker: "OK", text: "Finish scoring the whole hand before checking the match target." }]
    }
  }
];

const bySkill = new Map([...foundationalCourses, ...spadesStrategyCourses].map(course => [course.pathStepId, course]));
export const spadesCourses = spadesDef.learnSteps.filter(step => step.kind !== "mini-hand").map(step => bySkill.get(step.id)!);
