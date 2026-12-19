#!/usr/bin/env node
const BASE = (process.env.BASE_URL || "http://localhost:3100").replace(/\/+$/, "");
let p = 0, f = 0;
const pages = [
  ["/", "one dashboard"], ["/plans", "Monthly or yearly"], ["/templates", "Website templates"],
  ["/builder", "Website"], ["/whatsapp", "WhatsApp"], ["/social-media", "Social"],
  ["/ads", "Ads"], ["/geo", "GEO"], ["/how-it-works", "How it works"],
  ["/faq", "Common questions"], ["/contact", "Send an inquiry"], ["/trust", "Clear rules"],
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
const noAdmin = !loginHtml.includes("admin@louisagent.in") && !/Admin@/.test(loginHtml);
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
console.log(`${p} passed, ${f} failed`); process.exit(f ? 1 : 0);
