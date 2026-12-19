import { chromium } from "@playwright/test";
const BASE = "http://localhost:3210/site/glow-studio-jaipur";
const OUT = "/home/hatch/workspace/agentluice-phase1/docs/screenshots/published-site-round";
const browser = await chromium.launch({ executablePath: "/opt/meta-chromium/chrome" }).catch(() => chromium.launch());
for (const [name, w, h] of [["390", 390, 844], ["1440", 1440, 900]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "networkidle", timeout: 120000 }).catch(() => page.goto(BASE, { timeout: 120000 }));
  await page.waitForTimeout(1500);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const badge = await page.locator('[role="status"]').first().textContent().catch(() => null);
  const sticky = await page.locator('nav[aria-label="Quick actions"]').isVisible().catch(() => false);
  await page.screenshot({ path: `${OUT}/demo-${name}-top.png` });
  await page.locator("#enquiry").scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/demo-${name}-enquiry.png` });
  console.log(name, "overflow", overflow, "badge", JSON.stringify(badge?.trim()), "stickyVisible", sticky, "pageErrors", errors.length);
  if (name === "390") {
    await page.fill("#enq-name", "Test Visitor");
    await page.fill("#enq-phone", "+91 98111 22222");
    await page.selectOption("#enq-service", { index: 1 }).catch(() => {});
    await page.fill("#enq-message", "E2E enquiry check from Team B");
    await page.check('input[name="consent"]');
    await Promise.all([page.waitForURL(/enquiry=sent/, { timeout: 60000 }), page.click('button[type="submit"]')]);
    const sent = await page.locator('[role="status"]').first().textContent();
    console.log("enquiry sent banner:", JSON.stringify(sent?.trim().slice(0, 80)));
    await page.screenshot({ path: `${OUT}/demo-390-enquiry-sent.png` });
  }
  await page.close();
}
await browser.close();
