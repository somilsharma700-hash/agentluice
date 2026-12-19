import { chromium } from "@playwright/test";
import { execSync } from "node:child_process";
const BASE = "http://127.0.0.1:3130";
const OUT = process.env.HOME + "/workspace/agentluice-phase1/docs/screenshots/slice-abc";
const stamp = Date.now();
const client = { name: "Slice Test Client", email: `slice-client-${stamp}@example.test`, password: "SliceTest!2345" };
const admin = { name: "Slice Test Admin", email: `slice-admin-${stamp}@example.test`, password: "SliceTest!2345" };
const browser = await chromium.launch({ args: ["--no-sandbox"] });
async function signup(user) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="name"]', user.name);
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', user.password);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2500);
  console.log("signup", user.email, page.url());
  return { ctx, page };
}
async function shot(page, path, name, w) {
  await page.setViewportSize({ width: w, height: w < 768 ? 844 : 900 });
  await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}-${w}.png` });
  console.log("shot", name, w, page.url());
}
// demo public
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await shot(page, "/site/demo", "demo", 1440);
  await shot(page, "/site/demo", "demo", 390);
  await ctx.close();
}
// client dashboard
const c = await signup(client);
await shot(c.page, "/dashboard", "dashboard", 1440);
await shot(c.page, "/dashboard", "dashboard", 390);
await shot(c.page, "/dashboard/orders", "dashboard-orders", 390);
await c.ctx.close();
// admin: signup then promote in local dev.db only
const a = await signup(admin);
execSync(`python3 -c "import sqlite3;c=sqlite3.connect('dev.db');c.execute(\\"update User set role='ADMIN' where email='${admin.email}'\\");c.commit();print(c.execute(\\"select role from User where email='${admin.email}'\\").fetchone())"`, { cwd: process.env.HOME + "/workspace/agentluice-phase1", stdio: "inherit" });
await shot(a.page, "/admin", "admin", 1440);
await shot(a.page, "/admin", "admin", 390);
// palette open at 1440
await a.page.setViewportSize({ width: 1440, height: 900 });
await a.page.goto(BASE + "/admin", { waitUntil: "networkidle" });
await a.page.keyboard.press("Control+k");
await a.page.waitForTimeout(400);
await a.page.screenshot({ path: `${OUT}/admin-palette-1440.png` });
console.log("shot palette", await a.page.locator('[role="dialog"]').count());
await a.ctx.close();
await browser.close();
