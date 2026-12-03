import { createMatchRecordsFeature, newMatchRecordId } from "./matchRecordsFeature";
import { createOpponentProfilePreference } from "./opponentProfilePreference";
import type { SaveStorage } from "../persistence/saveStore";
import type { CompletedMatchRecord } from "../domain/matchRecords";

type SessionIdentity = { matchId?: string; fullHand: { id: string } };

// A rules profile can have multiple independently comparable record scopes.
export function createMatchProgression<S extends SessionIdentity>(storage: () => SaveStorage | undefined,
  game: string, scoreOrder: "low" | "high", completedRecord: (session: S) => CompletedMatchRecord | null,
  scopeFor: (session: S) => string = () => "") {
  const opponentPreference = createOpponentProfilePreference(storage, game);
  const scopes = new Map<string, ReturnType<typeof createMatchRecordsFeature>>();
  function records(scope = "") {
    let feature = scopes.get(scope);
    if (!feature) {
      feature = createMatchRecordsFeature(storage, scope ? `${game}.${scope}` : game, scoreOrder);
      scopes.set(scope, feature);
    }
    return feature;
  }
  return { opponentPreference, records,
    begin: (session: S): S => ({ ...session, matchId: newMatchRecordId() }),
    restore: (session: S, savedAt: string): S => ({ ...session, matchId: session.matchId ?? `legacy:${session.fullHand.id}:${savedAt}` }),
    accept(session: S) {
      const completed = completedRecord(session);
      if (completed) records(scopeFor(session)).record(completed);
    }
  };
}
