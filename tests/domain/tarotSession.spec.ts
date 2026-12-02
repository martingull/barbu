import { expect, test } from "@playwright/test";
import { tarotDeck, type TarotCard } from "../../src/domain/tarotDeck";
import { tarotBids, tarotCardHalfPoints, tarotContract, tarotDiscardOptions, tarotHandfulCards, tarotHandfulOptions, tarotLegalCalls, tarotValidDiscard } from "../../src/domain/tarotContracts";
import { createTarotSession, nextTarotSeat, replayTarotDeal, tarotDealFinished, tarotDealLimit, tarotLegalPlays, tarotMatchComplete, tarotPendingHandful, tarotPosition, tarotSeats, transitionTarotSession, type TarotSession } from "../../src/domain/tarotSession";
import { advanceTarotOpponents, chooseTarotCard, tarotBidSuggestion, tarotDiscardSuggestion } from "../../src/domain/tarotPolicy";
import { scoreTarotDeal, tarotCaptureTotals, tarotDealTrickWinner, type TarotTrick } from "../../src/domain/tarotScoring";
import { normalizeTarotSave, restoreTarotSession, saveTarotSession } from "../../src/persistence/tarotSave";
import type { Seat } from "../../src/domain/types";

const deck = tarotDeck();
const card = (id: string) => deck.find(card => card.id === id)!;
const cards = (...ids: string[]) => ids.map(card);
const change = transitionTarotSession;
const at = "2026-12-02T12:00:00Z";
function assertConservation(session: TarotSession) {
  const h = session.hand, all = [...Object.values(h.hands).flat(), ...h.dog, ...h.discard,
    ...h.currentTrick.map(p => p.card), ...h.completedTricks.flatMap(t => t.cards.map(p => p.card))];
  expect(all.length).toBe(78);
  expect(new Set(all.map(card => card.id)).size).toBe(78);
  expect(all.reduce((sum, card) => sum + tarotCardHalfPoints(card), 0)).toBe(182);
  expect(Object.values(session.scores).reduce((sum, score) => sum + score, 0)).toBe(0);
}

function auction(seed: number, bid: typeof tarotBids[number], taker: Seat = "You") {
  let session = createTarotSession(seed, "Left");
  if (session.hand.phase !== "auction") return session;
  for (let i = 0; i < 4; i++) session = change(session, { type: "call", call: session.hand.turn === taker ? bid : "Pass" });
  return session;
}
function finish(session: TarotSession) {
  for (let i = 0; i < 110 && !tarotDealFinished(session.hand); i++) {
    const h = session.hand, view = tarotPosition(h, h.turn);
    if (h.phase === "auction") session = change(session, { type: "call", call: tarotBidSuggestion(view) });
    else if (h.phase === "dog-reveal") session = change(session, { type: "take-dog" });
    else if (h.phase === "discard") session = change(session, { type: "discard", cardIds: tarotDiscardSuggestion(view.hand) });
    else if (h.phase === "slam") session = change(session, { type: "slam", announce: false });
    else if (h.phase === "review") session = change(session, { type: "next-trick" });
    else if (tarotPendingHandful(h)) session = change(session, { type: "handful", size: tarotHandfulOptions(view.hand).at(-1)! });
    else session = change(session, { type: "play-card", cardId: chooseTarotCard(view).id });
    assertConservation(session);
  }
  expect(tarotDealFinished(session.hand)).toBe(true);
  return session;
}

test("deal distribution, clockwise display and anticlockwise bidding are separate; pass advances the dealer", () => {
  expect(tarotSeats.map(nextTarotSeat)).toEqual(["Right", "Tutor", "Left", "You"]);
  let session = createTarotSession(12, "Left");
  expect(session.hand.hands.You).toHaveLength(18);
  expect(Object.values(session.hand.hands).map(h => h.length)).toEqual([18, 18, 18, 18]);
  expect(session.hand.dog).toHaveLength(6);
  assertConservation(session);
  expect(session.hand.turn).toBe("You");
  const original = structuredClone(session);
  for (let i = 0; i < 4; i++) session = change(session, { type: "call", call: "Pass" });
  expect(session.hand.phase).toBe("passed-out");
  expect(session.hand.calls.map(c => c.seat)).toEqual(tarotSeats);
  expect(session.scoredDeals).toBe(0);
  expect(original.hand.calls).toHaveLength(0);
  expect(change(session, { type: "next-deal", seed: 13 }).hand.dealer).toBe("You");
  expect(() => change(session, { type: "next-trick" })).toThrow();
});

test("all bids, chien allocations, forced trump discards and illegal transitions", () => {
  let session = createTarotSession(12, "Left");
  session = change(session, { type: "call", call: "Garde" });
  expect(() => change(session, { type: "call", call: "Prise" })).toThrow();
  expect(() => change(session, { type: "play-card", cardId: session.hand.hands.Right[0].id })).toThrow();
  for (const bid of tarotBids) {
    session = auction(12, bid);
    const originalDog = session.hand.dog.map(card => card.id);
    if (tarotContract(bid).dog === "pick-up") {
      expect(session.hand.phase).toBe("dog-reveal");
      expect(session.hand.revealedDog.map(card => card.id)).toEqual(originalDog);
      session = change(session, { type: "take-dog" });
      expect(session.hand.hands.You).toHaveLength(24);
      expect(session.hand.dog).toHaveLength(0);
      const discard = tarotDiscardSuggestion(session.hand.hands.You);
      expect(tarotValidDiscard(session.hand.hands.You, discard)).toBe(true);
      expect(() => change(session, { type: "discard", cardIds: discard.slice(0, 5) })).toThrow();
      expect(() => change(session, { type: "discard", cardIds: Array(6).fill(discard[0]) })).toThrow();
      session = change(session, { type: "discard", cardIds: discard });
      expect(session.hand.hands.You).toHaveLength(18);
      expect(session.hand.discard).toHaveLength(6);
    } else {
      expect(session.hand.phase).toBe("slam");
      expect(session.hand.revealedDog).toEqual([]);
      expect(session.hand.dog.map(card => card.id)).toEqual(originalDog);
      expect(() => change(session, { type: "take-dog" })).toThrow();
    }
    expect(change(session, { type: "slam", announce: true }).hand.turn).toBe("You");
    const finished = finish(session);
    expect(finished.hand.completedTricks).toHaveLength(18);
    expect(finished.hand.result!.totals.taker.halfPoints + finished.hand.result!.totals.defense.halfPoints).toBe(182);
    expect(finished.hand.result!.totals.taker.bouts + finished.hand.result!.totals.defense.bouts).toBe(3);
    expect(() => change(finished, { type: "next-trick" })).toThrow();
  }
  const exceptional = [...cards("KC", "KD", "KH", "KS", "T1", "T21", "EX", "2D", "3H"), ...Array.from({length:15}, (_,i)=>card(`T${i+2}`))];
  const legal = tarotDiscardSuggestion(exceptional);
  expect(tarotValidDiscard(exceptional, legal)).toBe(true);
  expect(legal).toEqual(expect.arrayContaining(["2D", "3H"]));
  expect(tarotValidDiscard(exceptional, ["T2", "T3", "T4", "T5", "T6", "T7"])).toBe(false);
  expect(tarotDiscardOptions(exceptional, ["T2", "T3", "T4", "T5"]).filter(c => c.kind === "trump").map(c => c.id)).toEqual(["T2", "T3", "T4", "T5"]);
});

test("the Excuse retains ownership with half-point compensation and the leading Excuse can complete a slam", () => {
  const trick: TarotTrick = { cards: [{ seat: "Right", card: card("T4") }, { seat: "Tutor", card: card("KH") },
    { seat: "Left", card: card("2H") }, { seat: "You", card: card("EX") }], winner: "Right" };
  expect(tarotCaptureTotals([trick], "You")).toEqual({ taker: { halfPoints: 8, bouts: 1, tricks: 0 }, defense: { halfPoints: 12, bouts: 0, tricks: 1 } });
  const prior = Array.from({ length: 17 }, () => ({ cards: [], winner: "You" as Seat }));
  const last = [{ seat: "You" as Seat, card: card("EX") }, { seat: "Right" as Seat, card: card("T21") },
    { seat: "Tutor" as Seat, card: card("2C") }, { seat: "Left" as Seat, card: card("3C") }];
  expect(tarotDealTrickWinner(last, prior, "You")?.seat).toBe("You");
  const noSweep = [{ ...prior[0], winner: "Right" as Seat }, ...prior.slice(1)];
  expect(tarotDealTrickWinner(last, noSweep, "You")?.seat).toBe("Right");
  expect(tarotCaptureTotals([...noSweep, { cards: last, winner: "Right" }], "You").defense.bouts).toBe(2);
});

test("handful options and score bonuses use the winning side, not the owner of the announcement", () => {
  const trumps = Array.from({ length: 10 }, (_, i) => card(`T${i + 2}`));
  expect(tarotHandfulOptions(trumps)).toEqual([10]);
  expect(tarotHandfulCards([...trumps, card("EX")], 10).some(c => c.kind === "excuse")).toBe(false);
  expect(tarotHandfulCards([...trumps.slice(0, 9), card("EX")], 10).at(-1)?.id).toBe("EX");
  expect(() => tarotHandfulCards(trumps, 13)).toThrow();
  const aside = deck.slice(0, 6);
  const rest = deck.filter(c => !aside.includes(c) && c.id !== "T1").concat(card("T1"));
  const tricks: TarotTrick[] = Array.from({ length: 18 }, (_, i) => ({
    cards: rest.slice(i * 4, i * 4 + 4).map((card, index) => ({ card, seat: card.id === "EX" ? "Right" : tarotSeats[index] })), winner: "You"
  }));
  // The scoring fixture assumes a taker sweep and an Excuse owned by defense.
  // Put the Excuse before the last trick so its four compensated points remain with defense.
  const exIndex = tricks.findIndex(t => t.cards.some(p => p.card.id === "EX"));
  const exPlay = tricks[exIndex].cards.find(p => p.card.id === "EX")!;
  const old = tricks[0].cards[0];
  tricks[exIndex].cards[tricks[exIndex].cards.indexOf(exPlay)] = old;
  tricks[0].cards[0] = exPlay;
  const result = scoreTarotDeal("Garde", "You", tricks, aside, [{seat:"Right",size:10,cards:trumps}], false);
  expect(result).toMatchObject({won:true,cardPoints:87,bouts:2,target:41,margin:46,petitBonus:10,handfulBonus:20,slamBonus:200,perDefender:382});
  expect(result.awarded.You).toBe(1146);
  expect(scoreTarotDeal("Garde", "You", tricks, aside, [], true).slamBonus).toBe(400);
  const lostLast = [...tricks.slice(0,17), {...tricks[17],winner:"Right" as Seat}];
  expect(scoreTarotDeal("Garde", "You", lostLast, aside, [], true)).toMatchObject({petitBonus:-10,slamBonus:-200});
});

test("deterministic full deals preserve cards, public information, replay and the four-deal match boundary", () => {
  let played = 0, voided = 0;
  for (let seed = 0; seed < 48; seed++) {
    const start = createTarotSession(seed);
    const result = finish(start);
    if (result.hand.result) {
      played++;
      expect(result.hand.completedTricks.every(t => t.cards.length === 4 && t.cards.slice(1).every((p,i) => p.seat === nextTarotSeat(t.cards[i].seat)))).toBe(true);
      expect(restoreTarotSession(normalizeTarotSave(saveTarotSession(result, at))!)).toEqual(result);
      expect(replayTarotDeal(result)).toEqual(start);
    } else voided++;
  }
  expect(played).toBeGreaterThan(20);
  expect(played + voided).toBe(48);
  let match = createTarotSession(12, "Left");
  for (let i=0; i<25 && !tarotMatchComplete(match); i++) {
    match = finish(match);
    if (!tarotMatchComplete(match)) match = change(match, {type:"next-deal",seed:100+i});
  }
  expect(match.scoredDeals).toBe(tarotDealLimit);
  expect(() => change(match,{type:"next-deal",seed:400})).toThrow();
  expect(normalizeTarotSave({...saveTarotSession(match,at),scores:{You:999}})?.scores).toEqual(match.scores);
  expect(normalizeTarotSave({...saveTarotSession(match,at),events:[{type:"play-card",cardId:"EX"}]})).toBeNull();
});

test("opponent advancement stops at public reveal, human decisions and trick review", () => {
  const start = auction(12, "Prise", "Right");
  expect(advanceTarotOpponents(start)).toBe(start);
  const after = advanceTarotOpponents(change(start,{type:"take-dog"}));
  expect(after.hand.turn === "You" || after.hand.phase === "review").toBe(true);
  const view = tarotPosition(after.hand, "Right");
  expect(Object.keys(view)).not.toContain("hands");
  expect(Object.keys(view)).not.toContain("dog");
  expect(Object.keys(view)).not.toContain("discard");
  expect(view.hand).toEqual(after.hand.hands.Right);
  expect(tarotLegalCalls(view.contract?.bid)).toContain("Pass");
});
