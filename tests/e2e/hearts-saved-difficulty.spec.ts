import { expect, test } from "@playwright/test";
import { createHeartsSession, transitionHeartsSession } from "../../src/domain/heartsSession";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";

for (const passing of [true, false]) {
  test(`Hearts catalog resume shows the saved difficulty ${passing ? "while passing" : "during play"}`, async ({ page }) => {
    let session = createHeartsSession(8, "jack");
    if (!passing) {
      for (const card of session.fullHand.playerHand.slice(0, 3)) {
        session = transitionHeartsSession(session, { type: "select-pass", cardId: card.id });
      }
      session = transitionHeartsSession(session, { type: "pass" });
    }
    await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), {
      key: heartsSaveKey, save: saveHeartsSession(session, "2026-12-04T12:00:00Z")
    });
    await page.goto("/");
    const resume = page.getByRole("region", { name: "Saved games" }).getByRole("button", { name: "Continue Hearts", exact: true });
    await expect(resume).toContainText("Easy");
    await resume.click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
  });
}
