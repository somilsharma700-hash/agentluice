#!/usr/bin/env node
// Scheduled logical backup: dump -> verify -> prune -> record freshness.
// Run this from a real scheduler (host cron / CI schedule / Neon-adjacent
// job) with DATABASE_URL set; it exits non-zero on any failure so the
// scheduler can alert instead of silently keeping a broken copy.
// After a successful run, set BACKUP_LAST_VERIFIED_AT=<printed ISO time>
// in the app environment so /api/health stops warning about stale backup.
// Provider PITR (Neon console) is separate and still recommended.
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const keepDays = Number(process.env.BACKUP_KEEP_DAYS || 14);
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outDir = join("backups", stamp);

execFileSync("npx", ["tsx", "scripts/db-backup.ts", outDir], { stdio: "inherit" });
execFileSync("node", ["scripts/backup-verify.mjs", outDir], { stdio: "inherit" });

// Prune only our own timestamped dirs inside backups/ older than keepDays.
const cutoff = Date.now() - keepDays * 86400000;
let pruned = 0;
for (const name of readdirSync("backups")) {
  const dir = join("backups", name);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(name) || !statSync(dir).isDirectory()) continue;
  if (statSync(dir).mtimeMs < cutoff) { rmSync(dir, { recursive: true }); pruned++; }
}
mkdirSync("backups", { recursive: true });
const verifiedAt = new Date().toISOString();
writeFileSync(join("backups", "last-verified.json"), JSON.stringify({ verifiedAt, dir: outDir, pruned }, null, 1), { mode: 0o600 });
console.log(`Scheduled backup PASS: ${outDir} verified at ${verifiedAt}, pruned ${pruned} old backup(s). Set BACKUP_LAST_VERIFIED_AT=${verifiedAt} in the app env.`);
