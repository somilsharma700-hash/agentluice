#!/usr/bin/env node
const BASE = (process.env.BASE_URL || "http://localhost:3100").replace(/\/+$/, "");
let p = 0, f = 0;
const pages = [
  ["/", "one dashboard"], ["/plans", "Monthly or yearly"], ["/templates", "Website templates"],
  ["/builder", "Website"], ["/whatsapp", "WhatsApp"], ["/social-media", "Social"],
  ["/ads", "Ads"], ["/geo", "GEO"], ["/how-it-works", "How it works"],
  ["/faq", "Common questions"], ["/about", "growth team for local businesses"], ["/contact", "Send an enquiry"], ["/trust", "Clear rules"],
  ["/login", "Welcome back"], ["/signup", "Get started"], ["/forgot", "Forgot your password"],
  ["/privacy", "Privacy"], ["/terms", "Terms"],
];
for (const [path, marker] of pages) {
  const r = await fetch(BASE + path); const t = await r.text();
  const okk = r.status === 200 && t.includes(marker);
  console.log(`${okk ? "PASS" : "FAIL"} ${path}`); okk ? p++ : f++;
  // Copy gate: no testing-phase wording on any public screen.
  const clean = !/test mode|phase 1|preview data|simulated/i.test(t);
  console.log(`${clean ? "PASS" : "FAIL"} ${path} copy clean`); clean ? p++ : f++;
}
const loginHtml = await (await fetch(BASE + "/login")).text();
const noAdmin = !loginHtml.includes("admin@agentluice.in") && !/Admin@/.test(loginHtml);
console.log(`${noAdmin ? "PASS" : "FAIL"} /login has no admin credentials`); noAdmin ? p++ : f++;
const dash = await fetch(BASE + "/dashboard", { redirect: "manual" });
const loc = dash.headers.get("location") || "";
const okk = loc.includes("/login") && decodeURIComponent(loc).includes("next=/dashboard");
console.log(`${okk ? "PASS" : "FAIL"} /dashboard unauth redirect with return-to`); okk ? p++ : f++;
const nf = await fetch(BASE + "/no-such-page-xyz");
console.log(`${nf.status === 404 ? "PASS" : "FAIL"} unknown page 404`); nf.status === 404 ? p++ : f++;
const forgotPhish = await (await fetch(BASE + "/forgot?dev=https://example.com/phish")).text();
const noPhish = !forgotPhish.includes("example.com/phish");
console.log(`${noPhish ? "PASS" : "FAIL"} /forgot dev param cannot inject link`); noPhish ? p++ : f++;
// Regression guards (19 Dec defect round): defects must not return silently.
const guard = (name, okk) => { console.log(`${okk ? "PASS" : "FAIL"} guard: ${name}`); okk ? p++ : f++; };
const plansHtml = await (await fetch(BASE + "/plans")).text();
for (const slug of ["website", "whatsapp", "social", "ads", "geo"])
  guard(`/plans has detailed card plan-${slug}`, plansHtml.includes(`id="plan-${slug}"`));
guard("/plans numbering 01-05", ["01", "02", "03", "04", "05"].every((n) => plansHtml.includes(`>${n}<`)));
guard("/plans no invented bundles", !/Growth|Complete/.test(plansHtml.replace(/Complete payment/g, "")));
const templatesHtml = await (await fetch(BASE + "/templates")).text();
guard("/templates see-all control prominent", /See all \d+ templates/.test(templatesHtml));
const geoHtml = await (await fetch(BASE + "/geo")).text();
guard("/geo H1 plain, not old DB tagline", geoHtml.includes("Be found correctly on Google and in AI answers") && !geoHtml.includes("Help search and AI tools describe your business correctly"));
guard("/templates premium price on card", /Premium · ₹[\d,]+ one-time/.test(templatesHtml));
guard("/templates included label on card", templatesHtml.includes("Included with Website plan"));
const loginGuardHtml = await (await fetch(BASE + "/login")).text();
guard("/login divider label clear", loginGuardHtml.includes("or log in with email"));
const faqHtml = await (await fetch(BASE + "/faq")).text();
// HTML carries visible + JSON-LD + RSC payload copies (4); a real duplicate would exceed that.
guard("/faq first question not duplicated visibly", (faqHtml.match(/How long does the website take\?/g) || []).length <= 4);
const contactHtml = await (await fetch(BASE + "/contact")).text();
guard("/contact explains what happens next", contactHtml.includes("Nothing is charged without your confirmation"));
// (Mobile table-card label CSS ships in the authed-route chunk; that
// mechanism is guarded statically by scripts/table-labels-test.mjs.)
// Template sample photos must exist on the deployed origin (they were
// missing from GitHub once: every preview photo 404'd live).
for (const img of ["salon", "salon-signature", "restaurant", "clinic", "coaching", "boutique", "gym", "services"]) {
  const r = await fetch(`${BASE}/samples/${img}.webp`);
  guard(`/samples/${img}.webp served`, r.status === 200);
}
// Rendered-form guard: pages must reference sample photos directly
// (unoptimized), never via /_next/image — the optimizer could not
// fetch the /samples route handler on the deployed origin, so
// previews broke live while the direct files loaded.
guard("/templates references sample photos directly", templatesHtml.includes('src="/samples/salon.webp"') && templatesHtml.includes('src="/samples/salon-signature.webp"'));
guard("/templates does not route sample photos via optimizer", !templatesHtml.includes("_next/image?url=%2Fsamples"));
// No blanket black scrim over sample photos: the old h-2/5 from-black/45
// overlay read as a solid black band across the bottom 40% live.
guard("/templates photos have no blanket black band overlay", !templatesHtml.includes("h-2/5") && !templatesHtml.includes("from-black/45"));
const refundHtml = await (await fetch(BASE + "/refund")).text();
guard("/refund is its own page, not Terms duplicate", refundHtml.includes("Refunds,") && refundHtml.includes("If we cannot deliver"));
const health = await (await fetch(BASE + "/api/health")).json().catch(() => ({}));
guard("/api/health reports version", typeof health.version === "string" && health.version.length >= 3);
const securityTxt = await fetch(BASE + "/.well-known/security.txt");
guard("/.well-known/security.txt served", securityTxt.status === 200 && (await securityTxt.text()).includes("Contact:"));
const reportsExport = await fetch(BASE + "/dashboard/reports/export?range=weekly", { redirect: "manual" });
guard("report CSV export requires login", [302, 303, 307, 308].includes(reportsExport.status));
const nfHtml = await (await fetch(BASE + "/no-such-page-xyz")).text();
guard("404 has no decorative texture layer", !nfHtml.includes("texture-dots"));
const plansHtml2 = await (await fetch(BASE + "/plans")).text();
guard("/plans total bar reserves height", plansHtml2.includes("min-h-24"));
const demoHtml = await (await fetch(BASE + "/site/demo")).text();
guard("/site/demo enquiry phone pattern is Indian mobile", demoHtml.includes("[6-9][0-9]{4}"));
guard("/site/demo no false payment wording", !demoHtml.includes("Payment received"));
// Contact one-config guard: every public surface must show the SAME
// phone/email set (footer, contact page, WhatsApp/call chips all read
// getPublicSettings -> site-config demo set or owner settings, never
// mixed). A stray hardcoded number/email on any page fails here.
const contactSets = [];
for (const path of ["/", "/contact", "/plans", "/templates", "/about"]) {
  const html = await (await fetch(BASE + path)).text();
  const phones = [...new Set(html.match(/\+91 \d{5} \d{5}/g) || [])].sort();
  const emails = [...new Set((html.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [])
    .filter((e) => e !== "you@example.com"))].sort();
  contactSets.push(JSON.stringify({ phones, emails }));
}
// B-01: identical everywhere, and placeholder contact never shown as real.
guard("contact phone/email identical on home/contact/plans/templates/about, placeholder never displayed",
  contactSets.every((s) => s === contactSets[0]) &&
  !contactSets[0].includes("99999") && !contactSets[0].includes("agentluice.example"));
guard("/templates category chips wrap on laptop (no clipped chip)",
  templatesHtml.includes("md:basis-full") && templatesHtml.includes("md:flex-wrap") && templatesHtml.includes("md:overflow-visible"));
// Counts-truth source guards (doc 149): admin/dashboard screens need
// auth, so these pin the counting/labelling mechanisms in source —
// a return to NOT-over-nullable counts or raw labels fails here.
{
  const { readFileSync, existsSync } = await import("node:fs");
  const src = (f) => existsSync(f) ? readFileSync(f, "utf8") : "";
  const revenue = src("src/lib/revenue.ts");
  const analytics = src("src/app/admin/analytics/page.tsx");
  const overview = src("src/app/admin/page.tsx");
  const settings = src("src/app/dashboard/settings/page.tsx");
  const service = src("src/app/dashboard/service/[slug]/page.tsx");
  const dashboard = src("src/app/dashboard/page.tsx");
  guard("counts: one real/demo/test classifier in revenue.ts",
    revenue.includes("classifyLead") && revenue.includes("classifyOrder") && revenue.includes("partitionByClass"));
  guard("counts: analytics partitions, no NOT-demo query",
    analytics.includes("partitionByClass") && !/NOT:\s*demo/.test(analytics));
  guard("counts: analytics what-sold/buyers follow demo toggle with badge",
    analytics.includes("demo included") && analytics.includes("Demo ×"));
  guard("counts: overview attention is real-only, delivery entities separated",
    overview.includes("need attention") && overview.includes("Real records only — demo/test excluded from every count on this page"));
  guard("counts: overview human labels + IST timestamps",
    overview.includes("interestLabel") && overview.includes("assigneeLabel") && overview.includes("eventLabel") && overview.includes("fmtIstDateTime"));
  guard("counts: trend includes today IST, labelled",
    overview.includes("incl. today (IST)") && overview.includes("istDayStart"));
  guard("billing: Manage plan routes to service page, not builder",
    settings.includes("Manage plan") && !settings.includes('slug === "website" ? "/dashboard/builder"'));
  guard("cancel: service page two-step confirm with consequence",
    service.includes("Cancel plan") && service.includes("Confirm cancellation") && service.includes("Cancelling stops renewal"));
  guard("renewal: days-left from IST calendar helper",
    dashboard.includes("istDayStart(sub.currentPeriodEnd)"));
  // Doc 152: nav badge = Overview real-only attention; delivery/CRM
  // counts real-only or labelled all-records; honest funnel labels.
  const layout = src("src/app/admin/layout.tsx");
  const delivery = src("src/app/admin/delivery/page.tsx");
  const crm = src("src/app/admin/crm/page.tsx");
  const preview = src("src/components/site-preview.tsx");
  const plans = src("src/app/plans/page.tsx");
  guard("counts: nav badge partitions real-only like Overview",
    layout.includes("partitionByClass") && layout.includes("classifyLead") &&
    layout.includes("classifyDeliverable") && !layout.includes("db.lead.count"));
  guard("counts: delivery summary real-only, boards labelled all records",
    delivery.includes("open real tasks") && delivery.includes("open real deliverables") &&
    delivery.includes("all records") && delivery.includes("partitionByClass"));
  guard("counts: CRM totals/chips/pager labelled all records with real breakdown",
    crm.includes("all records ·") && crm.includes("All records") &&
    crm.includes("of ${total} all records") && crm.includes("partitionByClass"));
  guard("funnel: overview renamed Leads by stage incl Lost, snapshot note",
    overview.includes("Leads by stage") && overview.includes('stage("LOST")') &&
    overview.includes("not a conversion rate") && !overview.includes("Lead Conversion Funnel"));
  guard("funnel: analytics immature-cohort + include-demo client label",
    analytics.includes("immature-cohort") && analytics.includes("real + demo included"));
  guard("images: template thumbnails descriptive alt + hero fetchPriority",
    preview.includes("template preview — sample") && preview.includes('fetchPriority={priority ? "high"'));
  // Light-only (founder order 2026-12-21): admin screens need auth,
  // so pin the mechanism in source like the counts guards above —
  // no theme toggle, no dark-theme attribute/CSS, only the one-time
  // stored-preference cleanup in admin-nav.
  const adminNav = src("src/components/admin-nav.tsx");
  const globalsCss = src("src/app/globals.css");
  guard("light-only: admin nav has no theme toggle or dark copy, only stored-pref cleanup",
    !/Switch to (dark|light)|toggleTheme|data-admin-theme/.test(adminNav) &&
    !/\b(Moon|Sun)\b/.test(adminNav) &&
    adminNav.includes('removeItem("agentluice-admin-theme")') &&
    !adminNav.includes('setItem("agentluice-admin-theme"'));
  guard("light-only: globals has no dark admin theme",
    !/data-admin-theme|color-scheme:\s*dark|prefers-color-scheme/.test(globalsCss));
  const { readdirSync, readFileSync: readSrc } = await import("node:fs");
  const allSrc = readdirSync("src", { recursive: true })
    .filter((f) => /\.(tsx|ts|css)$/.test(f))
    .map((f) => readSrc(`src/${f}`, "utf8")).join("\n");
  guard("light-only: no theme toggle anywhere in src",
    !/Switch to (dark|light)|toggleTheme|data-admin-theme|prefers-color-scheme|color-scheme:\s*dark/.test(allSrc));
  guard("plans: cancel sentence reconciles grace behaviour",
    plans.includes("grace window does not apply after a cancellation") &&
    plans.includes("cancelling during the post-period grace window stops the service straight away"));
}
guard("/templates thumbnails carry descriptive alt text",
  /alt="[^"]*template preview — sample [^"]*website photo/.test(templatesHtml));
guard("/plans cancel/grace wording rendered",
  plansHtml.includes("grace window does not apply after a cancellation"));
console.log(`${p} passed, ${f} failed`); process.exit(f ? 1 : 0);
