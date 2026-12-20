import { chromium } from "@playwright/test";
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
await p.goto("http://localhost:3231/login",{waitUntil:"networkidle"});
await p.fill('input[type="email"]',"owner@agentluice.in"); await p.fill('input[type="password"]',"AdminFeAudit123!");
await p.click('button[type="submit"]'); await p.waitForTimeout(2000);
let fails=0; const check=(n,ok)=>{console.log(ok?"PASS":"FAIL",n,p.url()); if(!ok)fails++};
// Today queue -> CRM leads
await p.goto("http://localhost:3231/admin",{waitUntil:"networkidle"});
await p.click('a[href="/admin/crm?ls=NEW#leads"]'); await p.waitForTimeout(1200); check("queue leads->crm",p.url().includes("/admin/crm"));
// stats card -> clients
await p.goto("http://localhost:3231/admin",{waitUntil:"networkidle"});
await p.evaluate(()=>document.querySelector('a[aria-label^="Clients:"]')?.click()); await p.waitForTimeout(1200); check("stats clients->clients",p.url().includes("/admin/clients"));
// revenue -> analytics
await p.goto("http://localhost:3231/admin",{waitUntil:"networkidle"});
await p.evaluate(()=>document.querySelector('a[aria-label^="Revenue"]')?.click()); await p.waitForTimeout(1200); check("revenue->analytics",p.url().includes("/admin/analytics"));
// drawer nav -> settings (last)
await p.click('button[aria-label="Open admin menu"]'); await p.waitForTimeout(500);
await p.click('aside nav a[href="/admin/settings"]'); await p.waitForTimeout(1200); check("drawer->settings",p.url().includes("/admin/settings"));
// details open: business + access
const det=await p.evaluate(()=>{document.querySelectorAll("details").forEach(d=>d.open=true);return document.querySelectorAll("details").length});
check("settings details "+det,det>=3);
// catalog details closed by default (no password visible)
await p.goto("http://localhost:3231/admin/catalog",{waitUntil:"networkidle"});
const pwVisible=await p.evaluate(()=>[...document.querySelectorAll('input[type="password"]')].some(i=>i.offsetParent!==null));
check("catalog password hidden collapsed",!pwVisible);
await b.close(); console.log("fails",fails); process.exit(fails?1:0);
