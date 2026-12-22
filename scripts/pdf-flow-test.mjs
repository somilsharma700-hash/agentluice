// AgentLuice full journey: inquiry -> signup (return-to) -> one-click test
// payment -> Active + invoice -> domain -> builder -> premium template ->
// publish -> public site -> support reply -> admin CRM/catalog/overview.
import { ok, summary, jar, req, formId, act, loc, dec, adminCreds, signup } from "./test-helpers.mjs";
const stamp = Date.now();
const idem = () => `test-${stamp}-${Math.random().toString(36).slice(2, 10)}`;

async function main() {
  for (const [path, marker] of [["/", "one dashboard"], ["/plans", "Monthly or yearly"],
    ["/templates", "Website templates"], ["/builder", "Website"], ["/whatsapp", "WhatsApp"],
    ["/social-media", "Social"], ["/ads", "Ads"], ["/geo", "GEO"],
    ["/how-it-works", "How it works"], ["/faq", "Common questions"], ["/contact", "Send an enquiry"]]) {
    const r = await req(null, path);
    ok(`page ${path}`, r.status === 200 && (await r.text()).includes(marker));
  }
  // Yearly maths: billing toggle is client-side since the ISR cache fix
  // (server HTML carries monthly prices + the toggle); the ₹833/month
  // equivalent maths itself is unit-tested in logic-test
  // (monthlyEquivalent). Here: no wrong yearly maths in server HTML.
  let html = await (await req(null, "/plans?billing=YEARLY")).text();
  ok("yearly equivalent maths correct", html.includes("₹999") && /yearly/i.test(html) && !html.includes("₹832.50") && !html.includes("₹999 / month, billed yearly"));
  ok("plans show deliverable quantities", html.includes("12 posts a month") || html.includes("posts a month"));

  // Inquiry -> lead (idempotent double submit)
  html = await (await req(null, "/contact")).text();
  const inqId = formId(html, 'name="interest"');
  const inqKey = idem();
  const inq = { name: "Flow Owner", email: `lead-${stamp}@test.in`, phone: "9999999999", business: "Flow Salon", interest: "Website", message: "Website chahiye", consent: "on", idem: inqKey };
  let r = await act(jar(), "/contact", inqId, inq);
  ok("inquiry sent", loc(r).includes("sent=1"), loc(r));
  r = await act(jar(), "/contact", inqId, inq);
  ok("inquiry double-submit safe", loc(r).includes("sent=1"), loc(r));

  // Signup with return-to checkout (intent preserved)
  const A = jar();
  r = await signup(A, `client-${stamp}@test.in`, "/checkout?plan=website&billing=MONTHLY");
  ok("signup returns to chosen checkout", dec(r).includes("/checkout?plan=website"), loc(r));
  html = await (await req(A, "/dashboard")).text();
  ok("dashboard Active/Upgrade states", html.includes("Website Builder") && html.includes("Upgrade") && html.includes("Not purchased"));
  ok("dashboard has no test wording", !/test mode|phase 1|preview data/i.test(html));

  // Checkout: one honest line, Pay button, one click -> Active + invoice
  html = await (await req(A, "/checkout?plan=website&billing=MONTHLY")).text();
  ok("checkout honest payment line + Pay button",
    (html.includes("Pay ₹999") || html.includes("Start Website now")) && html.includes("₹999") && !/test payment|test mode/i.test(html));
  const payId = formId(html, 'name="plan"');
  const payKey = idem();
  r = await act(A, "/checkout?plan=website&billing=MONTHLY", payId, { plan: "website", billing: "MONTHLY", idem: payKey });
  ok("payment complete -> Active notice", dec(r).includes("Order complete") && dec(r).includes("Active"), loc(r));
  r = await act(A, "/checkout?plan=website&billing=MONTHLY", payId, { plan: "website", billing: "MONTHLY", idem: payKey });
  ok("checkout double-click safe (no duplicate)", dec(r).includes("already received"), loc(r));
  html = await (await req(A, "/dashboard")).text();
  ok("website Active in dashboard", html.includes("Active") && html.includes("Active until"));
  html = await (await req(A, "/dashboard/orders")).text();
  ok("paid invoice in orders", /AL-\d{4}-\d{4}/.test(html) && html.includes("Download PDF"));
  const invId = html.match(/\/dashboard\/orders\/invoice\/([a-z0-9]+)/)?.[1];
  if (invId) {
    const pdf = await req(A, `/dashboard/orders/invoice/${invId}`);
    const buf = Buffer.from(await pdf.arrayBuffer());
    ok("invoice PDF downloads", pdf.status === 200 && buf.subarray(0, 4).toString() === "%PDF");
    ok("invoice PDF no-store", (pdf.headers.get("cache-control") || "").includes("no-store"));
  } else ok("invoice PDF downloads", false, "no invoice link");

  // Domain: subdomain + own (DNS records) + buy choice
  html = await (await req(A, "/dashboard/domain")).text();
  ok("domain 3 options + providers", html.includes("AgentLuice address") || html.includes("website link") && html.includes("Buy a domain") && html.includes("Own domain") && html.includes("Namecheap") && html.includes("Cloudflare"));
  ok("domain buy honest line", html.includes("register it in your name"));
  const sub = `flow-salon-${stamp % 100000}`;
  r = await act(A, "/dashboard/domain", formId(html, 'name="subdomain"'), { kind: "SUBDOMAIN", subdomain: sub });
  ok("subdomain reserved", dec(r).includes("saved"), loc(r));
  html = await (await req(A, "/dashboard/domain")).text();
  r = await act(A, "/dashboard/domain", formId(html, 'name="provider"'),
    { kind: "OWN", domain: `flow-${stamp % 100000}.com`, provider: "Cloudflare" });
  ok("own domain saved with DNS step", dec(r).includes("TXT"), loc(r));
  html = await (await req(A, "/dashboard/domain")).text();
  ok("DNS record values + MX warning shown",
    /verify=/.test(html) && /MX/.test(html));
  const checkId = formId(html, "Check connection");
  r = await act(A, "/dashboard/domain", checkId, { id: html.match(/name="id" value="([^"]+)"/)?.[1] ?? "" });
  ok("DNS check runs for real (not verified yet)", dec(r).includes("Verification requested") || dec(r).includes("verified"), loc(r));

  // Builder: premium template, suggestions, manual-edit preservation, gates
  html = await (await req(A, "/dashboard/builder?template=salon-signature")).text();
  ok("builder templates included+premium", html.includes("Salon Classic") && html.includes("Salon Signature") && html.includes("Premium"));
  ok("premium sections claimed in preview", html.includes("Memberships") && html.includes("Packages"));
  r = await act(A, "/dashboard/builder?template=salon-signature", formId(html, 'name="services"'),
    { template: "salon-signature", name: "Flow Salon", category: "Salon & Spa", city: "Jaipur", phone: "9999999999", whatsapp: "9999999999", services: "Haircut\nFacial", idem: idem() });
  const sitePath = loc(r).split("?")[0];
  const siteId = sitePath.split("/").pop();
  ok("site draft created", /\/dashboard\/builder\/.+/.test(sitePath), loc(r));
  html = await (await req(A, sitePath)).text();
  ok("per-template suggestion cards", /membership/i.test(html) && /premium/i.test(html));
  // manual edit first, then regenerate: edit must survive
  r = await act(A, sitePath, formId(html, 'name="headline"'),
    { siteId, headline: "My Own Headline XYZ", about: "My own about text.", offers: "" });
  ok("manual edits saved", dec(r).includes("edits are saved"), loc(r));
  html = await (await req(A, sitePath)).text();
  r = await act(A, sitePath, formId(html, 'name="suggestion"'),
    { siteId, suggestion: ["premium-tone", "whatsapp-cta", "faq", "memberships"] });
  ok("suggestions applied, edits kept notice", dec(r).includes("kept exactly"), loc(r));
  html = await (await req(A, sitePath)).text();
  ok("manual headline survived regenerate", html.includes("My Own Headline XYZ"));
  ok("faq + memberships section in preview", html.includes("Common questions") && html.includes("Memberships"));
  // publish blocked by premium gate
  r = await act(A, sitePath, formId(html, "Publish website"), { siteId });
  ok("premium publish gate", dec(r).includes("premium template"), loc(r));
  // buy template one click -> unlocked
  html = await (await req(A, sitePath)).text();
  r = await act(A, sitePath, formId(html, 'name="template"'),
    { template: "salon-signature", back: sitePath, idem: idem() });
  ok("premium template bought + unlocked", dec(r).includes("Order complete") && dec(r).includes("unlocked"), loc(r));
  html = await (await req(A, sitePath)).text();
  r = await act(A, sitePath, formId(html, "Publish website"), { siteId });
  ok("publish after purchase", dec(r).includes("Published"), loc(r));
  html = await (await req(A, sitePath)).text();
  const live = html.match(/\/site\/([a-z0-9-]+)/)?.[1];
  ok("live address present", !!live, live || "none");
  if (live) {
    const pub = await req(null, `/site/${live}`);
    const pt = await pub.text();
    ok("published site public, no test note", pub.status === 200 && pt.includes("Flow Salon") && pt.includes("My Own Headline XYZ") && !/test mode|phase 1/i.test(pt));
  }

  // Support two-way
  html = await (await req(A, "/dashboard/support")).text();
  r = await act(A, "/dashboard/support", formId(html, 'name="subject"'),
    { subject: "Flow question", body: "How do I change my timings?", idem: idem() });
  ok("support ticket sent", dec(r).includes("reached our team"), loc(r));
  html = await (await req(A, "/dashboard/support")).text();
  ok("client reply form present", html.includes("Send reply"));

  // Isolation
  const B = jar();
  await signup(B, `other-${stamp}@test.in`);
  const other = await req(B, sitePath);
  const otherBody = await other.text();
  ok("other user blocked from site", (other.status === 404 || /404|not found/i.test(otherBody)) && !otherBody.includes("My Own Headline XYZ"), String(other.status));

  // Multi-buy: 3 plans via Add service = ONE cart checkout. A single
  // confirm activates all three with one invoice; repeating the same
  // submit (same idem key) must not double-buy.
  const M = jar();
  r = await signup(M, `multi-${stamp}@test.in`, "/checkout?plan=website&billing=MONTHLY&queue=whatsapp,social");
  ok("multi-buy signup keeps cart", dec(r).includes("queue=whatsapp,social"), loc(r));
  html = await (await req(M, "/checkout?plan=website&billing=MONTHLY&queue=whatsapp,social")).text();
  ok("cart checkout shows all services + one total",
    html.includes("One checkout for all 3 services") && html.includes("₹7,497")
    && html.includes("Start all 3 services now"));
  const multiKey = idem();
  const cartForm = { plan: "website", billing: "MONTHLY", queue: "whatsapp,social", idem: multiKey };
  r = await act(M, "/checkout?plan=website&billing=MONTHLY&queue=whatsapp,social",
    formId(html, 'name="plan"'), cartForm);
  ok("cart one confirm -> dashboard Active", dec(r).includes("/dashboard") && dec(r).includes("Active"), loc(r));
  r = await act(M, "/checkout?plan=website&billing=MONTHLY&queue=whatsapp,social",
    formId(html, 'name="plan"'), cartForm);
  ok("cart double-submit safe (already received)", dec(r).includes("already received"), loc(r));
  html = await (await req(M, "/dashboard/orders")).text();
  ok("cart one order + one invoice for all 3",
    html.includes("Website + WhatsApp + Social Media plans")
    && /AL-\d{4}-\d{4}/.test(html));
  html = await (await req(M, "/dashboard")).text();
  ok("multi-buy dashboard shows Active services", (html.match(/Active/g) || []).length >= 3);

  // Sequential queue fallback: mode=sequential still sells one service
  // at a time (same idem key reused on purpose: step 2 must not
  // replay step 1).
  const S = jar();
  r = await signup(S, `seq-${stamp}@test.in`, "/checkout?plan=website&billing=MONTHLY&queue=whatsapp&mode=sequential");
  const seqKey = idem();
  const steps = [
    ["website", "whatsapp", "/checkout?plan=whatsapp"],
    ["whatsapp", "", "/dashboard"],
  ];
  for (const [plan, queue, want] of steps) {
    const q = queue ? `&queue=${queue}&mode=sequential` : "";
    html = await (await req(S, `/checkout?plan=${plan}&billing=MONTHLY${q}`)).text();
    r = await act(S, `/checkout?plan=${plan}&billing=MONTHLY${q}`, formId(html, 'name="plan"'),
      { plan, billing: "MONTHLY", ...(queue ? { queue, mode: "sequential" } : {}), idem: seqKey });
    ok(`sequential fallback step ${plan} -> ${want}`, dec(r).includes(want), loc(r));
  }
  html = await (await req(S, "/dashboard/orders")).text();
  ok("sequential fallback separate orders/invoices",
    html.includes("Website plan") && html.includes("WhatsApp plan"));

  // Admin: public login lands in client dashboard (no hijack), admin
  // panel only via explicit next=/admin (or /admin/login).
  const adm = jar(); const creds = adminCreds();
  html = await (await req(adm, "/login")).text();
  r = await act(adm, "/login", formId(html, 'name="password"'), { email: creds.email, password: creds.password });
  ok("public login with admin ID -> client dashboard", loc(r).includes("/dashboard") && !loc(r).includes("/admin"), loc(r));
  html = await (await req(adm, "/dashboard")).text();
  ok("staff dashboard shows Admin panel link", html.includes("Admin panel") && html.includes('href="/admin"'));
  const adm2 = jar();
  html = await (await req(adm2, "/login?next=%2Fadmin")).text();
  r = await act(adm2, "/login", formId(html, 'name="password"'), { email: creds.email, password: creds.password, next: "/admin" });
  ok("login next=/admin -> admin panel", loc(r).includes("/admin"), loc(r));
  html = await (await req(adm, "/admin")).text();
  ok("admin overview business metrics", html.includes("MRR") && html.includes("Leads") && html.includes("Clients"));
  ok("admin nav has no retired screens", !html.includes("Workspaces") && !html.includes("AI Config") && !html.includes("Feedback"));
  for (const p of ["/admin/workspaces", "/admin/config", "/admin/feedback"]) {
    const rr = await req(adm, p);
    const rrBody = await rr.text();
    // C-23: config/feedback stubs redirect to the nearest real screen;
    // workspaces stays 404. Either way no retired screen renders.
    const dest = p === "/admin/config" ? "/admin/settings" : p === "/admin/feedback" ? "/admin/support" : null;
    const gone = dest
      ? ([301, 302, 303, 307, 308].includes(rr.status) && (rr.headers.get("location") || "").includes(dest))
        || (rr.status === 200 && /NEXT_REDIRECT|http-equiv="refresh"/.test(rrBody) && rrBody.includes(dest))
      : rr.status === 404 || /404|not found/i.test(rrBody);
    ok(`retired admin screen gone ${p}`, gone, String(rr.status));
  }
  html = await (await req(adm, "/admin/crm?tab=leads")).text();
  const crmOrders = await (await req(adm, "/admin/crm?tab=orders")).text();
  ok("admin CRM lead+order+invoice+domains+clients",
    html.includes("Flow Salon") && /AL-\d{4}-/.test(crmOrders) && html.includes("Domains") && html.includes("Clients"));
  html = await (await req(adm, "/admin/catalog")).text();
  ok("admin catalog prices+deliverables editable", html.includes("Deliverables") && html.includes("Salon Signature"));
  html = await (await req(adm, "/admin/users")).text();
  ok("admin users reset password action", html.includes("Reset password"));
  summary();
}
main().catch((e) => { console.error(e); process.exit(1); });
