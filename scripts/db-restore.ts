// Restore a db-backup.ts JSON export into an EMPTY database.
// Usage: DATABASE_URL=<target> npx tsx scripts/db-restore.ts <backupDir>
// Refuses to run if the target already has users (never overwrite live
// data by accident). Sessions/reset tokens are not in backups by design,
// so everyone logs in again after a restore.
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const dir = process.argv[2];
if (!dir) { console.error("Usage: db-restore.ts <backupDir>"); process.exit(1); }
const url = process.env.DATABASE_URL ?? "file:./dev.db";
const adapter = /^postgres(ql)?:\/\//.test(url)
  ? new PrismaPg({ connectionString: url })
  : new PrismaBetterSqlite3({ url });
const db = new PrismaClient({ adapter }) as unknown as Record<string, {
  count: () => Promise<number>;
  createMany: (a: { data: unknown[] }) => Promise<{ count: number }>;
}>;

// FK-safe order: parents before children.
const ORDER = [
  "user", "plan", "template", "promptConfig", "counter",
  "workspace", "message", "memoryFact", "brief", "briefVersion",
  "recommendation", "aiCallLog", "supportTicket", "supportReply",
  "auditLog", "feedback", "authAttempt", "lead", "order", "invoice",
  "subscription", "domain", "site", "siteVersion", "templatePurchase",
  "serviceTask", "serviceDeliverable", "notification", "job",
  "mediaAsset", "event", "appSetting", "webhookReceipt", "adminAccessGrant",
];
const DATE_FIELDS = /At$|currentPeriodEnd|expiresAt|dueAt|runAfter|lastCheckedAt/;

async function main() {
  // Verify manifest first: every listed table file must exist with the
  // exact row count, or the backup is incomplete/corrupt — refuse.
  const manifestFile = join(dir, "manifest.json");
  if (!existsSync(manifestFile)) throw new Error("manifest.json missing — not a valid backup.");
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8")).manifest as Record<string, number>;
  for (const [table, count] of Object.entries(manifest)) {
    const file = join(dir, `${table}.json`);
    if (!existsSync(file)) throw new Error(`Backup incomplete: ${table}.json missing.`);
    const rows = JSON.parse(readFileSync(file, "utf8")) as unknown[];
    if (rows.length !== count)
      throw new Error(`Backup corrupt: ${table} manifest=${count} actual=${rows.length}.`);
  }
  // Refuse ANY non-empty target table (a seeded catalogue collides too).
  for (const table of ORDER) {
    if (!db[table]) continue;
    const n = await db[table].count();
    if (n > 0) throw new Error(`Target table ${table} already has ${n} rows. Refusing to restore over existing data.`);
  }
  const report: Record<string, number> = {};
  const prepared: [string, unknown[]][] = [];
  for (const table of ORDER) {
    const file = join(dir, `${table}.json`);
    if (!existsSync(file) || !db[table]) continue;
    const rows = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>[];
    const data = rows.map((r) => {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(r)) {
        if (table === "mediaAsset" && k === "data" && v && typeof v === "object")
          out[k] = Buffer.from((v as { data: number[] }).data ?? []);
        else if (typeof v === "string" && DATE_FIELDS.test(k)) out[k] = new Date(v);
        else out[k] = v;
      }
      return out;
    });
    if (data.length) prepared.push([table, data]);
    report[table] = data.length;
  }
  // One transaction: a mid-restore failure leaves an empty DB, never half.
  const client = db as unknown as { $transaction: (fn: (tx: typeof db) => Promise<void>) => Promise<void> };
  await client.$transaction(async (tx) => {
    for (const [table, data] of prepared) await tx[table].createMany({ data });
  });
  // Verify restored counts against manifest.
  for (const [table, count] of Object.entries(manifest)) {
    if (!db[table]) continue;
    const n = await db[table].count();
    if (n !== count) throw new Error(`Restore verification failed: ${table} expected ${count} got ${n}.`);
  }
  console.log("Restore complete and verified:", report);
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });
