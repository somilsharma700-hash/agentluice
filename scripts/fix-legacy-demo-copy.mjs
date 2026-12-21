#!/usr/bin/env node
/**
 * B-05: existing-DB Hinglish demo copy -> English.
 *
 * Fresh seeds are English since M3, but databases seeded earlier (and
 * QA flow-test enquiries) still carry the old Hinglish strings on
 * client/admin screens. This script rewrites ONLY the exact known
 * demo/test strings below — never free-text matching, never real
 * customer wording that merely resembles them.
 *
 * Safety:
 * - Dry-run by default; pass --apply to write.
 * - SQLite file databases only (DATABASE_URL=file:... or --db path).
 *   Refuses anything else, so it cannot touch production Postgres.
 * - Parameterized queries only. Idempotent: a second run finds 0 rows.
 * - Exact whole-value matches for Lead.message / Lead.notes; exact
 *   substring replacement inside Job.payload notification copy.
 *
 * Usage:
 *   node scripts/fix-legacy-demo-copy.mjs --db /tmp/m6c.db           (dry-run)
 *   node scripts/fix-legacy-demo-copy.mjs --db /tmp/m6c.db --apply
 */
import { DatabaseSync } from "node:sqlite";

// Exact known legacy demo/test strings -> English equivalents.
const EXACT = new Map([
  ["Website chahiye", "I need a website."],
  ["Website chahiye, price batao", "I need a website. Please share the price."],
]);

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const dbFlag = args.indexOf("--db");
let dbPath = dbFlag >= 0 ? args[dbFlag + 1] : null;
if (!dbPath) {
  const url = process.env.DATABASE_URL ?? "";
  if (url.startsWith("file:")) dbPath = url.slice("file:".length);
}
if (!dbPath || dbPath.includes("://")) {
  console.error("Refusing: pass --db <sqlite-file> or DATABASE_URL=file:<path>. Non-file databases are never touched.");
  process.exit(2);
}

const db = new DatabaseSync(dbPath, { readOnly: !apply });
let total = 0;
const report = [];

for (const [from, to] of EXACT) {
  for (const [table, column] of [["Lead", "message"], ["Lead", "notes"]]) {
    const { n } = db.prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE "${column}" = ?`).get(from);
    if (n > 0) report.push(`${table}.${column}: ${n} row(s) "${from}" -> "${to}"`);
    total += n;
    if (apply && n > 0) {
      db.prepare(`UPDATE "${table}" SET "${column}" = ? WHERE "${column}" = ?`).run(to, from);
    }
  }
  // Job payloads embed the enquiry text inside notification copy.
  const { n } = db.prepare(`SELECT COUNT(*) AS n FROM "Job" WHERE "payload" LIKE ?`).get(`%${from}%`);
  if (n > 0) report.push(`Job.payload: ${n} row(s) containing "${from}" -> "${to}"`);
  total += n;
  if (apply && n > 0) {
    db.prepare(`UPDATE "Job" SET "payload" = REPLACE("payload", ?, ?) WHERE "payload" LIKE ?`)
      .run(from, to, `%${from}%`);
  }
}

console.log(report.length ? report.join("\n") : "No legacy Hinglish demo strings found.");
console.log(`${apply ? "APPLIED" : "DRY-RUN"}: ${total} row(s) ${apply ? "updated" : "would update"} in ${dbPath}`);
db.close();
