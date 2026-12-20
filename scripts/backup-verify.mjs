// Verify a logical backup directory written by scripts/db-backup.ts.
// Usage: node scripts/backup-verify.mjs backups/<stamp>
// Fails (exit 1) when the manifest is missing, a table file is missing or
// unparseable, or a row count disagrees with the manifest — so a scheduled
// backup job can alert instead of silently keeping a broken copy.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: node scripts/backup-verify.mjs <backup-dir>");
  process.exit(1);
}
const manifestPath = join(dir, "manifest.json");
if (!existsSync(manifestPath)) {
  console.error(`FAIL: no manifest.json in ${dir}`);
  process.exit(1);
}
const { at, manifest } = JSON.parse(readFileSync(manifestPath, "utf8"));
let failed = 0;
let total = 0;
for (const [table, count] of Object.entries(manifest)) {
  const file = join(dir, `${table}.json`);
  if (!existsSync(file)) {
    console.error(`FAIL: ${table}.json missing (manifest says ${count} rows)`);
    failed++;
    continue;
  }
  let rows;
  try {
    rows = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    console.error(`FAIL: ${table}.json is not valid JSON`);
    failed++;
    continue;
  }
  if (!Array.isArray(rows) || rows.length !== count) {
    console.error(`FAIL: ${table} has ${Array.isArray(rows) ? rows.length : "non-array"} rows, manifest says ${count}`);
    failed++;
    continue;
  }
  total += count;
}
if (failed) {
  console.error(`Backup verify FAILED: ${failed} table(s) broken in ${dir}`);
  process.exit(1);
}
console.log(`Backup verify PASS: ${Object.keys(manifest).length} tables, ${total} rows, taken ${at}, dir ${dir}`);
