#!/usr/bin/env node
/**
 * Screenshot QA (docs/51 gap: "No screenshots — visual scores ±0.5").
 *
 * Captures desktop + mobile full-page screenshots of the public screens
 * plus the unauthenticated /dashboard and /admin login redirects, and
 * checks each page for horizontal overflow, console errors, page errors
 * and failed requests. Output: docs/screenshots/*.png + report.json.
 *
 * Usage:
 *   BASE_URL=http://127.0.0.1:3102 npm run test:screenshots
 *   npm run test:screenshots            # spawns `next start` on :3100
 *                                        # (needs a prior `npm run build`)
 *
 * Browser: Playwright's bundled Chromium if installed
 * (`npx playwright install chromium`); otherwise falls back to a system
 * Chromium via CHROMIUM_PATH or /opt/meta-chromium/chrome when present.
 * Exits 1 if any page has overflow, console/page errors, failed
 * requests, or an unexpected redirect.
 */
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs", "screenshots");
const PORT = 3100;
let BASE = (process.env.BASE_URL || `http://127.0.0.1:${PORT}`).replace(/\/+$/, "");

const ROUTES = [
  { name: "home", path: "/" },
  { name: "plans", path: "/plans" },
  { name: "templates", path: "/templates" },
  { name: "builder", path: "/builder" },
  { name: "login", path: "/login" },
  { name: "dashboard-redirect", path: "/dashboard", expectPath: "/login" },
  { name: "admin-redirect", path: "/admin", expectPath: "/login" },
];
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844, isMobile: true, hasTouch: true },
];

async function reachable(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(3000) });
    return r.status > 0;
  } catch {
    return false;
  }
}

let server = null;
if (!(await reachable(BASE))) {
  if (process.env.BASE_URL) {
    console.error(`FAIL BASE_URL ${BASE} is not reachable`);
    process.exit(1);
  }
  console.log(`No server at ${BASE}; spawning \`next start -p ${PORT}\` (needs prior build)…`);
  server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: "ignore",
  });
  for (let i = 0; i < 60 && !(await reachable(BASE)); i++)
    await new Promise((r) => setTimeout(r, 1000));
  if (!(await reachable(BASE))) {
    console.error("FAIL spawned server never became reachable — run `npm run build` first");
    server.kill();
    process.exit(1);
  }
}

const executablePath =
  process.env.CHROMIUM_PATH ||
  (existsSync("/opt/meta-chromium/chrome") ? "/opt/meta-chromium/chrome" : undefined);
console.log(`Base: ${BASE}`);
console.log(`Browser: ${executablePath || "playwright bundled chromium"}`);

mkdirSync(OUT, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
} catch (e) {
  console.error(`FAIL browser launch: ${String(e).split("\n")[0]}`);
  console.error(
    "Install Playwright's Chromium (`npx playwright install chromium`) " +
      "or set CHROMIUM_PATH to a launchable Chromium/Chrome binary."
  );
  if (server) server.kill();
  process.exit(1);
}
const report = { base: BASE, browser: executablePath || "bundled", pages: [] };
let failures = 0;

for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: !!vp.isMobile,
    hasTouch: !!vp.hasTouch,
    deviceScaleFactor: 1,
  });
  for (const route of ROUTES) {
    const page = await ctx.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    const failedRequests = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text().slice(0, 300));
    });
    page.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 300)));
    page.on("requestfailed", (r) =>
      failedRequests.push(`${r.url().slice(0, 160)} (${r.failure()?.errorText || "failed"})`)
    );
    page.on("response", (r) => {
      if (r.status() >= 400) failedRequests.push(`${r.url().slice(0, 160)} HTTP ${r.status()}`);
    });

    let status = null;
    let finalPath = null;
    let overflow = null;
    let title = null;
    try {
      const resp = await page.goto(BASE + route.path, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      status = resp?.status() ?? null;
      await page.waitForTimeout(600); // let reveal animations settle
      finalPath = new URL(page.url()).pathname;
      title = await page.title();
      overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        const offenders = [];
        for (const el of document.querySelectorAll("body *")) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) {
            offenders.push(
              `${el.tagName.toLowerCase()}.${(el.className?.toString() || "").slice(0, 60)} ` +
                `left=${Math.round(r.left)} right=${Math.round(r.right)} w=${Math.round(r.width)}`
            );
            if (offenders.length >= 8) break;
          }
        }
        return {
          innerWidth: window.innerWidth,
          scrollWidth: doc.scrollWidth,
          hasOverflow: doc.scrollWidth > window.innerWidth + 1,
          offenders,
        };
      });
      await page.screenshot({
        path: join(OUT, `${route.name}-${vp.name}.png`),
        fullPage: true,
      });
    } catch (e) {
      pageErrors.push(`navigation: ${String(e).slice(0, 300)}`);
    }

    const redirectOk = route.expectPath
      ? finalPath === route.expectPath
      : finalPath === route.path;
    const ok =
      redirectOk &&
      status === 200 &&
      !overflow?.hasOverflow &&
      consoleErrors.length === 0 &&
      pageErrors.length === 0 &&
      failedRequests.length === 0;
    if (!ok) failures++;
    console.log(
      `${ok ? "PASS" : "FAIL"} ${vp.name} ${route.path} -> ${finalPath} ` +
        `status=${status} overflow=${overflow?.hasOverflow} ` +
        `consoleErr=${consoleErrors.length} pageErr=${pageErrors.length} ` +
        `failedReq=${failedRequests.length}`
    );
    report.pages.push({
      viewport: vp.name,
      route: route.path,
      finalPath,
      status,
      title,
      overflow,
      consoleErrors,
      pageErrors,
      failedRequests,
      screenshot: `docs/screenshots/${route.name}-${vp.name}.png`,
      ok,
    });
    await page.close();
  }
  await ctx.close();
}

await browser.close();
if (server) server.kill();
report.failures = failures;
writeFileSync(join(OUT, "report.json"), JSON.stringify(report, null, 2));
console.log(
  `\n${report.pages.length} captures, ${failures} failing. Report: docs/screenshots/report.json`
);
process.exit(failures ? 1 : 0);
