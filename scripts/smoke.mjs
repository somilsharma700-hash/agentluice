#!/usr/bin/env node
/**
 * Louis Agent — Phase 1 smoke test
 *
 * Plain Node (>= 18, built-in fetch), zero dependencies.
 *
 * Usage:
 *   node scripts/smoke.mjs
 *   BASE_URL=http://localhost:3000 node scripts/smoke.mjs
 *   BASE_URL=https://staging.example.com SMOKE_TIMEOUT_MS=20000 node scripts/smoke.mjs
 *
 * What it covers:
 *   - Every public route returns HTTP 200 with expected content markers
 *     (Hinglish bundle names + prices on /pricing, "Louis Agent" on /).
 *   - /contact, /login, /signup render a <form>.
 *   - /dashboard and /admin redirect unauthenticated visitors to /login.
 *   - /site/demo-salon (published demo site) returns 200.
 *   - An unknown route returns 404.
 *
 * What it deliberately does NOT cover:
 *   Login/signup are Next.js server actions, so they are not driven via
 *   fetch/curl here. Authenticated flows (roles, checkout, builder,
 *   domains, admin) are verified manually — see docs/10-qa-checklist.md.
 *
 * Exit code: 0 = all checks passed, 1 = at least one failure.
 */

const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const TIMEOUT_MS = Number(process.env.SMOKE_TIMEOUT_MS || 15000);

let passed = 0;
let failed = 0;
const failures = [];

function pass(name, detail = "") {
  passed += 1;
  console.log(`PASS  ${name}${detail ? ` — ${detail}` : ""}`);
}

function fail(name, detail = "") {
  failed += 1;
  failures.push(name);
  console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
}

/** Fetch a path without following redirects, with a hard timeout. */
async function get(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      redirect: "manual",
      signal: controller.signal,
      headers: { accept: "text/html" },
    });
    const body = await res.text();
    return { status: res.status, headers: res.headers, body };
  } finally {
    clearTimeout(timer);
  }
}

const includesCI = (body, marker) =>
  body.toLowerCase().includes(marker.toLowerCase());

/**
 * A public route must return 200 and contain every marker
 * (case-insensitive substring match on the raw HTML).
 */
async function checkPublicRoute(path, markers = []) {
  const name = `GET ${path} -> 200${markers.length ? ` + markers [${markers.join(", ")}]` : ""}`;
  let res;
  try {
    res = await get(path);
  } catch (err) {
    fail(name, `request error: ${err.cause?.message || err.message}`);
    return;
  }
  if (res.status !== 200) {
    fail(name, `got HTTP ${res.status}`);
    return;
  }
  const missing = markers.filter((m) => !includesCI(res.body, m));
  if (missing.length > 0) {
    fail(name, `missing marker(s): ${missing.join(", ")}`);
    return;
  }
  pass(name);
}

/** A protected route must bounce unauthenticated visitors to /login. */
async function checkRedirectsToLogin(path) {
  const name = `GET ${path} (unauthenticated) -> redirect to /login`;
  let res;
  try {
    res = await get(path);
  } catch (err) {
    fail(name, `request error: ${err.cause?.message || err.message}`);
    return;
  }
  const location = res.headers.get("location") || "";
  const isRedirect = res.status >= 300 && res.status < 400;
  if (!isRedirect) {
    fail(name, `expected 3xx redirect, got HTTP ${res.status}`);
    return;
  }
  // Location may be relative (/login?next=...) or absolute.
  let locationPath = location;
  try {
    locationPath = new URL(location, BASE_URL).pathname;
  } catch {
    /* keep raw value */
  }
  if (locationPath !== "/login") {
    fail(name, `redirects to "${location}" instead of /login`);
    return;
  }
  pass(name, `HTTP ${res.status} -> ${location}`);
}

async function checkNotFound(path) {
  const name = `GET ${path} (unknown route) -> 404`;
  let res;
  try {
    res = await get(path);
  } catch (err) {
    fail(name, `request error: ${err.cause?.message || err.message}`);
    return;
  }
  if (res.status !== 404) {
    fail(name, `got HTTP ${res.status}`);
    return;
  }
  pass(name);
}

async function main() {
  console.log(`Louis Agent smoke test — BASE_URL=${BASE_URL}\n`);

  // --- Public marketing / legal pages -------------------------------------
  await checkPublicRoute("/", ["Louis Agent"]);
  await checkPublicRoute("/pricing", [
    "Shuruaat",
    "Badhat",
    "Poora",
    "1,999",
    "6,999",
    "11,999",
  ]);
  await checkPublicRoute("/templates", ["template"]);
  await checkPublicRoute("/services/website", ["website"]);
  await checkPublicRoute("/services/whatsapp", ["whatsapp"]);
  await checkPublicRoute("/services/social-media", ["social"]);
  await checkPublicRoute("/services/ads", ["ads"]);
  await checkPublicRoute("/how-it-works", ["Louis Agent"]);
  await checkPublicRoute("/contact", ["<form"]);
  await checkPublicRoute("/terms", ["terms"]);
  await checkPublicRoute("/privacy", ["privacy"]);
  await checkPublicRoute("/refund", ["refund"]);

  // --- Auth pages render (server actions themselves: manual checklist) ----
  await checkPublicRoute("/login", ["<form"]);
  await checkPublicRoute("/signup", ["<form"]);

  // --- Published demo client site ------------------------------------------
  await checkPublicRoute("/site/demo-salon", []);

  // --- Protected areas bounce to /login when unauthenticated ---------------
  await checkRedirectsToLogin("/dashboard");
  await checkRedirectsToLogin("/admin");

  // --- Unknown routes are a real 404, not a soft-200 ------------------------
  await checkNotFound("/this-route-does-not-exist-qa-smoke");

  console.log(`\n${passed} passed, ${failed} failed (${passed + failed} checks)`);
  if (failed > 0) {
    console.log("Failing checks:");
    for (const name of failures) console.log(`  - ${name}`);
    console.log(
      "\nHint: is the app running and seeded? Start it (e.g. `npm run dev` " +
        "or `npm run start`) and re-run, or point BASE_URL at the right host.",
    );
    process.exit(1);
  }
  console.log("Smoke test OK. Authenticated flows: see docs/10-qa-checklist.md");
}

main().catch((err) => {
  console.error(`FAIL  smoke runner crashed — ${err.stack || err.message}`);
  process.exit(1);
});
