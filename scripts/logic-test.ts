// Logic/DSA unit guards: subscription state machine + search helper.
import { isActive, inGrace } from "../src/lib/status";
import { ci } from "../src/lib/search";
let p = 0, f = 0;
const t = (name: string, ok: boolean) => { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); ok ? p++ : f++; };
const now = new Date("2026-12-20T00:00:00Z");
const day = 86400000;
const base = { status: "ACTIVE", currentPeriodEnd: new Date(now.getTime() + day), graceUntil: new Date(now.getTime() + 8 * day), cancelAtPeriodEnd: false };
t("active inside paid period", isActive(base, now));
t("cancel-scheduled stays active until period end", isActive({ ...base, cancelAtPeriodEnd: true }, now));
const grace = { ...base, currentPeriodEnd: new Date(now.getTime() - day) };
t("grace window active", isActive(grace, now) && inGrace(grace, now));
t("cancel in grace ends service (policy: grace=renewal window)", !isActive({ ...grace, cancelAtPeriodEnd: true }, now));
t("after grace inactive", !isActive({ ...grace, graceUntil: new Date(now.getTime() - 1) }, now));
t("cancelled status inactive", !isActive({ ...base, status: "CANCELLED" }, now));
t("ci contains query", ci("Rahul").contains === "Rahul");
// --- Algorithms domain: pricing/tax math edge cases ---
import { computeTax } from "../src/lib/settings";
import { rupees, monthlyEquivalent } from "../src/lib/catalog";
const taxOff = computeTax(99900, {} as never);
t("tax off: total = price", taxOff.totalPaise === 99900 && taxOff.taxPaise === 0);
const incl = computeTax(118000, { "tax.enabled": "1", "tax.ratePercent": "18", "tax.inclusive": "1", "tax.label": "GST" } as never);
t("tax inclusive 18%: subtotal+tax=total", incl.subtotalPaise + incl.taxPaise === 118000 && incl.subtotalPaise === 100000);
const excl = computeTax(100000, { "tax.enabled": "1", "tax.ratePercent": "18", "tax.inclusive": "0", "tax.label": "GST" } as never);
t("tax exclusive 18%: total 118000", excl.totalPaise === 118000 && excl.taxPaise === 18000);
t("tax zero price safe", computeTax(0, { "tax.enabled": "1", "tax.ratePercent": "18" } as never).totalPaise === 0);
t("rupees Indian grouping", rupees(12345600) === "₹1,23,456");
t("rupees paise shown", rupees(99950) === "₹999.50");
t("yearly monthly equivalent ₹9,990/yr = ₹833/mo", monthlyEquivalent(999000) === "₹833");
// --- Most popular badge: earned from paid subscriptions, never assigned ---
import { popularPlanSlug } from "../src/lib/plan-popularity";
t("popular: clear leader wins", popularPlanSlug([{ slug: "website", count: 3 }, { slug: "whatsapp", count: 1 }]) === "website");
t("popular: tie means no badge", popularPlanSlug([{ slug: "website", count: 2 }, { slug: "whatsapp", count: 2 }]) === null);
t("popular: no paid subs means no badge", popularPlanSlug([{ slug: "website", count: 0 }]) === null && popularPlanSlug([]) === null);
// --- Today's work time blocks (IST days) ---
import { workBlock, parseWorkBlock } from "../src/lib/work-blocks";
const istNow = new Date("2026-12-22T04:30:00.000Z"); // 10:00 IST, 22 Dec
t("block: yesterday is overdue", workBlock(new Date("2026-12-21T10:00:00.000Z"), istNow) === "overdue");
t("block: later today is today", workBlock(new Date("2026-12-22T12:00:00.000Z"), istNow) === "today");
t("block: in 3 days is this week", workBlock(new Date("2026-12-25T04:30:00.000Z"), istNow) === "week");
t("block: in 20 days is later", workBlock(new Date("2027-01-11T04:30:00.000Z"), istNow) === "later");
t("block: no date is later, never invented", workBlock(null, istNow) === "later");
t("block: unknown filter rejected", parseWorkBlock("bogus") === "" && parseWorkBlock("today") === "today");
console.log(`${p} passed, ${f} failed`); process.exit(f ? 1 : 0);
