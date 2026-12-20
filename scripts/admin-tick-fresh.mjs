import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const OUT = process.argv[2] || "docs/screenshots/admin-fresh";
mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:3255";
const routes = [["today","/admin"],["crm","/admin/crm"],["clients","/admin/clients"],["orders","/admin/crm#orders"],["delivery","/admin/delivery"],["support","/admin/support"],["catalog","/admin/catalog"],["analytics","/admin/analytics"],["users","/admin/users"],["audit","/admin/audit"],["invoices","/admin/invoices"],["settings","/admin/settings"]];
const browser = await chromium.launch();
const results = [];
for (const [wn,w,h] of [["390",390,844],["1440",1440,900]]) {
 for (const theme of ["light","dark"]) {
  const ctx = await browser.newContext({ viewport:{width:w,height:h}, colorScheme: theme });
  const page = await ctx.newPage();
  await page.goto(BASE+"/login",{waitUntil:"domcontentloaded"});
  if (theme==="dark") await page.evaluate(()=>{localStorage.setItem("theme","dark");document.documentElement.classList.add("dark");document.documentElement.dataset.theme="dark";});
  await page.screenshot({path:`${OUT}/${wn}-${theme}-login.png`});
  await page.fill('input[type="email"]',"owner@agentluice.in");
  await page.fill('input[type="password"]',"AdminFeAudit123!");
  await page.click('button[type="submit"]'); await page.waitForTimeout(6000);
  // client 360: first client link
  let clientPath = null;
  await page.goto(BASE+"/admin/clients",{waitUntil:"domcontentloaded"}).catch(()=>{});
  clientPath = await page.evaluate(()=>document.querySelector('a[href^="/admin/clients/"]')?.getAttribute("href"));
  const all = [...routes]; if (clientPath) all.splice(3,0,["client360",clientPath]);
  for (const [name,path] of all) {
    await page.goto(BASE+path,{waitUntil:"domcontentloaded"}).catch(()=>{});
    await page.waitForTimeout(700);
    if (theme==="dark") await page.evaluate(()=>{document.documentElement.classList.add("dark");document.documentElement.dataset.theme="dark";});
    await page.waitForTimeout(200);
    const info = await page.evaluate(() => {
      const vis = e => e.offsetParent !== null || e.getClientRects().length>0;
      const paras = [...document.querySelectorAll("main p, main li")].filter(vis).map(e=>e.textContent.trim()).filter(t=>t.length>110);
      const btns = [...document.querySelectorAll("button,a")].filter(vis);
      const clipped = btns.filter(b=>b.scrollWidth > b.clientWidth+2 && getComputedStyle(b).overflow!=="visible").map(b=>b.textContent.trim().slice(0,40));
      const dead = [...document.querySelectorAll('a[href="#"]')].length;
      const ctrlk = btns.some(b=>/Jump to a screen|Ctrl/.test(b.textContent));
      const oldName = /agent louis|louisagent|agent lewis/i.test(document.body.innerText);
      const openPw = [...document.querySelectorAll('input[type="password"]')].filter(vis).length;
      const bg = getComputedStyle(document.body).backgroundColor;
      return { url: location.pathname, overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth,
        h1: document.querySelector("h1")?.textContent?.trim(), longParas: paras.slice(0,3), clipped: clipped.slice(0,5),
        dead, ctrlk, oldName, openPw, bg, height: document.documentElement.scrollHeight };
    });
    await page.screenshot({path:`${OUT}/${wn}-${theme}-${name}.png`});
    results.push({wn,theme,name,...info});
    console.log(wn,theme,name,JSON.stringify(info));
  }
  await ctx.close();
 }
}
await browser.close();
writeFileSync(`${OUT}/tick-results.json`, JSON.stringify(results,null,1));
console.log("TOTAL",results.length);
