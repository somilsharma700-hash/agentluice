/* Published-site visitor guards: WhatsApp deep links, directions,
   open-now parsing, enquiry wiring, demo seed honesty.
   Run: npx tsx scripts/site-visit-test.ts */
import { readFileSync } from "fs";
import { waLink, offerWaLink, directionsLink, openStateAt, istNow } from "../src/lib/site-visit";

let p = 0, f = 0;
const t = (name: string, ok: boolean) => { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); ok ? p++ : f++; };

// WhatsApp prefilled, category-aware
const salon = waLink("+91 98XXX XXXXX".replace(/X/g, "1"), "Glow Studio Salon", "Salon & Spa");
t("wa link digits only + prefilled", salon.startsWith("https://wa.me/919811111111?text=") && decodeURIComponent(salon).includes("book an appointment"));
t("wa restaurant verb", decodeURIComponent(waLink("919999999999", "Dosa House", "Restaurant & Café")).includes("book a table"));
t("wa service-specific", decodeURIComponent(waLink("919999999999", "Glow", "Salon & Spa", "Hair spa")).includes("enquire about Hair spa"));
t("wa empty number = no link", waLink("", "Glow", "Salon & Spa") === "");
t("offer claim prefilled", decodeURIComponent(offerWaLink("919999999999", "Glow", "20% off hair spa")).includes('offer on your website: "20% off hair spa"'));
t("directions query encoded", directionsLink("Glow Studio Salon", "Shop 12, Malviya Nagar", "Jaipur").includes("destination=Glow%20Studio%20Salon%2C%20Shop%2012%2C%20Malviya%20Nagar%2C%20Jaipur"));

// Open-now parsing (weekday: 0 Sun … 6 Sat; minutes since midnight IST)
const hours = ["Mon–Sat · 10 am – 8 pm", "Sunday · 11 am – 6 pm"];
t("open Mon 11am closes 8pm", JSON.stringify(openStateAt(hours, 1, 11 * 60)) === JSON.stringify({ state: "open", closesAt: "8 pm" }));
t("closed Mon 9am opens 10am", JSON.stringify(openStateAt(hours, 1, 9 * 60)) === JSON.stringify({ state: "closed", opensAt: "10 am" }));
t("closed Mon 9pm no opensAt", openStateAt(hours, 1, 21 * 60).state === "closed");
t("open Sun noon", openStateAt(hours, 0, 12 * 60).state === "open");
t("closed Sun 10am opens 11am", JSON.stringify(openStateAt(hours, 0, 10 * 60)) === JSON.stringify({ state: "closed", opensAt: "11 am" }));
t("list days Mon/Wed/Fri 5-6pm open Wed 5:30", openStateAt(["Mon, Wed, Fri · 5–6 pm"], 3, 17 * 60 + 30).state === "open");
t("list days closed Tue", openStateAt(["Mon, Wed, Fri · 5–6 pm"], 2, 17 * 60 + 30).state === "unknown");
t("11-6pm means 11am-6pm", openStateAt(["Daily · 11–6 pm"], 4, 12 * 60).state === "open");
t("24h style", openStateAt(["Mon–Sat · 10:00 – 20:00"], 6, 19 * 60).state === "open");
t("closed day line", openStateAt(["Mon–Sat · 10 am – 8 pm", "Closed on Sunday"], 0, 12 * 60).state === "closed");
t("no schedule = unknown (no guess)", openStateAt(["Jaipur — message us"], 1, 600).state === "unknown");
t("istNow sane", (() => { const n = istNow(new Date("2026-12-20T00:00:00Z")); return n.weekday === 0 && n.minutes === 330; })());

// Source guards: enquiry -> CRM, published-only interactivity, demo honesty
const action = readFileSync("src/app/site/[subdomain]/actions.ts", "utf8");
t("enquiry creates CRM lead for owner", action.includes("db.lead.create") && action.includes("userId: site!.user.id") && action.includes('interest: "Website enquiry"'));
t("enquiry anti-spam: honeypot+consent+rate cap", action.includes('str(fd, "website")') && action.includes('fd.get("consent")') && action.includes("byPhone >= 5"));
t("enquiry refuses inactive site", action.includes("isActive(sub)"));
const preview = readFileSync("src/components/site-preview.tsx", "utf8");
t("interactive bits gated published-only", preview.includes("const published = semanticHeadings && !demo") && preview.includes("interactive={published}"));
t("offers section with claim", preview.includes("Current offer") && preview.includes("Claim on WhatsApp"));
t("directions + map embed on published", preview.includes("Get directions") && preview.includes("mapsEmbedSrc"));
const seed = readFileSync("prisma/seed.ts", "utf8");
t("demo seed env-gated + realistic + labelled", seed.includes('DEMO_SITE_SEED === "1"') && seed.includes("Glow Studio Salon") && seed.includes("demoLabel"));
t("demo seed has no placeholder/QA number", !/98765|QA Test|qa-test/.test(seed));

console.log(`${p} passed, ${f} failed`);
process.exit(f ? 1 : 0);
