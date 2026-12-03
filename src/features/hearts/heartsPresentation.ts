import type { Seat, FullHandState, CompletedHandTrick } from "../../domain/types";
import { heartsHandPenaltyTotal, heartsMoonThreatSeat, type HeartsHandResult, type HeartsPassDirection } from "../../domain/heartsSession";
import { heartsGoodHandLimit, type heartsHandPerformance, type heartsMatchPerformance } from "../../domain/heartsAchievements";
import { seatPenaltiesForTricks } from "../../domain/trickTakingScore";
import { scoreSeats, scoreSeatLabel, formatOrdinal, formatPointCount, type RunStanding } from "../../presentation/scorePresentation";
import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
import type { MatchMilestone, OpponentMatchRecord } from "../../domain/matchRecords";
import { normalizeOpponentProfile, type OpponentProfile } from "../../domain/opponentProfiles";
import { opponentMatchReaction } from "../../presentation/opponentReactions";

export function heartsMilestonePresentation(milestone: MatchMilestone, profile: unknown, sharedFirst = false) {
  const name = opponentProfilePresentation(profile).title;
  switch (milestone.kind) {
    case "first-place": return { title: sharedFirst ? "First shared victory" : "First victory", detail: `You finished ${sharedFirst ? "joint first" : "first"} against ${name} for the first time.` };
    case "best-score": return { title: "New personal best", detail: `${formatPointCount(milestone.score)}, down from ${formatPointCount(milestone.previous)} against ${name}.` };
    case "best-stars": return { title: "New best rating", detail: `${milestone.stars} stars, up from ${milestone.previous} against ${name}.` };
  }
}

export function heartsPersonalRecords(record: OpponentMatchRecord) {
  if (!record.matches) return [];
  return [
    { label: "Matches completed", value: record.matches },
    { label: "First places", value: record.wins },
    { label: "Best winning score", value: record.bestWinningScore === null ? "No win yet" : `${record.bestWinningScore} pts` },
    { label: "Clean hands", value: record.highlights.cleanHands ?? 0 },
    { label: "Untouchable hands", value: record.highlights.tricklessHands ?? 0 },
    { label: "Moonshots", value: record.highlights.moonShots ?? 0 },
    { label: "Moon defenses", value: record.highlights.moonDefenses ?? 0 }
  ];
}

export function heartsSeatLabel(seat: Seat, opponent = "Barbu") {
  return seat === "Tutor" ? opponent : scoreSeatLabel(seat);
}

export function heartsPassDirectionLabel(direction: HeartsPassDirection) {
  return direction === "hold" ? "No pass" : `Pass ${direction}`;
}


export function heartsPassTargetLabel(direction: HeartsPassDirection, opponent = "Barbu") {
  if (direction === "right") {
    return "Right";
  }
  if (direction === "across") {
    return opponent;
  }
  return "Left";
}


export function heartsPassReceiveLabel(direction: HeartsPassDirection, opponent = "Barbu") {
  if (direction === "right") {
    return "Left";
  }
  if (direction === "across") {
    return opponent;
  }
  return "Right";
}


export function heartsScorecardStandings(scores: Record<Seat, number>): RunStanding[] {
  const orderedScores = scoreSeats
    .map((seat) => ({ seat, score: scores[seat] }))
    .sort((left, right) => left.score - right.score);
  let previousScore = -1;
  let previousRank = 0;

  return orderedScores.map((standing, index) => {
    const rank = index > 0 && standing.score === previousScore ? previousRank : index + 1;
    previousScore = standing.score;
    previousRank = rank;

    return {
      ...standing,
      rank
    };
  });
}


export function heartsMoonResultText(shooter: Seat, opponent = "Barbu") {
  if (shooter === "You") {
    return "You shot the moon. This hand scores 0 for you and 26 for everyone else.";
  }

  return `${heartsSeatLabel(shooter, opponent)} shot the moon. This hand scores 0 for ${heartsSeatLabel(
    shooter, opponent
  )} and 26 for everyone else.`;
}


export function heartsResultCopy(
  matchComplete: boolean,
  standings: RunStanding[],
  trigger: { seat: Seat; score: number } | undefined,
  moonShooter: Seat | undefined,
  handCount: number,
  handPoints: number,
  opponent = "Barbu"
) {
  const player = standings.find(standing => standing.seat === "You");
  const winner = standings[0];
  const winners = standings.filter(standing => standing.rank === 1);
  const winnerLabel = winners.map(standing => heartsSeatLabel(standing.seat, opponent)).join(" and ");
  const moonText = moonShooter ? heartsMoonResultText(moonShooter, opponent) : "";
  if (!player || !winner) return { heading: "Hearts hand complete", summary: "Low score wins.", winnerLabel };
  if (matchComplete && trigger) {
    const heading = player.rank === 1
      ? winners.length > 1 ? "You tied the match" : "You won Hearts"
      : `You finished ${formatOrdinal(player.rank)}`;
    const resultVerb = winners.length > 1 ? "tie" : winner.seat === "You" ? "win" : "wins";
    const result = `${heartsSeatLabel(trigger.seat, opponent)} reached ${trigger.score} points. ${winnerLabel} ${resultVerb} with ${winner.score}. You finished ${formatOrdinal(player.rank)} after ${handCount} ${handCount === 1 ? "hand" : "hands"}.`;
    return { heading, summary: moonText ? `${moonText} ${result}` : result, winnerLabel };
  }
  const heading = moonShooter
    ? moonShooter === "You" ? "You shot the moon" : `${heartsSeatLabel(moonShooter, opponent)} shot the moon`
    : `Hand ${handCount} complete`;
  const lead = winners.length > 1
    ? `${winnerLabel} share the lead with ${formatPointCount(winner.score)}.`
    : `${winnerLabel} ${winner.seat === "You" ? "lead" : "leads"} with ${formatPointCount(winner.score)}.`;
  const standing = player.rank === 1 ? "" : ` You are ${formatOrdinal(player.rank)} in the match.`;
  return { heading, summary: `${moonText || `You scored ${formatPointCount(handPoints)} this hand.`} ${lead}${standing}`, winnerLabel };
}


export function heartsPlayerHandResult(kind: "best" | "worst", handResults: HeartsHandResult[]) {
  const results = [...handResults];

  if (!results.length) {
    return undefined;
  }

  return results.sort((left, right) => {
    const leftScore = left.seatPenalties.You ?? 0;
    const rightScore = right.seatPenalties.You ?? 0;

    return kind === "best"
      ? leftScore - rightScore || left.handNumber - right.handNumber
      : rightScore - leftScore || left.handNumber - right.handNumber;
  })[0];
}


export function heartsHandResultLabel(result: HeartsHandResult, opponent = "Barbu") {
  const score = result.seatPenalties.You ?? 0;
  const moonText = result.moonShooter
    ? result.moonShooter === "You"
      ? " (shot moon)"
      : ` (${heartsSeatLabel(result.moonShooter, opponent)} shot moon)`
    : "";

  return `Hand ${result.handNumber}: ${score} ${score === 1 ? "point" : "points"}${moonText}`;
}

type HeartsHandReaction = "moon" | "opponentMoon" | "moonDefense" | "clean" | "rough" | "ordinary";
const handReactions: Record<OpponentProfile, Record<HeartsHandReaction, string>> = {
  jack: {
    moon: "All 26! Now that's a hand!",
    opponentMoon: "A moon shot! That turns the whole hand around.",
    moonDefense: "You stopped a possible moon! That penalty was worth taking.",
    clean: "Zero points! Nicely done.",
    rough: "A tough hand. There's another chance in the next deal.",
    ordinary: "Another hand down. Ready for the next one?"
  },
  dame: {
    moon: "All 26 points. Every penalty went your way.",
    opponentMoon: "One player took every point. The moon is always worth watching.",
    moonDefense: "A well-timed penalty can spare you 26. Nicely judged.",
    clean: "No penalties. Quiet hands are often the best ones.",
    rough: "A costly hand. Think about which cards were difficult to shed.",
    ordinary: "The match is still open. Keep an eye on the points."
  },
  barbu: {
    moon: "All 26! That's how you turn the tables.",
    opponentMoon: "A moon shot changes everything. The next deal is ours to play.",
    moonDefense: "You denied the moon. That's a worthy defense.",
    clean: "Not a single penalty. Nicely played!",
    rough: "A rough hand, but the match isn't over.",
    ordinary: "Let's see what the next deal brings."
  }
};

export function heartsTableReaction(matchComplete: boolean, standings: RunStanding[], raw: Record<Seat, number>, profile: unknown = "barbu", moonDefended = false) {
  const player = standings.find(standing => standing.seat === "You");
  if (matchComplete && player) {
    return opponentMatchReaction(profile, player.rank !== 1 ? "loss" : standings.filter(standing => standing.rank === 1).length > 1 ? "tie" : "win");
  }
  const shooter = scoreSeats.find(seat => raw[seat] === heartsHandPenaltyTotal);
  const outcome = shooter === "You" ? "moon" : shooter ? "opponentMoon" : moonDefended ? "moonDefense"
    : raw.You === 0 ? "clean" : raw.You >= 13 ? "rough" : "ordinary";
  return handReactions[normalizeOpponentProfile(profile)][outcome];
}

const heartsHighlightCopy = {
  king: { label: "King of Hearts", description: "Lowest match score" },
  perfect: { label: "Perfect match", description: "Zero match points" },
  untouchable: { label: "Untouchable", description: "No tricks, no points" },
  clean: { label: "Clean hand", description: "No penalty points" },
  moon: { label: "Moonshot", description: "Captured all 26 penalties" },
  defense: { label: "Moon defender", description: "Stopped a possible moon" }
};
const heartsHighlight = (id: keyof typeof heartsHighlightCopy, detail: string) => ({ ...heartsHighlightCopy[id], detail });

export function heartsAchievementPresentation(performance: NonNullable<ReturnType<typeof heartsMatchPerformance>>) {
  const hands = (number: number) => `${number} ${number === 1 ? "hand" : "hands"}`;
  const place = performance.sharedFirst ? "Tied 1st" : formatOrdinal(performance.place);
  return {
    title: "Match achievements",
    score: `${performance.score} pts`,
    stars: performance.stars,
    goals: [
      { label: "Finish the match", detail: hands(performance.handCount), earned: true },
      { label: "Finish in the top two", detail: place, earned: performance.place <= 2 },
      { label: "Finish first", detail: place, earned: performance.firstPlace }
    ],
    highlights: [
      ...(performance.firstPlace ? [heartsHighlight("king", place)] : []),
      ...(performance.score === 0 ? [heartsHighlight("perfect", "0 pts")] : []),
      ...(performance.tricklessHands ? [heartsHighlight("untouchable", hands(performance.tricklessHands))] : []),
      ...(performance.cleanHands ? [heartsHighlight("clean", hands(performance.cleanHands))] : []),
      ...(performance.moonShots ? [heartsHighlight("moon", hands(performance.moonShots))] : []),
      ...(performance.moonDefenses ? [heartsHighlight("defense", hands(performance.moonDefenses))] : [])
    ]
  };
}

export function heartsHandAchievementPresentation(performance: NonNullable<ReturnType<typeof heartsHandPerformance>>) {
  return {
    title: "Hand achievements",
    score: `${performance.score} pts`,
    stars: performance.stars,
    goals: [
      { label: "Finish the hand", detail: "13 played", earned: true },
      { label: `${heartsGoodHandLimit} points or fewer`, detail: `${performance.score} pts`, earned: performance.score <= heartsGoodHandLimit },
      { label: "Score zero points", detail: `${performance.score} pts`, earned: performance.score === 0 }
    ],
    highlights: [
      ...(performance.trickless ? [heartsHighlight("untouchable", "0 tricks")] : []),
      ...(performance.clean ? [heartsHighlight("clean", "0 pts")] : []),
      ...(performance.moon ? [heartsHighlight("moon", "26 taken")] : []),
      ...(performance.moonDefended ? [heartsHighlight("defense", `${performance.score} pts`)] : [])
    ]
  };
}


export function heartsTrickFeedback(trick: CompletedHandTrick, hand: FullHandState) {
  const opponent = opponentProfilePresentation(hand.heartsOpponentProfile).name;
  const winner = trick.winner === "Unknown" ? "The winner" : heartsSeatLabel(trick.winner, opponent);
  const queen = trick.cards.some(({ card }) => card.rank === "Q" && card.suit === "S");
  const result = trick.penalty === 0
    ? `${winner} won the trick. No points.`
    : `${winner} took ${formatPointCount(trick.penalty)}${queen ? ", including the queen of spades" : ""}.`;
  if (hand.status !== "in_progress") return result;
  const next = `${winner} ${trick.winner === "You" ? "lead" : "leads"} next.`;
  const points = seatPenaltiesForTricks(hand.completedTricks);
  const threat = heartsMoonThreatSeat(points);
  // A single early heart is not useful evidence of a moon attempt.
  const moon = threat && points[threat] >= 13
    ? threat === "You"
      ? " You have every penalty so far; taking all 26 would shoot the moon."
      : ` ${heartsSeatLabel(threat, opponent)} has every penalty so far; taking a heart yourself would stop their moon.`
    : "";
  return `${result} ${next}${moon}`;
}
