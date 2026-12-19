// Full-database JSON backup/export (works on SQLite and PostgreSQL).
// Usage: DATABASE_URL=... npx tsx scripts/db-backup.ts [outDir]
// Writes one JSON file per table + a manifest with row counts. This is a
// logical backup for recovery/inspection; on Neon also enable PITR/branch
// backups in the Neon console (provider-level, not code).
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

const url = process.env.DATABASE_URL ?? "file:./dev.db";
const adapter = /^postgres(ql)?:\/\//.test(url)
  ? new PrismaPg({ connectionString: url })
  : new PrismaBetterSqlite3({ url });
const db = new PrismaClient({ adapter }) as unknown as Record<string, { findMany: () => Promise<unknown[]> }>;

// Session/reset token hashes are excluded: a backup must not become a
// credential dump. Password hashes remain (needed for restore) — treat
// the whole backup as secret, files are written 0600.
const TABLES = [
  "user", "authAttempt", "workspace", "message",
  "memoryFact", "brief", "briefVersion", "recommendation", "aiCallLog",
  "promptConfig", "supportTicket", "supportReply", "auditLog", "feedback",
  "plan", "template", "order", "subscription", "invoice",
  "lead", "domain", "site", "templatePurchase", "serviceTask",
  "serviceDeliverable", "event", "counter", "siteVersion", "notification", "job", "mediaAsset",
  "appSetting", "webhookReceipt", "adminAccessGrant",
  // Deliberately excluded: session, passkey, authChallenge, passwordReset,
  // emailVerification, rateBucket — credential/transient material; users
  // re-login and re-enroll passkeys after a restore.
  // mediaAsset bytes are exported base64 by JSON.stringify of Buffer;
  // restore script decodes them. Treat backup as secret (0600).
];

async function main() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outDir = process.argv[2] ?? join("backups", stamp);
  mkdirSync(outDir, { recursive: true, mode: 0o700 });
  const manifest: Record<string, number> = {};
  for (const table of TABLES) {
    if (!db[table]) continue;
    let rows = await db[table].findMany() as Record<string, unknown>[];
    if (table === "domain") rows = rows.map((r) => ({ ...r, verificationToken: "" }));
    manifest[table] = rows.length;
    writeFileSync(join(outDir, `${table}.json`), JSON.stringify(rows, null, 1), { mode: 0o600 });
  }
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify({ at: stamp, manifest }, null, 1), { mode: 0o600 });
  console.log("Backup written to", outDir, manifest);
}

main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });
