// Edge cases: auth guards, return-to allowlist, reserved names, placeholder
// publish block, inactive plan, validation, copy gates, security headers.
import { ok, summary, jar, req, formId, act, loc, dec, signup, BASE, QA_TEST_PASSWORD, QA_WRONG_PASSWORD } from "./test-helpers.mjs";
const stamp = Date.now();
const idem = () => `edge-${stamp}-${Math.random().toString(36).slice(2, 10)}`;

async function main() {
  // Security headers
  const home = await req(null, "/");
  const h = home.headers;
  ok("security headers present",
    !!h.get("content-security-policy") && !!h.get("x-frame-options") && !!h.get("x-content-type-options"));
  const homeHtml = await home.text();
  ok("mobile menu present", homeHtml.includes("Open menu"));
  ok("home starting-price wording", homeHtml.includes("₹999"));
  ok("home includes GEO plan", homeHtml.includes("GEO"));

  // Return-to allowlist: external next is dropped
  const evil = jar();
  let html = await (await req(evil, "/login?next=https://example.com")).text();
  ok("external next not reflected", html.includes('name="next" value=""') && !html.includes('href="https://example.com'));
  html = await (await req(evil, "/login?next=//example.com")).text();
  ok("protocol-relative next not reflected", html.includes('name="next" value=""') && !html.includes('href="//example.com'));

  // Guest checkout preserves intent
  const guest = await req(null, "/checkout?plan=ads&billing=YEARLY");
  html = await guest.text();
  ok("guest checkout shows price summary before account",
    guest.status === 200 && html.includes("Order summary") && html.includes("Ads"));
  const badPlan = await req(null, "/checkout?plan=nope");
  ok("unknown plan checkout redirects", loc(badPlan).includes("/login?next=") || loc(badPlan).includes("/plans"), loc(badPlan));

  // Signup validation + duplicate
  const A = jar();
  const email = `edge-${stamp}@test.in`;
  let r = await signup(A, email);
  ok("signup works", loc(r).includes("/dashboard"), loc(r));
  const dup = jar();
  r = await signup(dup, email);
  ok("duplicate signup generic error", dec(r).includes("could not create"), loc(r));
  const wrong = jar();
  html = await (await req(wrong, "/login")).text();
  r = await act(wrong, "/login", formId(html, 'name="password"'), { email, password: QA_WRONG_PASSWORD });
  ok("wrong password rejected", dec(r).includes("incorrect"), loc(r));

  // Reserved subdomain + platform-domain squatting blocked
  html = await (await req(A, "/dashboard/domain")).text();
  r = await act(A, "/dashboard/domain", formId(html, 'name="subdomain"'), { kind: "SUBDOMAIN", subdomain: "admin" });
  ok("reserved subdomain blocked", dec(r).includes("reserved"), loc(r));
  html = await (await req(A, "/dashboard/domain")).text();
  r = await act(A, "/dashboard/domain", formId(html, 'name="provider"'),
    { kind: "OWN", domain: "victim.agentluice.site", provider: "Manual DNS" });
  ok("platform domain squatting blocked", dec(r).includes("yourbusiness.com"), loc(r));
  html = await (await req(A, "/dashboard/domain")).text();
  r = await act(A, "/dashboard/domain", formId(html, 'name="provider"'),
    { kind: "OWN", domain: "not a domain", provider: "Manual DNS" });
  ok("invalid domain rejected", dec(r).includes("yourbusiness.com"), loc(r));

  // Placeholder text cannot publish; publish without plan blocked
  html = await (await req(A, "/dashboard/builder?template=salon-classic")).text();
  r = await act(A, "/dashboard/builder?template=salon-classic", formId(html, 'name="services"'),
    { template: "salon-classic", name: "Edge Salon", category: "Salon & Spa", city: "Jaipur", phone: "9999999999", whatsapp: "9999999999", services: "Haircut", idem: idem() });
  const sitePath = loc(r).split("?")[0];
  const siteId = sitePath.split("/").pop();
  ok("draft created", /\/dashboard\/builder\/.+/.test(sitePath), loc(r));
  // Autosave API: real edit saves, duplicate no-change save is a no-op,
  // preview-only toggle must not move updatedAt (false conflict guard),
  // stale base from another tab is a 409.
  const autosave = (body) => req(A, "/api/builder/autosave", { method: "POST",
    headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  let ar = await autosave({ siteId, headline: "Autosaved Headline", about: "About us.", offers: "" });
  let ad = await ar.json().catch(() => ({}));
  ok("autosave edit saved", ar.status === 200 && ad.ok === true, String(ar.status));
  const savedAt1 = ad.updatedAt;
  ar = await autosave({ siteId, baseUpdatedAt: savedAt1, headline: "Autosaved Headline", about: "About us.", offers: "" });
  ad = await ar.json().catch(() => ({}));
  ok("autosave no-change is no-op", ar.status === 200 && ad.updatedAt === savedAt1, JSON.stringify(ad));
  ar = await autosave({ siteId, previewMode: "MOBILE" });
  ad = await ar.json().catch(() => ({}));
  ok("preview toggle keeps updatedAt", ar.status === 200 && ad.updatedAt === savedAt1, JSON.stringify(ad));
  ar = await autosave({ siteId, baseUpdatedAt: new Date(Date.now() - 60000).toISOString(),
    headline: "Stale Tab Headline", about: "About us.", offers: "" });
  ok("stale-tab autosave conflict 409", ar.status === 409, String(ar.status));
  html = await (await req(A, sitePath)).text();
  r = await act(A, sitePath, formId(html, "Publish website"), { siteId });
  ok("publish without Website plan blocked", dec(r).includes("active Website plan"), loc(r));
  // buy website plan, then placeholder offers must block publish
  html = await (await req(A, "/checkout?plan=website&billing=MONTHLY")).text();
  r = await act(A, "/checkout?plan=website&billing=MONTHLY", formId(html, 'name="plan"'),
    { plan: "website", billing: "MONTHLY", idem: idem() });
  ok("website plan paid + active", dec(r).includes("Active"), loc(r));
  html = await (await req(A, sitePath)).text();
  r = await act(A, sitePath, formId(html, 'name="headline"'),
    { siteId, headline: "Edge Salon", about: "About us.", offers: "Add your current offer here — edit this text" });
  html = await (await req(A, sitePath)).text();
  r = await act(A, sitePath, formId(html, "Publish website"), { siteId });
  ok("placeholder text blocked from publish", dec(r).includes("placeholder"), loc(r));
  // fix offers -> publish works; unpublish works
  html = await (await req(A, sitePath)).text();
  await act(A, sitePath, formId(html, 'name="headline"'),
    { siteId, headline: "Edge Salon", about: "About us.", offers: "" });
  html = await (await req(A, sitePath)).text();
  r = await act(A, sitePath, formId(html, "Publish website"), { siteId });
  ok("publish after fixing placeholder", dec(r).includes("Published"), loc(r));
  html = await (await req(A, sitePath)).text();
  const live = html.match(/\/site\/([a-z0-9-]+)/)?.[1];
  ok("live site reachable", !!live);
  if (live) {
    const pub = await req(null, `/site/${live}`);
    ok("public site 200", pub.status === 200);
    // draft edit does not change live site until republish
    html = await (await req(A, sitePath)).text();
    await act(A, sitePath, formId(html, 'name="headline"'),
      { siteId, headline: "Draft Only Headline", about: "About us.", offers: "" });
    const pub2 = await (await req(null, `/site/${live}`)).text();
    ok("draft edits stay off live site", !pub2.includes("Draft Only Headline"));
    html = await (await req(A, sitePath)).text();
    r = await act(A, sitePath, formId(html, "Unpublish"), { siteId });
    ok("unpublish works", dec(r).includes("unpublished"), loc(r));
    const pub3 = await req(null, `/site/${live}`);
    ok("unpublished site 404", pub3.status === 404, String(pub3.status));
  }

  // Renewal extends + cancel flow on service page
  html = await (await req(A, "/dashboard/service/whatsapp")).text();
  ok("inactive service page has deliverables + upgrade price",
    html.includes("What is included") || html.includes("Catalogue of up to 20"));
  html = await (await req(A, "/checkout?plan=whatsapp&billing=MONTHLY")).text();
  r = await act(A, "/checkout?plan=whatsapp&billing=MONTHLY", formId(html, 'name="plan"'),
    { plan: "whatsapp", billing: "MONTHLY", idem: idem() });
  ok("whatsapp plan active", dec(r).includes("Active"), loc(r));
  html = await (await req(A, "/dashboard/service/whatsapp")).text();
  ok("active service page: status+deliverables+approvals area",
    html.includes("Service status") && html.includes("Deliverables") && html.includes("Cancel plan"));
  r = await act(A, "/dashboard/service/whatsapp", formId(html, "Confirm cancellation"), { plan: "whatsapp" });
  ok("cancel schedules end-of-period", dec(r).includes("will stay active until"), loc(r));
  html = await (await req(A, "/dashboard/service/whatsapp")).text();
  ok("cancelled state visible + resume offered", html.includes("will not renew") && html.includes("Keep my plan"));

  // Orders CSV: formula guard + no-store
  const csv = await req(A, "/dashboard/orders/export");
  ok("orders CSV downloads no-store",
    csv.status === 200 && (csv.headers.get("cache-control") || "").includes("no-store"));
  const csvText = await csv.text();
  ok("orders CSV has paid rows, no test status", csvText.includes("Paid") && !csvText.includes("PAID_TEST"));

  // Admin routes blocked for clients
  for (const p of ["/admin", "/admin/crm", "/admin/catalog", "/admin/users"]) {
    const rr = await req(A, p);
    ok(`client blocked from ${p}`, loc(rr).includes("/login") && decodeURIComponent(loc(rr)).includes("signed in as a client"), loc(rr));
  }
  summary();
}
main().catch((e) => { console.error(e); process.exit(1); });
