import { chromium } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
const BASE = process.env.ADMIN_BASE || "http://127.0.0.1:3217";
const OUT = "/home/hatch/workspace/agentluice-phase1/docs/screenshots/admin-team-d";
mkdirSync(OUT, { recursive: true });
const creds = readFileSync("/tmp/admin-team-d-creds.txt", "utf8");
const pw = creds.match(/Admin password: (.+)/)[1].trim();
const routes = process.env.ADMIN_ROUTES ? JSON.parse(process.env.ADMIN_ROUTES) : [
  ["overview", "/admin"], ["crm", "/admin/crm"], ["clients", "/admin/clients"],
  ["delivery", "/admin/delivery"], ["catalog", "/admin/catalog"], ["users", "/admin/users"],
  ["support", "/admin/support"], ["audit", "/admin/audit"], ["settings", "/admin/settings"],
];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }).catch(() => chromium.launch());
let fails = 0;
for (const [wname, width, height] of [["390", 390, 844], ["1440", 1440, 900]]) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  await page.goto(BASE + "/login", { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', "admin@louisagent.in");
  await page.fill('input[type="password"]', pw);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2500);
  console.log(wname, "after login:", page.url());
  for (const [name, path] of routes) {
    errors.length = 0;
    await page.goto(BASE + path, { waitUntil: "networkidle" }).catch(() => {});
    await page.waitForTimeout(1200);
    let info;
    for (let attempt = 0; attempt < 3; attempt++) {
      try { info = await page.evaluate(() => ({
      url: location.pathname,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      h1: document.querySelector("h1")?.textContent?.trim().slice(0, 60),
      sidebar: !!document.querySelector('aside[aria-label="Admin sidebar"]'),
      navLinks: document.querySelectorAll('aside nav a').length,
      buttons: document.querySelectorAll("main button, body button").length,
      inputs: document.querySelectorAll("input,select,textarea").length,
      tables: document.querySelectorAll("table").length,
    })); break; } catch { await page.waitForTimeout(1500); }
    }
    await page.screenshot({ path: `${OUT}/${wname}-${name}.png` });
    const ok = info.url === path && info.overflow <= 0 && info.sidebar;
    if (!ok) fails++;
    console.log(`${ok ? "PASS" : "FAIL"} ${wname} ${name}`, JSON.stringify(info), errors.length ? "ERR:" + errors.slice(0,2).join(" | ") : "");
  }
  if (wname === "390") {
    await page.goto(BASE + "/admin", { waitUntil: "networkidle" });
    await page.click('button[aria-label="Open admin menu"]');
    await page.waitForTimeout(500);
    const drawer = await page.evaluate(() => {
      const a = document.querySelector('aside[aria-label="Admin sidebar"]');
      const r = a.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width, vw: innerWidth,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    await page.screenshot({ path: `${OUT}/390-drawer-open.png` });
    const ok = drawer.left >= 0 && drawer.right <= drawer.vw && drawer.overflow <= 0;
    if (!ok) fails++;
    console.log(`${ok ? "PASS" : "FAIL"} 390 drawer`, JSON.stringify(drawer));
    // search filter inside drawer
    await page.fill('aside input[type="search"]', "invoice");
    await page.waitForTimeout(300);
    const links = await page.evaluate(() => [...document.querySelectorAll("aside nav a")].map(a => a.textContent.trim()));
    console.log("search invoice ->", JSON.stringify(links));
    if (!links.some(l => l.includes("Invoices"))) fails++;
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    const closed = await page.evaluate(() => {
      const r = document.querySelector('aside[aria-label="Admin sidebar"]').getBoundingClientRect();
      return r.right <= 0;
    });
    console.log(`${closed ? "PASS" : "FAIL"} drawer escape-close`);
    if (!closed) fails++;
  }
  await ctx.close();
}
await browser.close();
console.log("TOTAL FAILS:", fails);
process.exit(fails ? 1 : 0);
