#!/usr/bin/env node
// Authenticated visual proof: logs in with env credentials (never printed,
// never hardcoded), screenshots admin + client screens at phone 390 and
// laptop 1440, fails on horizontal overflow or console errors.
// Usage: BASE_URL=https://... AUTH_EMAIL=... AUTH_PASSWORD=... node scripts/auth-visual.mjs
// Exit 2 = credentials missing (NOT TESTED, not a pass).
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const email = process.env.AUTH_EMAIL, password = process.env.AUTH_PASSWORD;
if (!email || !password) { console.error("NOT TESTED: AUTH_EMAIL/AUTH_PASSWORD not set"); process.exit(2); }
const outDir = process.env.AUTH_VISUAL_OUT || "docs/screenshots/auth-visual";
mkdirSync(outDir, { recursive: true });
const paths = (process.env.AUTH_VISUAL_PATHS || "/admin,/admin/crm,/admin/analytics,/dashboard").split(",");
let failures = 0;
const browser = await chromium.launch();
for (const width of [390, 1440]) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`${base}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await Promise.all([page.waitForLoadState("networkidle"), page.click('button[type="submit"]')]);
  if (page.url().includes("/login")) { console.error(`FAIL login rejected at ${width}px`); failures++; await ctx.close(); continue; }
  for (const path of paths) {
    await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const name = `${width}${path.replace(/\//g, "-") || "-home"}.png`;
    await page.screenshot({ path: `${outDir}/${name}`, fullPage: true });
    const ok = overflow <= 0 && !page.url().includes("/login");
    if (!ok) failures++;
    console.log(`${ok ? "PASS" : "FAIL"} ${width}px ${path} overflow=${overflow} shot=${name}`);
  }
  if (errors.length) { console.error(`console errors at ${width}px: ${errors.length}`); failures++; }
  await ctx.close();
}
await browser.close();
console.log(failures ? `auth-visual FAIL (${failures})` : "auth-visual PASS");
process.exit(failures ? 1 : 0);
