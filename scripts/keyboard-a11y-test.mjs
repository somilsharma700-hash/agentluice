// Keyboard + screen-reader-readiness gate (Milestone 6 Slice A).
// Code-level checks only — this is NOT a real screen-reader user test.
// Usage: BASE_URL=http://localhost:3221 node scripts/keyboard-a11y-test.mjs
//   QA_PASSWORD / QA_ADMIN_EMAIL / QA_CLIENT_EMAIL override local QA logins
//   (defaults match scripts/density-shots.mjs disposable-DB accounts).
//   SHOTS_DIR=/path also writes focus-state screenshots (390 + 1440).
// Exits non-zero on any FAIL. Each check prints its evidence.
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = (process.env.BASE_URL || "http://localhost:3221").replace(/\/+$/, "");
const PASS = process.env.QA_PASSWORD || "LocalQaPass12345"; // disposable local QA DB only
const ADMIN = process.env.QA_ADMIN_EMAIL || "admin@agentluice.in";
const CLIENT = process.env.QA_CLIENT_EMAIL || "demo.glow-salon@example.com";
const SHOTS = process.env.SHOTS_DIR || "";
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

let pass = 0, fail = 0;
const check = (name, ok, evidence = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${evidence ? ` — ${evidence}` : ""}`);
  ok ? pass++ : fail++;
};

const focused = (page) => page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return { tag: "body", name: "", visible: false };
  const cs = getComputedStyle(el);
  const labelText = el.id ? document.querySelector(`label[for="${el.id}"]`)?.innerText : "";
  const name = (el.getAttribute("aria-label") || labelText || el.innerText || el.value ||
    el.getAttribute("placeholder") || el.title || "").trim().replace(/\s+/g, " ").slice(0, 60);
  return {
    tag: el.tagName.toLowerCase(), name, id: el.id || "",
    href: el.getAttribute("href") || "",
    inDialog: !!el.closest('[role="dialog"]'),
    inDrawer: !!el.closest("#admin-drawer"),
    inMobileNav: !!el.closest("#mobile-nav"),
    focusVisible: el.matches(":focus-visible"),
    visible: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none",
  };
});

async function tabSeq(page, n) {
  const seq = [];
  for (let i = 0; i < n; i++) { await page.keyboard.press("Tab"); seq.push(await focused(page)); }
  return seq;
}
const seqText = (seq) => seq.map((s) => `${s.tag}:${s.name || s.id || "?"}`).join(" > ");

async function structure(page, label) {
  const s = await page.evaluate(() => {
    const heads = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")]
      .filter((h) => h.getClientRects().length && getComputedStyle(h).visibility !== "hidden")
      .map((h) => ({ lvl: +h.tagName[1], text: h.innerText.trim().slice(0, 40) }));
    let skipped = "";
    for (let i = 1; i < heads.length; i++)
      if (heads[i].lvl > heads[i - 1].lvl + 1) skipped += ` h${heads[i - 1].lvl}->h${heads[i].lvl}("${heads[i].text}")`;
    const navs = [...document.querySelectorAll("nav")].filter((n) => n.getClientRects().length && getComputedStyle(n).visibility !== "hidden")
      .map((n) => n.getAttribute("aria-label") || "(unlabelled)");
    return {
      h1: document.querySelectorAll("h1").length, heads: heads.length, skipped,
      main: !!document.querySelector("main#main"), header: !!document.querySelector("header"),
      footer: !!document.querySelector("footer"), navs,
      dupNav: navs.filter((v, i) => navs.indexOf(v) !== i),
      unlabelledNav: navs.includes("(unlabelled)"),
    };
  });
  check(`${label}: one h1`, s.h1 === 1, `h1=${s.h1} headings=${s.heads}`);
  check(`${label}: heading order no skipped level`, !s.skipped, s.skipped || "clean");
  check(`${label}: main#main landmark`, s.main);
  check(`${label}: visible navs labelled + distinct`, !s.unlabelledNav && s.dupNav.length === 0,
    `navs=[${s.navs.join(", ")}]`);
  return s;
}

async function skipLink(page, label) {
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  await page.keyboard.press("Tab");
  const f = await focused(page);
  check(`${label}: first Tab = skip link, focus visible`,
    (f.href === "#main" || f.href === "#content") && /skip/i.test(f.name) && f.visible, JSON.stringify(f));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  const after = await focused(page);
  check(`${label}: skip link activates to main`, after.id === "main" || after.id === "content",
    JSON.stringify(after));
}

async function tabNames(page, label, n = 12) {
  const seq = await tabSeq(page, n);
  console.log(`  tab-seq ${label}: ${seqText(seq)}`);
  const unnamed = seq.filter((s) => s.tag !== "body" && !s.name);
  check(`${label}: ${n} tab stops all have accessible name`, unnamed.length === 0,
    unnamed.length ? JSON.stringify(unnamed) : "all named");
  const invisible = seq.filter((s) => s.tag !== "body" && s.focusVisible && !s.visible);
  check(`${label}: focus-visible indicator on tab stops`, invisible.length === 0,
    invisible.length ? JSON.stringify(invisible) : "outline/shadow present");
  return seq;
}

async function login(page, email, label) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2500);
  const ok = !page.url().includes("/login");
  check(`${label} login`, ok, page.url());
  return ok;
}

const browser = await chromium.launch();
try {
  // ---------- Public ----------
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  for (const [path, label] of [["/", "home"], ["/plans", "plans"], ["/login", "login"]]) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    const s = await structure(page, label);
    if (label !== "login") check(`${label}: header+footer landmarks`, s.header && s.footer);
    await skipLink(page, label);
    await tabNames(page, label);
  }
  // Login form labels
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  const labels = await page.evaluate(() =>
    [...document.querySelectorAll('input[type="email"],input[type="password"]')].map((i) => ({
      type: i.type, labelled: !!(i.id && document.querySelector(`label[for="${i.id}"]`)),
    })));
  check("login: email+password have <label for>", labels.length === 2 && labels.every((l) => l.labelled),
    JSON.stringify(labels));

  // Hero CTA focus screenshot (1440 + 390)
  for (const w of [1440, 390]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 900 });
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.querySelector('a[href="#plans-and-prices"]')?.focus());
    // keyboard-focus so :focus-visible applies: tab away and back
    await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
    const f = await focused(page);
    check(`home hero CTA focus-visible @${w}`, /plans and prices/i.test(f.name) && f.visible, JSON.stringify(f));
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/home-hero-cta-focus-${w}.png` });
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // Services dropdown (desktop details/summary)
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  let f;
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab"); f = await focused(page);
    if (f.tag === "summary" && /services/i.test(f.name)) break;
  }
  check("desktop nav: Services summary reachable by Tab", f?.tag === "summary", JSON.stringify(f));
  await page.keyboard.press("Enter"); await page.waitForTimeout(150);
  await page.keyboard.press("Tab"); f = await focused(page);
  check("Services dropdown: Tab moves into menu links", /builder|whatsapp/i.test(f.name), JSON.stringify(f));
  await page.keyboard.press("Escape"); await page.waitForTimeout(150);
  f = await focused(page);
  const detailsOpen = await page.evaluate(() => document.querySelector("details")?.open);
  check("Services dropdown: Esc closes + focus returns to summary",
    detailsOpen === false && f.tag === "summary", `open=${detailsOpen} focus=${JSON.stringify(f)}`);

  // Public palette Ctrl+K trap + return
  await page.evaluate(() => document.querySelector('a[href="#plans-and-prices"]')?.focus());
  await page.keyboard.press("Control+k"); await page.waitForTimeout(400);
  f = await focused(page);
  check("public palette: Ctrl+K opens, focus in search input", f.inDialog && f.tag === "input", JSON.stringify(f));
  let trapped = true;
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab"); f = await focused(page);
    if (!f.inDialog) trapped = false;
  }
  check("public palette: Tab trapped in dialog", trapped, JSON.stringify(f));
  await page.keyboard.press("Escape"); await page.waitForTimeout(250);
  f = await focused(page);
  check("public palette: Esc closes + focus returns to hero CTA",
    /plans and prices/i.test(f.name), JSON.stringify(f));

  // Mobile menu 390
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab"); f = await focused(page);
    if (/open menu/i.test(f.name)) break;
  }
  check("mobile menu: button reachable by Tab @390", /open menu/i.test(f?.name || ""), JSON.stringify(f));
  await page.keyboard.press("Enter"); await page.waitForTimeout(250);
  const expanded = await page.evaluate(() =>
    document.querySelector('[aria-controls="mobile-nav"]')?.getAttribute("aria-expanded"));
  await page.keyboard.press("Tab"); f = await focused(page);
  check("mobile menu: opens (aria-expanded) + Tab into nav",
    expanded === "true" && f.inMobileNav, `expanded=${expanded} focus=${JSON.stringify(f)}`);
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  f = await focused(page);
  const menuGone = await page.evaluate(() => !document.querySelector("#mobile-nav"));
  check("mobile menu: Esc closes + focus returns to button",
    menuGone && /open menu/i.test(f.name), `gone=${menuGone} focus=${JSON.stringify(f)}`);
  await ctx.close();

  // ---------- Admin ----------
  const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const ap = await actx.newPage();
  if (await login(ap, ADMIN, "admin")) {
    await ap.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await structure(ap, "admin overview");
    await skipLink(ap, "admin overview");
    await tabNames(ap, "admin overview");
    // Admin nav focus screenshot 1440: tab to a sidebar link
    await ap.evaluate(() => document.querySelector('nav[aria-label="Admin"] a')?.focus());
    await ap.keyboard.press("Shift+Tab"); await ap.keyboard.press("Tab");
    f = await focused(ap);
    check("admin nav link focus-visible @1440", f.visible && !!f.name, JSON.stringify(f));
    if (SHOTS) await ap.screenshot({ path: `${SHOTS}/admin-nav-focus-1440.png` });

    // Admin palette: focus trigger by Tab, open, trap, Esc return
    await ap.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    for (let i = 0; i < 30; i++) {
      await ap.keyboard.press("Tab"); f = await focused(ap);
      if (/jump to a screen/i.test(f.name)) break;
    }
    check("admin palette trigger reachable by Tab", /jump to a screen/i.test(f?.name || ""), JSON.stringify(f));
    await ap.keyboard.press("Enter"); await ap.waitForTimeout(350);
    f = await focused(ap);
    check("admin palette: opens, focus in search input", f.inDialog && f.tag === "input", JSON.stringify(f));
    trapped = true;
    for (let i = 0; i < 4; i++) {
      await ap.keyboard.press("Tab"); f = await focused(ap);
      if (!f.inDialog) trapped = false;
    }
    check("admin palette: Tab trapped in dialog", trapped, JSON.stringify(f));
    await ap.keyboard.press("Escape"); await ap.waitForTimeout(350);
    f = await focused(ap);
    check("admin palette: Esc closes + focus returns to trigger",
      /jump to a screen/i.test(f.name), JSON.stringify(f));

    // CRM list
    await ap.goto(`${BASE}/admin/crm`, { waitUntil: "networkidle" });
    await structure(ap, "admin CRM");
    await skipLink(ap, "admin CRM");
    await tabNames(ap, "admin CRM");
    const searchLabel = await ap.evaluate(() => {
      const i = document.querySelector('form[role="search"] input[name="q"]');
      return i ? !!(i.id && document.querySelector(`label[for="${i.id}"]`)) : "no-search-form";
    });
    check("admin CRM: search input labelled", searchLabel === true, String(searchLabel));

    // Drawer 390
    await ap.setViewportSize({ width: 390, height: 844 });
    await ap.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    for (let i = 0; i < 40; i++) {
      await ap.keyboard.press("Tab"); f = await focused(ap);
      if (/open admin menu/i.test(f.name)) break;
    }
    check("admin drawer: Menu button reachable by Tab @390",
      /open admin menu/i.test(f?.name || ""), JSON.stringify(f));
    await ap.keyboard.press("Enter"); await ap.waitForTimeout(400);
    f = await focused(ap);
    check("admin drawer: opens, focus moves inside (close button)",
      f.inDrawer && /close admin menu/i.test(f.name), JSON.stringify(f));
    if (SHOTS) await ap.screenshot({ path: `${SHOTS}/admin-drawer-open-390.png` });
    trapped = true; const drawerSeq = [];
    for (let i = 0; i < 25; i++) {
      await ap.keyboard.press("Tab"); f = await focused(ap);
      drawerSeq.push(f.name || f.tag);
      if (!f.inDrawer) { trapped = false; break; }
    }
    console.log(`  drawer tab-seq: ${drawerSeq.join(" > ")}`);
    check("admin drawer: Tab trapped (25 stops, wraps)", trapped, JSON.stringify(f));
    await ap.keyboard.press("Shift+Tab"); f = await focused(ap);
    check("admin drawer: Shift+Tab stays inside", f.inDrawer, JSON.stringify(f));
    await ap.keyboard.press("Escape"); await ap.waitForTimeout(300);
    f = await focused(ap);
    const drawerClosed = await ap.evaluate(() =>
      document.querySelector('[aria-controls="admin-drawer"]')?.getAttribute("aria-expanded"));
    check("admin drawer: Esc closes + focus returns to Menu",
      drawerClosed === "false" && /open admin menu/i.test(f.name),
      `expanded=${drawerClosed} focus=${JSON.stringify(f)}`);
    if (SHOTS) {
      await ap.setViewportSize({ width: 390, height: 844 });
      await ap.screenshot({ path: `${SHOTS}/admin-nav-focus-390.png` });
    }
  }
  await actx.close();

  // ---------- Client dashboard + builder ----------
  const cctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const cp = await cctx.newPage();
  if (await login(cp, CLIENT, "client")) {
    await cp.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
    await structure(cp, "dashboard home");
    await skipLink(cp, "dashboard home");
    await tabNames(cp, "dashboard home");
    await cp.goto(`${BASE}/dashboard/builder`, { waitUntil: "networkidle" });
    await structure(cp, "builder list");
    await skipLink(cp, "builder list");
    await tabNames(cp, "builder list", 16);
    // Sidebar + mobile nav precede content in DOM, so the editor entry
    // can be many stops in; search up to 60 and report the count.
    let editor = null, editorStops = 0;
    for (let i = 0; i < 140; i++) {
      await cp.keyboard.press("Tab"); const s = await focused(cp); editorStops++;
      if (/\/dashboard\/builder\//.test(s.href)) { editor = s; break; }
    }
    check("builder list: editor entry reachable by Tab", !!editor,
      editor ? `after ${editorStops} more stops: ${JSON.stringify(editor)}` : "no editor link in 156 tab stops");
    if (!editor) {
      // Known defect class: editor links inside a closed <details> are
      // visually shown (sm:block) but not focusable. Still structure-
      // check the editor by direct navigation; tab FAIL above stands.
      const href = await cp.evaluate(() =>
        document.querySelector('a[href^="/dashboard/builder/"]')?.getAttribute("href"));
      if (href) {
        await cp.goto(BASE + href, { waitUntil: "networkidle" });
        console.log(`  builder editor direct-nav (tab entry FAILED above): ${cp.url()}`);
        await structure(cp, "builder editor (direct nav)");
        await skipLink(cp, "builder editor (direct nav)");
      }
    }
    if (editor) {
      // Re-tab to it and open with Enter
      await cp.goto(`${BASE}/dashboard/builder`, { waitUntil: "networkidle" });
      for (let i = 0; i < 160; i++) {
        await cp.keyboard.press("Tab"); f = await focused(cp);
        if (/\/dashboard\/builder\//.test(f.href)) break;
      }
      await cp.keyboard.press("Enter"); await cp.waitForTimeout(2500);
      check("builder editor: opens via keyboard Enter",
        /\/dashboard\/builder\//.test(cp.url()), cp.url());
      await structure(cp, "builder editor");
    }
  }
  await cctx.close();
} finally {
  await browser.close();
}
console.log(`\nkeyboard-a11y: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
