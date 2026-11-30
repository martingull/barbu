import { advanceCanastaOpponents } from "./canastaPolicy";
import { createCanastaSession } from "./canastaSession";

export function createCanastaPileMiniHand() {
  // Three opponents have discarded. Our two kings match the top card; our side is unopened.
  return advanceCanastaOpponents(createCanastaSession(172292));
}
