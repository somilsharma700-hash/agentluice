// Backup -> restore round-trip test on throwaway copies. Never touches
// the real dev/production database.
import { execSync } from "node:child_process";
import { cpSync, rmSync, readFileSync } from "node:fs";
import Database from "better-sqlite3";

const SRC = "/tmp/louis-backup-src.db", DST = "/tmp/louis-backup-dst.db", OUT = "/tmp/louis-backup-out";
for (const f of [SRC, DST]) rmSync(f, { force: true });
rmSync(OUT, { recursive: true, force: true });
cpSync("dev.db", SRC);
const run = (cmd, env) => execSync(cmd, { stdio: "pipe", env: { ...process.env, ...env } }).toString();

run(`npx tsx scripts/db-backup.ts ${OUT}`, { DATABASE_URL: `file:${SRC}` });
const manifest = JSON.parse(readFileSync(`${OUT}/manifest.json`, "utf8")).manifest;
run("npx prisma db push --schema prisma/schema.prisma", { DATABASE_URL: `file:${DST}` });
const out = run(`npx tsx scripts/db-restore.ts ${OUT}`, { DATABASE_URL: `file:${DST}` });
const db = new Database(DST, { readonly: true });
const users = db.prepare('SELECT COUNT(*) c FROM "User"').get().c;
const sites = db.prepare('SELECT COUNT(*) c FROM "Site"').get().c;
const sessions = db.prepare('SELECT COUNT(*) c FROM "Session"').get().c;
console.log(out.trim());
console.log(`manifest users=${manifest.user} restored users=${users} sites manifest=${manifest.site} restored=${sites} sessions=${sessions}`);
const pass = users === manifest.user && sites === manifest.site && sessions === 0;
// Restore must refuse a non-empty target.
let refused = false;
try { run(`npx tsx scripts/db-restore.ts ${OUT}`, { DATABASE_URL: `file:${DST}` }); }
catch { refused = true; }
console.log(refused ? "PASS restore refuses non-empty target" : "FAIL restore overwrote live data");
for (const f of [SRC, DST]) rmSync(f, { force: true });
rmSync(OUT, { recursive: true, force: true });
console.log(pass && refused ? "BACKUP-RESTORE PASS" : "BACKUP-RESTORE FAIL");
process.exit(pass && refused ? 0 : 1);
