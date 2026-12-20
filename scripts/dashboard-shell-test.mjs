// Team C guard: client dashboard shell — sidebar sections/icons, mobile
// drawer, setup progress, quick actions, builder SEO score.
import { readFileSync } from "node:fs";
let p = 0, f = 0;
const check = (name, ok) => { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); ok ? p++ : f++; };
const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const layout = read("src/app/dashboard/layout.tsx");
const nav = read("src/app/dashboard/dashboard-nav.tsx");
const mobile = read("src/app/dashboard/mobile-bottom-bar.tsx");
const page = read("src/app/dashboard/page.tsx");
const tools = read("src/app/dashboard/builder/[siteId]/builder-tools.tsx");
for (const t of ["Main", "Your services", "Website", "Account"])
  check(`sidebar section: ${t}`, layout.includes(`title: "${t}"`));
for (const i of ["overview", "website", "whatsapp", "geo", "ads", "social", "builder", "domain", "notifications", "orders", "support", "security", "password"])
  check(`nav icon mapped: ${i}`, nav.includes(`${i}:`));
check("active state aria-current", nav.includes('aria-current={active ? "page"'));
check("sidebar setup progress real counts", layout.includes("setupPct") && layout.includes("db.site.count") && layout.includes("db.domain.count"));
check("mobile drawer uses same sections", mobile.includes("DashboardDrawerNav") && mobile.includes("sections={sections}"));
check("mobile bottom nav Menu trigger", mobile.includes("Menu") && mobile.includes("aria-haspopup"));
check("mobile header sticky top", mobile.includes("sticky top-0"));
check("mobile header renders before children (not page bottom)",
  layout.indexOf("<DashboardMobileBar") > -1 &&
  layout.indexOf("<DashboardMobileBar") < layout.lastIndexOf("{children}"));
const adminNav = read("src/components/admin-nav.tsx");
check("admin mobile bar sticky top", adminNav.includes("sticky top-2"));
check("overview quick actions", page.includes('aria-label="Quick actions"'));
check("overview setup progress bar", page.includes('id="setup"') && page.includes('aria-label="Setup progress"'));
check("builder SEO score live", tools.includes("export function SeoScore") && tools.includes("Google readiness score"));
check("no fake stats wording", !/10,000|trusted by|happy customers/i.test(layout + page));
console.log(`\n${p} passed, ${f} failed`);
process.exit(f ? 1 : 0);
