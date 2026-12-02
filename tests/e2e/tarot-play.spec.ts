import { expect, test, type Page } from "@playwright/test";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
import { createTarotSession, tarotDealFinished, transitionTarotSession, type TarotSession } from "../../src/domain/tarotSession";
import { advanceTarotOpponents } from "../../src/domain/tarotPolicy";
import { tarotSaveKey, saveTarotSession } from "../../src/persistence/tarotSave";

function takerFixture(): TarotSession {
  for (let seed = 0; seed < 100; seed++) {
    const start = createTarotSession(seed, "Left");
    if (start.hand.phase !== "auction") continue;
    const end = advanceTarotOpponents(transitionTarotSession(start, {type:"call",call:"Garde"}));
    if (end.hand.phase === "dog-reveal" && end.hand.contract?.taker === "You" && start.hand.hands.You.some(card => card.kind==="suited"&&card.rank==="K")) return start;
  }
  throw Error("Cannot find a deterministic taker fixture.");
}
async function openSaved(page: Page, initial: TarotSession) {
  await page.addInitScript(({key,save}) => { if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(save)); },
    {key:tarotSaveKey,save:saveTarotSession(initial,"2026-12-02T12:00:00Z")});
  await page.goto("/?preview=tarot");
  await page.getByRole("button",{name:"Open French Tarot",exact:true}).click();
  await page.getByRole("tab",{name:"Play",exact:true}).click();
  await page.getByRole("button",{name:"Continue Tarot",exact:true}).click();
}
async function fit(page: Page, action: string) {
  await expect(page.getByRole("button",{name:action,exact:true})).toBeInViewport({ratio:1});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect.poll(() => page.locator("img").evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0))).toBe(true);
  const table = page.getByLabel("Tarot card table",{exact:true});
  const board = await table.isVisible() ? await table.boundingBox() : null;
  const hand = await page.getByLabel("Your Tarot hand",{exact:true}).boundingBox();
  if (board && hand) expect(board.y + board.height).toBeLessThanOrEqual(hand.y);
}

test("French Tarot starts a new match from Play and fits a wide viewport", async ({page}, info) => {
  await page.setViewportSize({width:820,height:1180});
  await page.goto("/?preview=tarot");
  await page.getByRole("button",{name:"Open French Tarot",exact:true}).click();
  await page.getByRole("tab",{name:"Play",exact:true}).click();
  await page.getByRole("button",{name:"Play Tarot",exact:true}).click();
  await expect(page.getByRole("heading",{name:"French Tarot",exact:true})).toBeVisible();
  await expect.poll(() => page.evaluate(key=>!!localStorage.getItem(key),tarotSaveKey)).toBe(true);
  // A random first deal can be cancelled if a seat has Petit sec.
  const next=page.getByRole("button",{name:"Next deal",exact:true});
  for(let i=0;i<5 && await next.isVisible();i++) await next.click();
  await expect(page.getByLabel("Your Tarot hand",{exact:true}).locator("img")).toHaveCount(18);
  await fit(page,"Confirm call");
  await page.screenshot({path:info.outputPath("tarot-wide-auction.png"),scale:"css"});
});

test("Tarot taker can bid, discard, play a full deal, save and replay on a compact phone", async ({page}, info) => {
  test.setTimeout(90_000);
  await page.setViewportSize({width:320,height:568});
  const errors: string[] = [];
  page.on("pageerror",error=>errors.push(error.message));
  const initial = takerFixture();
  await openSaved(page, initial);
  const hand = page.getByLabel("Your Tarot hand",{exact:true});
  await expect(hand.locator("img")).toHaveCount(18);
  await fit(page,"Confirm call");
  await page.screenshot({path:info.outputPath("tarot-auction.png"),scale:"css"});
  await page.getByRole("button",{name:"Garde",exact:true}).click();
  await page.getByRole("button",{name:"Confirm call",exact:true}).click();
  await expect(page.getByLabel("Six chien cards").locator("img")).toHaveCount(6);
  await fit(page,"Take chien");
  await page.getByRole("button",{name:"Take chien",exact:true}).click();
  await expect(hand.getByRole("button")).toHaveCount(24);
  const confirm = page.getByRole("button",{name:"Set aside 6",exact:true});
  await expect(confirm).toBeDisabled();
  const protectedCard = hand.locator("button.illegal").first();
  await protectedCard.click();
  await expect(protectedCard).toHaveAttribute("aria-pressed","false");
  await page.getByRole("button",{name:"Suggest discard",exact:true}).click();
  await expect(hand.locator("button[aria-pressed=true]")).toHaveCount(6);
  await fit(page,"Set aside 6");
  await page.screenshot({path:info.outputPath("tarot-discard.png"),scale:"css"});
  await confirm.click();
  await expect(hand.locator("img")).toHaveCount(18);
  await page.getByRole("button",{name:"Start play",exact:true}).click();
  const table = page.getByLabel("Tarot card table",{exact:true});
  await expect(table).toBeVisible();
  const board = await table.boundingBox();
  const firstDeck = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),tarotSaveKey);
  // Return to Learn and back without changing the saved deal.
  await page.getByRole("button",{name:"Table",exact:true}).first().click();
  await page.getByRole("tab",{name:"Learn",exact:true}).click();
  await page.getByRole("tab",{name:"Play",exact:true}).click();
  await page.getByRole("button",{name:"Continue Tarot",exact:true}).click();
  expect((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),tarotSaveKey)).events).toEqual(firstDeck.events);
  let reviews=0;
  for(let i=0;i<60;i++){
    if(await page.getByRole("heading",{name:"Deal complete",exact:true}).isVisible()) break;
    const skip=page.getByRole("button",{name:"Skip",exact:true});
    if(await skip.isVisible()){await skip.click();continue;}
    const next=page.getByRole("button",{name:/^(Next trick|Score deal)$/});
    if(await next.isVisible()){
      reviews++;
      await expect(table.locator(".table-card img")).toHaveCount(4);
      await fit(page,reviews===18?"Score deal":"Next trick");
      if(reviews===1) {
        await expectTrickReviewLayout(table);
        await page.screenshot({path:info.outputPath("tarot-trick-review.png"),scale:"css"});
        const bounds=await table.boundingBox();
        expect(Math.abs(bounds!.height-board!.height)).toBeLessThanOrEqual(2);
      }
      await next.click();
    }else{
      const play=page.getByRole("button",{name:"Play card",exact:true});
      await expect(play).toBeDisabled();
      const legal=hand.locator("button.legal").first();
      await legal.click();
      await expect(play).toBeEnabled();
      await fit(page,"Play card");
      if(reviews===0) await page.screenshot({path:info.outputPath("tarot-play.png"),scale:"css"});
      await play.click();
    }
  }
  expect(reviews).toBe(18);
  await expect(page.getByLabel("Tarot score calculation")).toBeVisible();
  await expect(page.getByLabel("Scored chien cards").locator("img")).toHaveCount(6);
  await expect(page.getByLabel("Tarot match scores")).toContainText("1 / 4");
  await page.screenshot({path:info.outputPath("tarot-result.png"),fullPage:true,scale:"css"});
  const settled=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),tarotSaveKey);
  expect(settled.scoredDeals).toBe(1);
  expect(Object.values(settled.scores).reduce((sum:number,n)=>sum+Number(n),0)).toBe(0);
  await page.getByRole("button",{name:"Replay deal",exact:true}).click();
  await expect(hand.locator("img")).toHaveCount(18);
  const replayed=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),tarotSaveKey);
  expect(replayed.scoredDeals).toBe(0);
  expect(replayed.initialSeed).toBe(initial.initialSeed);
  expect(errors).toEqual([]);
});

test("defender sees the exposed chien, while Garde sans and Garde contre never reveal it before scoring", async ({page},info) => {
  let session=createTarotSession(12,"Left");
  for(const call of ["Pass","Prise","Pass","Pass"] as const)session=transitionTarotSession(session,{type:"call",call});
  await openSaved(page,session);
  await expect(page.getByLabel("Six chien cards").locator("img")).toHaveCount(6);
  await expect(page.getByLabel("Your Tarot hand").locator("img")).toHaveCount(18);
  await fit(page,"Continue");
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await expect(page.getByLabel("Tarot card table",{exact:true})).toBeVisible();
  await expect(page.getByLabel("Tarot score and position")).toContainText("You defend");
  await page.getByRole("button",{name:"Revealed cards and deal scores"}).click();
  await expect(page.getByRole("dialog",{name:"Tarot deal information"})).toBeVisible();
  await expect(page.getByLabel("Revealed chien cards").locator("img")).toHaveCount(6);
  await page.screenshot({path:info.outputPath("tarot-revealed-cards.png"),scale:"css"});
  await page.getByRole("button",{name:"Close deal information"}).click();
  expect(tarotDealFinished(session.hand)).toBe(false);
  for(const bid of ["Garde sans","Garde contre"] as const){
    let hidden=createTarotSession(12,"Left");
    for(const call of ["Pass",bid,"Pass","Pass"] as const)hidden=transitionTarotSession(hidden,{type:"call",call});
    hidden=advanceTarotOpponents(hidden);
    await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key:tarotSaveKey,save:saveTarotSession(hidden,"2026-12-02T12:00:00Z")});
    await page.reload();
    await page.getByRole("button",{name:"Open French Tarot",exact:true}).click();
    await page.getByRole("tab",{name:"Play",exact:true}).click();
    await page.getByRole("button",{name:"Continue Tarot",exact:true}).click();
    await expect(page.getByLabel("Six chien cards")).toHaveCount(0);
    await page.getByRole("button",{name:"Revealed cards and deal scores"}).click();
    await expect(page.getByLabel("Revealed chien cards")).toHaveCount(0);
    await page.getByRole("button",{name:"Close deal information"}).click();
  }
});
