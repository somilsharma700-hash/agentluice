// Builder flow timing — honest measurement, system time only.
// Times each server step of template -> details -> generate -> suggestion
// -> publish -> public page against a running local server (BASE_URL).
// Human reading/typing time is NOT included and NOT estimated here; the
// PDF "~9 minute" target stays unproven for a real owner until a human
// run is timed. This script proves only that the system side is fast.
import { ok, summary, jar, req, formId, act, loc, dec, signup } from "./test-helpers.mjs";
const stamp = Date.now();
const steps = [];
async function timed(name, fn) {
  const t0 = performance.now();
  const out = await fn();
  const ms = Math.round(performance.now() - t0);
  steps.push([name, ms]);
  console.log(`TIME ${name}: ${ms}ms`);
  return out;
}

async function main() {
  const A = jar();
  await signup(A, `timing-${stamp}@test.in`);
  // Website plan active (publish gate) — setup, not part of builder timing.
  let html = await (await req(A, "/checkout?plan=website&billing=MONTHLY")).text();
  await act(A, "/checkout?plan=website&billing=MONTHLY", formId(html, 'name="plan"'),
    { plan: "website", billing: "MONTHLY", idem: `timing-${stamp}` });

  const total0 = performance.now();
  html = await timed("open templates", async () => (await req(A, "/templates")).text());
  ok("templates load", html.includes("Website templates"));
  html = await timed("open builder (template chosen)", async () =>
    (await req(A, "/dashboard/builder?template=salon-classic")).text());
  ok("builder form present", html.includes('name="services"'));
  const r = await timed("submit details -> generate draft", () =>
    act(A, "/dashboard/builder?template=salon-classic", formId(html, 'name="services"'),
      { template: "salon-classic", name: "Timing Salon", category: "Salon & Spa", city: "Jaipur",
        phone: "9999999999", whatsapp: "9999999999", services: "Haircut\nFacial", idem: `timing-site-${stamp}` }));
  const sitePath = loc(r).split("?")[0];
  const siteId = sitePath.split("/").pop();
  ok("draft generated", /\/dashboard\/builder\/.+/.test(sitePath), loc(r));
  html = await timed("open draft review", async () => (await req(A, sitePath)).text());
  ok("suggestion cards present", /suggestion/i.test(html));
  const sugId = formId(html, 'name="suggestion"');
  const sugVal = html.match(/name="suggestion" value="([^"]+)"/)?.[1];
  if (sugId && sugVal) {
    const rs = await timed("apply one suggestion", () =>
      act(A, sitePath, sugId, { siteId, suggestion: [sugVal] }));
    ok("suggestion applied", rs.status < 400, String(rs.status));
    html = await (await req(A, sitePath)).text();
  } else ok("suggestion applied", false, "no suggestion form found");
  const rp = await timed("publish", () => act(A, sitePath, formId(html, "Publish website"), { siteId }));
  ok("published", dec(rp).includes("Published"), loc(rp));
  html = await (await req(A, sitePath)).text();
  const live = html.match(/\/site\/([a-z0-9-]+)/)?.[1];
  const pub = await timed("public site loads", () => req(null, `/site/${live}`));
  ok("public site 200", pub.status === 200 && (await pub.text()).includes("Timing Salon"));
  const total = Math.round(performance.now() - total0);
  console.log(`TIME total system time (templates -> public): ${total}ms`);
  console.log("NOTE human reading/typing time excluded; 9-minute owner target NOT proven by this script.");
  summary();
}
main().catch((e) => { console.error(e); process.exit(1); });
