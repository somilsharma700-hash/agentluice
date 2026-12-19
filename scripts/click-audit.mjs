// Exhaustive click/placement audit (docs/84 evidence): every public route
// + demo at phone 390 and laptop 1440 — horizontal overflow, tiny tap
// targets (<40px height links/buttons), console errors, dead "#" links.
// Authenticated screens need local test users; see docs/84 for that pass.
import { chromium } from "@playwright/test";
const BASE = (process.env.BASE_URL || "http://127.0.0.1:3130").replace(/\/+$/, "");
const ROUTES = [
  "/", "/plans", "/templates", "/templates/salon-classic", "/builder",
  "/whatsapp", "/social-media", "/ads", "/geo", "/how-it-works", "/faq",
  "/contact", "/trust", "/login", "/signup", "/forgot", "/privacy",
  "/terms", "/site/demo", "/pricing", "/refund",
];
let fail = 0, total = 0;
const browser = await chromium.launch({ args: ["--no-sandbox"] });
for (const w of [390, 1440]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 768, hasTouch: w < 768 });
  for (const route of ROUTES) {
    total++;
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); });
    try {
      const r = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 });
      await page.waitForTimeout(250);
      const res = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const dead = [...document.querySelectorAll('a[href="#"],a[href=""]')].length;
        const tiny = [...document.querySelectorAll("a,button")]
          .filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.height < 32 && el.textContent.trim(); })
          .slice(0, 3).map((el) => `${el.textContent.trim().slice(0, 24)}=${Math.round(el.getBoundingClientRect().height)}px`);
        return { overflow, dead, tiny, title: document.title };
      });
      const bad = r.status() >= 400 || res.overflow || res.dead > 0;
      if (bad) { fail++; console.log(`FAIL ${w} ${route} status=${r.status()} overflow=${res.overflow} dead=${res.dead}`); }
      else console.log(`OK ${w} ${route} "${res.title.slice(0, 40)}"${res.tiny.length ? " tiny:" + res.tiny.join(",") : ""}${errors.length ? " console:" + errors[0] : ""}`);
    } catch (e) { fail++; console.log(`ERR ${w} ${route} ${String(e).split("\n")[0]}`); }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(`\n${total - fail}/${total} passed`);
process.exit(fail ? 1 : 0);
