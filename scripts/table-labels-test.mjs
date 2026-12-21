// Regression guard: mobile stacked table cards must carry column labels.
// Static checks on the root mechanism + every table surface using it, so
// removing the label copy (or adding an unlabelled crm-cards table) fails.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
let p = 0, f = 0;
const ok = (n, c) => { console.log(`${c ? "PASS" : "FAIL"} ${n}`); c ? p++ : f++; };
const read = (f2) => readFileSync(f2, "utf8");

const prim = read("src/components/ui-primitives.tsx");
ok("Table copies thead labels to data-label", prim.includes('"data-label": label') && prim.includes("headerLabels"));
const css = read("src/app/globals.css");
ok("mobile CSS renders data-label above value", css.includes("attr(data-label)") && css.includes(".crm-cards td[data-label]::before"));
const adminBits = read("src/components/admin-bits.tsx");
ok("admin clients table cells carry data-label", adminBits.includes("data-label={typeof c.column.columnDef.header"));

// Sweep: every crm-cards table in src must be the Table component or
// carry data-label itself — no unlabelled stacked-card table can return.
function walk(dir) {
  return readdirSync(dir).flatMap((e) => {
    const path = join(dir, e);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith(".tsx") ? [path] : [];
  });
}
let surfaces = 0, unlabelled = [];
for (const file of walk("src")) {
  const s = read(file);
  if (!s.includes("crm-cards")) continue;
  surfaces++;
  if (file.endsWith("ui-primitives.tsx")) continue; // root mechanism
  if (s.includes("<Table")) continue; // labels injected by shared Table
  if (!s.includes("data-label")) unlabelled.push(file);
}
ok(`crm-cards surfaces swept (${surfaces})`, surfaces >= 2);
ok("no unlabelled crm-cards table", unlabelled.length === 0, );
if (unlabelled.length) console.log("  unlabelled:", unlabelled.join(", "));

// Every dashboard/admin page table goes through the shared Table component.
let tableUses = 0;
for (const file of walk("src/app")) if (read(file).includes("<Table")) tableUses++;
// Census floor: 7 files at 2026-12-21 (redesign consolidated one surface;
// raw <table> remains only in marketing comparison pages, swept above).
ok(`shared Table used across dashboard/admin (${tableUses} files)`, tableUses >= 7);
console.log(`${p} passed, ${f} failed`);
process.exit(f ? 1 : 0);
