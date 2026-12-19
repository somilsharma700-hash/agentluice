import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const BASE = process.env.ADMIN_BASE || "http://127.0.0.1:3218";
const pw = readFileSync("/tmp/admin-team-d-creds.txt", "utf8").match(/Admin password: (.+)/)[1].trim();
const CLIENT_ID = process.env.OPS_CLIENT_ID;
let fails = 0; const ok = (n, c, extra="") => { console.log(`${c?"PASS":"FAIL"} ${n} ${extra}`); if(!c) fails++; };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on("dialog", (d) => d.accept());
await page.goto(BASE + "/login", { waitUntil: "networkidle" });
await page.fill('input[type="email"]', "admin@louisagent.in");
await page.fill('input[type="password"]', pw);
await page.click('button[type="submit"]'); await page.waitForTimeout(2500);
// CSV export
for (const t of ["clients", "leads", "orders"]) {
  const r = await ctx.request.get(`${BASE}/admin/export?type=${t}`);
  const body = await r.text();
  ok(`export ${t}`, r.status() === 200 && body.includes('"') && (r.headers()["content-type"]||"").includes("csv"), `status=${r.status()}`);
}
// client profile + extend subscription
await page.goto(`${BASE}/admin/clients/${CLIENT_ID}?purpose=billing`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
ok("profile operate control", await page.locator('select[aria-label="Subscription action"]').count() === 1);
await page.fill('input[aria-label="Extension days"]', "30");
const step = page.locator('input[name="stepUp"]').first();
await step.fill(pw);
await page.click('button:has-text("Apply")');
await page.waitForTimeout(2500);
ok("extend notice", decodeURIComponent(page.url()).includes("extended") || (await page.content()).includes("extended by 30"), page.url().slice(0,140));
// audit log shows actions
await page.goto(BASE + "/admin/audit?q=subscription-extend", { waitUntil: "networkidle" });
ok("audit subscription-extend", (await page.content()).includes("subscription-extend"));
await page.goto(BASE + "/admin/audit?q=export-csv", { waitUntil: "networkidle" });
ok("audit export-csv", (await page.content()).includes("export-csv"));
// unauthenticated separation
const anon = await b.newContext();
const r1 = await anon.request.get(BASE + "/admin/export?type=clients", { maxRedirects: 0 }).catch(e=>e);
ok("anon export blocked", [301,302,303,307,308,401,403].includes(r1.status?.() ?? 0), `status=${r1.status?.()}`);
const p2 = await anon.newPage();
await p2.goto(BASE + "/admin", { waitUntil: "networkidle" });
ok("anon admin -> login", p2.url().includes("/login"), p2.url());
// client role separation: fresh client signup cannot see admin
const cctx = await b.newContext();
const cp = await cctx.newPage();
await cp.goto(BASE + "/signup", { waitUntil: "networkidle" });
const email = `sep-${Date.now()}@example.com`;
await cp.fill('input[name="name"]', "Separation Test").catch(()=>{});
await cp.fill('input[type="email"]', email);
await cp.fill('input[type="password"]', "Separation-Test-123");
await cp.click('button[type="submit"]'); await cp.waitForTimeout(3000);
await cp.goto(BASE + "/admin", { waitUntil: "networkidle" });
ok("client cannot open admin", !cp.url().includes("/admin") || cp.url().includes("/login") || cp.url().includes("/dashboard"), cp.url());
const er = await cctx.request.get(BASE + "/admin/export?type=clients", { maxRedirects: 0 }).catch(e=>e);
ok("client export blocked", [301,302,303,307,308,401,403].includes(er.status?.() ?? 0), `status=${er.status?.()}`);
await b.close();
console.log("TOTAL FAILS:", fails);
process.exit(fails ? 1 : 0);
