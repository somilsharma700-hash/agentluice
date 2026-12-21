// axe-core gate: runs axe in jsdom against fetched pages (dev only).
// Usage: BASE=http://localhost:3000 node scripts/a11y-check.mjs
// Fails (exit 1) on any serious/critical axe violation, or a missing
// skip link / <main id="main"> / lang / single <h1> on a checked page.
// jsdom has no layout, so contrast-by-pixel and 44px targets are NOT
// proven here — those rest on token maths + min-h-11 classes in code.
import { JSDOM } from "jsdom";
import axe from "axe-core";
const base = process.env.BASE || "http://localhost:3000";
const templateSlugs = [
  "salon-classic", "salon-signature", "restaurant-table", "clinic-care",
  "coaching-focus", "boutique-rail", "boutique-basic", "kirana-store", "gym-strength", "local-services",
];
const paths = [
  "/", "/plans", "/templates", "/builder", "/whatsapp", "/social-media",
  "/ads", "/geo", "/how-it-works", "/faq", "/contact", "/login", "/signup",
  ...templateSlugs.map((slug) => `/templates/${slug}`),
];
let failures = 0;
for (const path of paths) {
  let res;
  try { res = await fetch(base + path, { signal: AbortSignal.timeout(15000) }); }
  catch (e) { console.log(path, "FETCH FAIL", e.message); failures++; continue; }
  const html = await res.text();
  const dom = new JSDOM(html, { url: base + path, runScripts: "outside-only" });
  const doc = dom.window.document;
  const shell = [];
  if (res.status !== 200) shell.push(`status=${res.status}`);
  if (!doc.documentElement.lang) shell.push("no-lang");
  if (!doc.querySelector('a[href="#main"]')) shell.push("no-skip-link");
  if (!doc.querySelector('main#main')) shell.push("no-main#main");
  const h1s = doc.querySelectorAll("h1").length;
  if (h1s !== 1) shell.push(`h1-count=${h1s}`);
  dom.window.eval(axe.source);
  const results = await dom.window.axe.run(doc, { resultTypes: ["violations"] });
  const serious = results.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  const other = results.violations.filter((v) => !["serious", "critical"].includes(v.impact));
  console.log(path, "violations:", results.violations.length,
    "serious/critical:", serious.length, serious.map((v) => v.id).join(","),
    other.length ? `other: ${other.map((v) => `${v.id}(${v.impact})`).join(",")}` : "",
    shell.length ? `SHELL: ${shell.join(",")}` : "");
  failures += serious.length + shell.length;
}
console.log(failures ? `a11y-check FAIL (${failures})` : `a11y-check PASS (${paths.length} pages, 0 serious/critical)`);
process.exit(failures ? 1 : 0);
