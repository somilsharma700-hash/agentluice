#!/usr/bin/env node
// Scheduled logical backup: dump -> verify -> prune -> record freshness.
// Run this from a real scheduler (host cron / CI schedule / Neon-adjacent
// job) with DATABASE_URL set; it exits non-zero on any failure so the
// scheduler can alert instead of silently keeping a broken copy.
// After a successful run it POSTs BACKUP_RECORD_URL (the app's
// /api/ops/backup-record) with CRON_SECRET so /api/health freshness is
// recorded automatically; BACKUP_UPLOAD_URL (presigned PUT) receives a
// tar.gz offsite copy. Either failing exits non-zero.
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
let uploaded = false, recorded = false;
if (process.env.BACKUP_UPLOAD_URL) {
  const archive = join("backups", `${stamp}.tar.gz`);
  execFileSync("tar", ["-czf", archive, "-C", "backups", stamp], { stdio: "inherit" });
  const { readFileSync } = await import("node:fs");
  const res = await fetch(process.env.BACKUP_UPLOAD_URL, { method: "PUT", body: readFileSync(archive), headers: { "content-type": "application/gzip" } });
  if (!res.ok) { console.error(`Offsite upload failed: HTTP ${res.status}`); process.exit(1); }
  rmSync(archive); uploaded = true;
}
if (process.env.BACKUP_RECORD_URL) {
  if (!process.env.CRON_SECRET) { console.error("BACKUP_RECORD_URL set but CRON_SECRET missing"); process.exit(1); }
  const res = await fetch(process.env.BACKUP_RECORD_URL, { method: "POST", headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  if (!res.ok) { console.error(`Backup record failed: HTTP ${res.status}`); process.exit(1); }
  recorded = true;
}
console.log(`Scheduled backup PASS: ${outDir} verified at ${verifiedAt}, pruned ${pruned}, offsite=${uploaded}, recorded=${recorded}.`);
