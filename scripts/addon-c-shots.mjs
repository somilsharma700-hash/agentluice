#!/usr/bin/env node
/** Task C UX screenshots + interaction checks (local only).
 *  Usage: BASE_URL=http://127.0.0.1:3210 node scripts/addon-c-shots.mjs
 *  Output: /tmp/addon-c-shots/*.png ; exits 1 on a failed check. */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = (process.env.BASE_URL || "http://127.0.0.1:3210").replace(/\/+$/, "");
const OUT = "/tmp/addon-c-shots";
mkdirSync(OUT, { recursive: true });
const executablePath = process.env.CHROMIUM_PATH || undefined; // Playwright bundled Chromium
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
let pass = 0, fail = 0;
const check = (name, ok) => { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); ok ? pass++ : fail++; };

async function login(ctx, email, password, next) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login?next=${encodeURIComponent(next)}`, { waitUntil: "networkidle" });
  await page.fill("#login-email", email);
  await page.fill("#login-password", password);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 }),
    page.click('button[type="submit"]'),
  ]);
  return page;
}
const shot = async (page, name) => { await page.screenshot({ path: `${OUT}/${name}.png` }); console.log("shot", name); };
const noOverflow = async (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

// ---- Public: plans popular badge (phone) ----
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/plans`, { waitUntil: "networkidle" });
  check("plans: Most popular badge visible", await page.getByText("Most popular").first().isVisible().catch(() => false));
  check("plans: no horizontal overflow", await noOverflow(page));
  await shot(page, "01-plans-popular-phone");
  await ctx.close();
}
// ---- Public: template preview business name (phone) ----
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/templates/salon-classic`, { waitUntil: "networkidle" });
  const input = page.getByLabel("Preview with your business name");
  await input.scrollIntoViewIfNeeded();
  await input.fill("Sharma Salon");
  await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollBy(0, 260));
  await page.waitForTimeout(300);
  check("template: typed name appears in preview", (await page.locator("body").innerText()).includes("Sharma Salon"));
  check("template: build-with-name link appears", await page.getByRole("link", { name: /Build with this name/ }).isVisible().catch(() => false));
  await shot(page, "02-template-name-phone");
  // Sticky CTA appears after scrolling past the header.
  await page.evaluate(() => window.scrollTo(0, 1600));
  await page.waitForTimeout(500);
  check("template: sticky CTA visible after scroll", await page.getByRole("link", { name: /Try it with your details/ }).last().isVisible().catch(() => false));
  await shot(page, "03-template-sticky-phone");
  await ctx.close();
}
// ---- Public: service page sticky main button (phone) ----
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/whatsapp`, { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, 1500));
  await page.waitForTimeout(500);
  check("whatsapp page: sticky main button visible", await page.evaluate(() => {
    const a = [...document.querySelectorAll("a")].find((x) => x.textContent.trim() === "Create account" || x.textContent.trim().startsWith("Choose WhatsApp"));
    if (!a) return false;
    const bar = a.parentElement.parentElement;
    const r = bar.getBoundingClientRect();
    return getComputedStyle(bar).opacity === "1" && r.bottom <= window.innerHeight + 1 && r.top > 0;
  }));
  check("whatsapp page: no horizontal overflow", await noOverflow(page));
  await shot(page, "04-service-sticky-phone");
  await ctx.close();
}
// ---- Client: inbox + outcome report (phone + desktop) ----
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await login(ctx, "demo.glow-salon@example.com", "AddonC-client-123", "/dashboard/inbox");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2200);
  const body = await page.locator("body").innerText();
  check("inbox: heading + enquiries listed", body.includes("Enquiry inbox") && body.includes("Priya Sharma"));
  check("inbox: WhatsApp reply button", await page.getByRole("link", { name: /Reply on WhatsApp/ }).first().isVisible().catch(() => false));
  check("inbox: search field present", await page.getByPlaceholder("Name, phone or message…").isVisible().catch(() => false));
  check("inbox: no horizontal overflow", await noOverflow(page));
  await shot(page, "05-inbox-phone");
  // Search narrows the list.
  await page.fill('input[name="q"]', "Priya");
  await Promise.all([page.waitForLoadState("networkidle"), page.getByRole("button", { name: "Search", exact: true }).click()]);
  const searched = await page.locator("body").innerText();
  check("inbox: search filters enquiries", searched.includes("Priya Sharma") && !searched.includes("Rahul Verma"));
  await page.goto(`${BASE}/dashboard/reports`, { waitUntil: "networkidle" });
  const report = await page.locator("body").innerText();
  check("reports: outcomes section with taps", report.includes("Outcomes from your website") && report.includes("WhatsApp taps") && report.includes("Call taps"));
  await page.waitForTimeout(600);
  await page.mouse.wheel(0, 620);
  await page.waitForTimeout(500);
  await shot(page, "06-outcome-report-phone");
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await login(ctx, "demo.glow-salon@example.com", "AddonC-client-123", "/dashboard/inbox");
  await page.waitForLoadState("networkidle");
  await shot(page, "07-inbox-desktop");
  await ctx.close();
}
// ---- Admin: today's work time blocks ----
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await login(ctx, "admin@agentluice.in", "AddonC-admin-123", "/admin/my-work");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2200);
  const body = await page.locator("body").innerText();
  check("my-work: time blocks visible", body.includes("Plan your day") && /overdue/i.test(body) && /due today/i.test(body));
  await shot(page, "08-my-work-blocks-phone");
  await page.goto(`${BASE}/admin/my-work?block=overdue`, { waitUntil: "networkidle" });
  const filtered = await page.locator("body").innerText();
  check("my-work: overdue block filters list", filtered.includes("Meera Joshi") && !filtered.includes("Sana Khan"));
  await shot(page, "09-my-work-overdue-phone");
  await ctx.close();
}
// ---- Outcome tap endpoint: published site counts, unknown site rejected ----
{
  const ok = await fetch(`${BASE}/api/site-outcome`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subdomain: "glow-studio", kind: "whatsapp" }) });
  check("outcome endpoint: live site tap accepted", ok.status === 200);
  const bad = await fetch(`${BASE}/api/site-outcome`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subdomain: "no-such-site", kind: "call" }) });
  check("outcome endpoint: unknown site rejected", bad.status === 404);
  const bogus = await fetch(`${BASE}/api/site-outcome`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subdomain: "glow-studio", kind: "bogus" }) });
  check("outcome endpoint: bogus kind rejected", bogus.status === 400);
}

await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
