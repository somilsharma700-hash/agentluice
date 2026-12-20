import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const OUT="docs/screenshots/admin-sendable"; mkdirSync(OUT,{recursive:true});
const routes=[["today","/admin"],["crm","/admin/crm"],["clients","/admin/clients"],["delivery","/admin/delivery"],["catalog","/admin/catalog"],["users","/admin/users"],["support","/admin/support"],["audit","/admin/audit"],["analytics","/admin/analytics"],["settings","/admin/settings"]];
const browser=await chromium.launch(); let fails=0;
for(const [wn,w,h] of [["390",390,844],["1440",1440,900]]){
 const ctx=await browser.newContext({viewport:{width:w,height:h}}); const page=await ctx.newPage();
 await page.goto("http://localhost:3231/login",{waitUntil:"networkidle"});
 await page.fill('input[type="email"]',"owner@agentluice.in");
 await page.fill('input[type="password"]',"AdminFeAudit123!");
 await page.click('button[type="submit"]'); await page.waitForTimeout(2500);
 console.log(wn,"login",page.url());
 for(const [name,path] of routes){
  await page.goto("http://localhost:3231"+path,{waitUntil:"networkidle"}).catch(()=>{});
  await page.waitForTimeout(900);
  const info=await page.evaluate(()=>({url:location.pathname,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,h1:document.querySelector("h1")?.textContent?.trim(),chips:[...document.querySelectorAll("body *")].filter(e=>/^(leads|clients|orders):(view|edit)$/.test(e.textContent.trim())&&e.children.length===0).length,ctrlK:[...document.querySelectorAll("button")].some(b=>b.textContent.includes("Jump to a screen")&&b.offsetParent!==null)}));
  await page.screenshot({path:`${OUT}/${wn}-${name}.png`});
  const ok=info.url===path&&info.overflow<=0; if(!ok)fails++;
  console.log(ok?"PASS":"FAIL",wn,name,JSON.stringify(info));
 }
 await ctx.close();
}
await browser.close(); console.log("fails",fails); process.exit(fails?1:0);
