import { chromium } from "@playwright/test";
const BASE = "http://localhost:3223";
const OUT = process.env.HOME + "/workspace/your_files/agentluice-visual-audit-2026-12-21/milestone6/evidence/residuals";
const browser = await chromium.launch();
const log = {};
async function ctx(w, h) { return browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 }); }

// --- Plans 390: goal chips + selection slab ---
{
  const c = await ctx(390, 844); const p = await c.newPage();
  await p.goto(BASE + "/plans", { waitUntil: "networkidle" });
  const chips = await p.$$eval('[aria-label="Choose your goal"] button', els =>
    els.map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), x: Math.round(r.x), right: Math.round(r.right), w: Math.round(r.width) }; }));
  log.goalChips390 = chips;
  log.plansOverflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await p.screenshot({ path: OUT + "/plans-goal-chips-390.png" });
  // scroll slab into view (empty state)
  await p.evaluate(() => { const el = [...document.querySelectorAll("p")].find(e => e.textContent.includes("No service selected")); el?.closest("div.band-ink")?.scrollIntoView({ block: "center" }); });
  await p.waitForTimeout(600);
  log.slabHeight = await p.evaluate(() => { const el = [...document.querySelectorAll("p")].find(e => e.textContent.includes("No service selected")); return el?.closest("div.band-ink")?.getBoundingClientRect().height; });
  await p.evaluate(() => window.scrollBy(0, 160)); await p.waitForTimeout(400); await p.screenshot({ path: OUT + "/plans-selection-slab-empty-390.png" });
  await c.close();
}

// --- Admin login + CRM volume ---
const c = await ctx(1440, 900); const p = await c.newPage();
await p.goto(BASE + "/login", { waitUntil: "networkidle" });
await p.fill('input[type="email"], input[name="email"]', "admin@agentluice.in");
await p.fill('input[type="password"]', "M6cQaPass!2026");
await Promise.all([p.waitForURL(u => !u.pathname.includes("/login"), { timeout: 20000 }), p.click('button[type="submit"]')]);
log.afterLogin = p.url();

async function measure(page, url) {
  const t0 = Date.now();
  const resp = await page.goto(BASE + url, { waitUntil: "networkidle" });
  const ms = Date.now() - t0;
  const body = await resp.text().catch(() => "");
  return { url, status: resp.status(), ms, htmlKB: Math.round(body.length / 1024) };
}
log.crmLaptop = await measure(p, "/admin/crm?tab=leads");
log.crmLaptop.rows = await p.evaluate(() => document.querySelectorAll("tbody tr").length);
log.crmLaptop.pageH = await p.evaluate(() => document.documentElement.scrollHeight);
log.crmLaptop.heading = await p.evaluate(() => document.querySelector("#leads h2")?.textContent.trim());
log.crmLaptop.chips = await p.$$eval('#leads [aria-label="Filter by status"] a', els => els.map(e => e.textContent.trim().replace(/\s+/g, " ")));
log.crmLaptop.pager = await p.evaluate(() => document.querySelector('nav[aria-label="Pagination"]')?.textContent.trim().replace(/\s+/g, " "));
log.crmLaptop.firstLead = await p.evaluate(() => document.querySelector("tbody tr")?.textContent.trim().slice(0, 90));
await p.screenshot({ path: OUT + "/crm-volume-leads-1440.png" });
// page 2 + last page
log.crmPage2 = await measure(p, "/admin/crm?tab=leads&lp=2");
log.crmPage2.firstLead = await p.evaluate(() => document.querySelector("tbody tr")?.textContent.trim().slice(0, 90));
log.crmPage2.rows = await p.evaluate(() => document.querySelectorAll("tbody tr").length);
log.crmLast = await measure(p, "/admin/crm?tab=leads&lp=11");
log.crmLast.rows = await p.evaluate(() => document.querySelectorAll("tbody tr").length);
log.crmLast.pager = await p.evaluate(() => document.querySelector('nav[aria-label="Pagination"]')?.textContent.trim().replace(/\s+/g, " "));
// status filter count check: NEW chip vs filtered heading
log.crmNew = await measure(p, "/admin/crm?tab=leads&ls=NEW");
log.crmNew.heading = await p.evaluate(() => document.querySelector("#leads h2")?.textContent.trim());
log.crmNew.rows = await p.evaluate(() => document.querySelectorAll("tbody tr").length);
// clients tab door link
await p.goto(BASE + "/admin/crm?tab=clients", { waitUntil: "networkidle" });
log.clientsDoor = await p.evaluate(() => [...document.querySelectorAll("#clients a")].map(a => a.textContent.trim()).filter(t => t.includes("Open")));
await p.screenshot({ path: OUT + "/crm-clients-tab-door-1440.png" });
await c.close();

// CRM phone: same storage state? fresh login
const c2 = await ctx(390, 844); const p2 = await c2.newPage();
await p2.goto(BASE + "/login", { waitUntil: "networkidle" });
await p2.fill('input[type="email"], input[name="email"]', "admin@agentluice.in");
await p2.fill('input[type="password"]', "M6cQaPass!2026");
await Promise.all([p2.waitForURL(u => !u.pathname.includes("/login"), { timeout: 20000 }), p2.click('button[type="submit"]')]);
log.crmPhone = await measure(p2, "/admin/crm?tab=leads");
log.crmPhone.pageH = await p2.evaluate(() => document.documentElement.scrollHeight);
log.crmPhone.overflow = await p2.evaluate(() => document.documentElement.scrollWidth - innerWidth);
log.crmPhone.firstLeadTop = await p2.evaluate(() => Math.round(document.querySelector("tbody tr")?.getBoundingClientRect().top ?? -1));
log.crmPhone.navTiles = await p2.$$eval('nav[aria-label="CRM sections"] a', els => els.map(e => e.textContent.trim().replace(/\s+/g, " ")));
await p2.screenshot({ path: OUT + "/crm-volume-leads-390.png" });
// scroll nav row to end: last tile fully visible?
log.crmPhone.tiles = await p2.$$eval('nav[aria-label="CRM sections"] a', els => els.map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().replace(/\s+/g, " "), right: Math.round(r.right), fullyVisible: r.right <= innerWidth && r.left >= 0 }; }));
await p2.screenshot({ path: OUT + "/crm-tiles-wrapped-390.png" });
await c2.close();

// Builder template list (client) 390 for X-17
const c3 = await ctx(390, 844); const p3 = await c3.newPage();
await p3.goto(BASE + "/login", { waitUntil: "networkidle" });
await p3.fill('input[type="email"], input[name="email"]', "demo.glow-salon@example.com");
await p3.fill('input[type="password"]', "M6cQaPass!2026");
await Promise.all([p3.waitForURL(u => !u.pathname.includes("/login"), { timeout: 20000 }), p3.click('button[type="submit"]')]);
await p3.goto(BASE + "/dashboard/builder", { waitUntil: "networkidle" });
log.builderUrl = p3.url();
log.builderImgs = await p3.$$eval("img", els => els.map(e => e.getAttribute("src")).filter(s => s && s.includes("/samples/")));
await p3.screenshot({ path: OUT + "/builder-templates-390.png", fullPage: true });
await c3.close();

await browser.close();
console.log(JSON.stringify(log, null, 1));
