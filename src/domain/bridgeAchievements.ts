import type { BridgeSession } from "./bridgeSession";
import { bridgeSessionSettlement } from "./bridgeSession";
import { normalizeOpponentProfile } from "./opponentProfiles";
import type { CompletedMatchRecord } from "./matchRecords";
import { bridgeContractTrickPoints } from "./bridgeScoring";

// A local board rating describes the target, not a comparison against other tables.
export function bridgeBoardPerformance(session: BridgeSession) {
  const { result } = bridgeSessionSettlement(session);
  const contract = session.fullHand.bridgeContract;
  if (!result || !contract || result.tricks + result.defenders !== 13) return null;
  const declaring = result.declarerSide === "NS";
  const margin = declaring ? result.tricks - result.target : result.target - 1 - result.tricks;
  const success = declaring ? result.made : !result.made;
  const slam = declaring && result.made && contract.level >= 6;
  const game = declaring && result.made && bridgeContractTrickPoints(contract) >= 100;
  const strong = success && (margin > 0 || game);
  return { declaring, margin, success, strong, game, slam, contractMade: declaring && result.made,
    defeated: !declaring && !result.made, overtrick: declaring && result.made && margin > 0,
    stars: strong ? 3 : success ? 2 : 1, target: result.target, tricks: result.tricks,
    nsScore: declaring ? result.score : -result.score };
}

export function bridgeCompletedBoardRecord(session: BridgeSession): CompletedMatchRecord | null {
  const board = bridgeBoardPerformance(session);
  if (!session.matchId || !board) return null;
  return { id: session.matchId, profile: normalizeOpponentProfile(session.fullHand.opponentProfile),
    score: board.stars, stars: board.stars, won: board.success, highlights: {
      contracts: Number(board.contractMade), defenses: Number(board.defeated), games: Number(board.game),
      slams: Number(board.slam), overtricks: Number(board.overtrick), strongBoards: Number(board.strong)
    } };
}
