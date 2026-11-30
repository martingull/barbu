import { advanceCribbageOpponent, countCribbagePeg, createCribbageSession, transitionCribbageSession, type CribbageSession } from "./cribbage";

export function createCribbagePegMiniHand() {
  const dealt = advanceCribbageOpponent(createCribbageSession(162));
  return advanceCribbageOpponent(transitionCribbageSession(dealt, { type: "discard", cards: ["6S", "9S"] }));
}

export function playMiniPeg(session: CribbageSession, card: string) {
  if (session.game.toPlay !== session.player) throw Error("Wait for your turn.");
  const run = [...session.game.run.map(p => p.card), card];
  const before = session.game.count;
  const goal = session.game.pegged.some(p => p.seat === session.player) ? 31 : 15;
  const next = transitionCribbageSession(session, { type: "play", card });
  const score = countCribbagePeg(run.slice(0, -1), card);
  return { next, run, before, score, goal, met: score.total === goal };
}
