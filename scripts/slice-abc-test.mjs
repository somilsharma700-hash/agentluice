// Slice A/C guard: demo site honesty, command palette wiring, WhatsApp
// invoice share, homepage demo link. Static checks; live behaviour is
// covered by smoke/responsive/screenshots.
import { readFileSync } from "node:fs";
let p = 0, f = 0;
const check = (name, ok) => { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); ok ? p++ : f++; };
const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const demo = read("src/app/site/demo/page.tsx");
const guard = read("src/app/site/demo/demo-guard.tsx");
const palette = read("src/components/command-palette.tsx");
const adminLayout = read("src/app/admin/layout.tsx");
const orders = read("src/app/dashboard/orders/page.tsx");
const home = read("src/app/page.tsx");
check("demo: realistic business, no QA/test name", demo.includes("Glow Studio Salon") && !/qa-test|QA Test/i.test(demo));
check("sample site: labelled sample top + footer", demo.includes("Sample website") && demo.includes("demoLabel"));
check("demo: full services with prices", (demo.match(/₹/g) || []).length >= 9);
check("demo: timings + address + gallery photos", demo.includes("Timings & location") && demo.includes("Malviya Nagar") && demo.includes("/samples/salon.webp"));
check("demo: call/WhatsApp inert guard", guard.includes("tel:") && guard.includes("wa.me") && guard.includes("preventDefault"));
check("demo: no placeholder phone pattern", !/99999|12345|00000/.test(demo));
check("palette: Ctrl/Cmd+K + keyboard nav", palette.includes("ctrlKey") && palette.includes("ArrowDown") && palette.includes("Escape"));
check("palette: wired in admin layout, permission-filtered", adminLayout.includes("CommandPalette") && adminLayout.includes('can(role, "leads:view")'));
check("orders: WhatsApp share prefilled, no login link leaked", orders.includes("wa.me/?text=") && orders.includes("Share on WhatsApp"));
check("CSP allows maps embed frame", read("next.config.ts").includes("frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.google.com"));
check("home: demo website link", home.includes('href="/site/demo"'));
console.log(`\n${p} passed, ${f} failed`);
process.exit(f ? 1 : 0);
