import { registry } from "./gameRegistry";
import { barbuDef } from "./barbu";
import { heartsDef } from "./hearts";
import { spadesDef } from "./spades";
import { whistDef } from "./whist";
import { bridgeDef } from "./bridge";
import { cardCountingDef } from "./cardCounting";
import { ginRummyDef } from "./ginRummy";
import { canastaDef } from "./canasta";
import { euchreDef } from "./euchre";
import { cribbageDef } from "./cribbage";
import { beloteDef } from "./belote";
import { tarotDef } from "./tarot";

// Order within each catalog group follows registration order.
for (const definition of [heartsDef, barbuDef, whistDef, spadesDef, bridgeDef, beloteDef, euchreDef,
  ginRummyDef, canastaDef, cribbageDef, cardCountingDef]) {
  registry.register(definition.table.id, definition);
}
if (import.meta.env?.DEV) registry.register(tarotDef.table.id, tarotDef);

export { registry };
