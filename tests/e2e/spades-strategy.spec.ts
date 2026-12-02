import { expect, test } from "@playwright/test";
import { spadesDef, spadesStrategyTopics } from "../../src/games/spades";
import { isSpadesChoiceTopic, spadesChoiceSteps } from "../../src/lessons/spades/choices";
import { spadesLearningSteps, type SpadesLearningTopic } from "../../src/lessons/spades/learning";
import { drillDecision } from "../../src/lessons/drillDecision";
import { createSpadesSession } from "../../src/domain/spadesSession";
import { saveSpadesSession, spadesSaveKey } from "../../src/persistence/spadesSave";

for (const size of [{width:320,height:568}, {width:820,height:1180}]) {
  test(`all new Spades strategy lessons fit and continue an existing course at ${size.width}`, async ({page}, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize(size);
    const newIds = new Set<string>(spadesStrategyTopics.map(topic => topic.id));
    const prior = Object.fromEntries(spadesDef.learnSteps.filter(step => !newIds.has(step.id)).map(step => [step.id, true]));
    const saved = JSON.stringify(saveSpadesSession(createSpadesSession(8), "2026-12-02"));
    await page.addInitScript(({prior,saved,key}) => {
      localStorage.setItem("barbu.courseProgress.v1", JSON.stringify(prior));
      localStorage.setItem(key,saved);
    }, {prior,saved,key:spadesSaveKey});
    await page.goto("/");
    await page.getByRole("button", {name:"Open Spades",exact:true}).click();
    await page.getByRole("tab", {name:"Learn",exact:true}).click();
    const button = (name:string) => page.getByRole("button", {name,exact:true});
    await expect(page.getByLabel("Spades course progress")).toContainText("10 / 16 complete");
    for (const [index,topic] of spadesStrategyTopics.entries()) {
      await expect(page.getByLabel("Continue learning")).toContainText(topic.title);
      await button("Continue lesson").click();
      await expect(page.getByLabel("Spades course content")).toBeVisible();
      await button("See example").click();
      await button("Try cards").click();
      const choice = isSpadesChoiceTopic(topic.action);
      const steps = choice ? spadesChoiceSteps(topic.action) : spadesLearningSteps(topic.action as SpadesLearningTopic);
      for (const [n,step] of steps.entries()) {
        await expect(button("Check answer")).toBeInViewport({ratio:1});
        if (n === 0) await page.screenshot({path:info.outputPath(`${topic.action}-question.png`),scale:"css"});
        const board = page.locator(".play-board-region"), before = await board.count() ? await board.boundingBox() : null;
        if ("options" in step) {
          await page.getByRole("group", {name:"Spades answer choices"}).getByRole("button", {name:step.options.find(option=>option.id===step.correct)!.label,exact:true}).click();
        } else {
          const card = step.trick.hand.find(card=>drillDecision(step,card).result.clean)!;
          await page.getByLabel("Your drill hand", {exact:true}).getByRole("button", {name:`${card.rank} ${card.suit}`,exact:true}).click();
        }
        await button("Check answer").click();
        const next = button(n === steps.length-1 ? "Finish topic" : "Next decision");
        await expect(next).toBeInViewport({ratio:1});
        if (before) expect((await board.boundingBox())!.height).toBeCloseTo(before.height,0);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        if (n === 0) await page.screenshot({path:info.outputPath(`${topic.action}.png`),scale:"css"});
        await next.click();
      }
      await expect(page.getByRole("status")).toHaveText(index === spadesStrategyTopics.length-1 ? "Spades learning path complete." : "Topic complete.");
      await button("Back to Learn").click();
      expect(await page.evaluate(key=>localStorage.getItem(key),spadesSaveKey)).toBe(saved);
    }
    await expect(page.getByLabel("Spades course progress")).toContainText("16 / 16 complete");
  });
}
