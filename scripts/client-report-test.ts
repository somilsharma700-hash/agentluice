import assert from "node:assert";
import { readFileSync } from "node:fs";
import { istDayStart, reportPeriod } from "../src/lib/report-period";

// 1am IST on 21 Dec = 19:30 UTC on 20 Dec; the IST day must start
// at 18:30 UTC on 20 Dec, not at UTC midnight.
const earlyIst = new Date("2026-12-20T19:30:00.000Z");
assert.equal(istDayStart(earlyIst).toISOString(), "2026-12-20T18:30:00.000Z");

const daily = reportPeriod("daily", earlyIst);
assert.equal(daily.start.toISOString(), "2026-12-20T18:30:00.000Z");
assert.equal(daily.end.toISOString(), "2026-12-21T18:30:00.000Z");
assert.equal(daily.prevEnd.toISOString(), daily.start.toISOString());

const weekly = reportPeriod("weekly", earlyIst);
assert.equal(weekly.start.toISOString(), "2026-12-14T18:30:00.000Z");
assert.equal(weekly.end.toISOString(), "2026-12-21T18:30:00.000Z");
assert.equal(weekly.prevStart.toISOString(), "2026-12-07T18:30:00.000Z");

// Mandatory report sections + honest-data rules must stay in the page.
const page = readFileSync("src/app/dashboard/reports/page.tsx", "utf8");
for (const marker of ["Leads", "Orders &amp; payment", "Work done for you", "Your services in this period", "never estimated"])
  assert.ok(page.includes(marker), `reports page missing: ${marker}`);

const lib = readFileSync("src/lib/client-report.ts", "utf8");
assert.ok(lib.includes('source: "Published website"'), "client leads must be own-website enquiries only");
assert.ok(lib.includes("!o.testMode"), "test payments must stay out of money received");

const layout = readFileSync("src/app/dashboard/layout.tsx", "utf8");
assert.ok(layout.includes("/dashboard/reports"), "dashboard nav must link the report");

console.log("client-report-test: all assertions passed");
