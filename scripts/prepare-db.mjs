// Build-time database preparation — one-step production switch.
//
// If DATABASE_URL is a PostgreSQL URL (production), this:
//   1. generates the Prisma client for postgresql (from a provider-swapped
//      copy of the schema; the committed schema stays sqlite for local dev),
//   2. applies versioned migrations (prisma-postgres/migrations) with
//      `migrate deploy` — never db push against production,
//   3. seeds catalogue + admin (idempotent upserts; realistic starter
//      records only when SEED_DEMO=1, default off; admin password rotates only
//      when ADMIN_SEED_PASSWORD (>=12) AND SEED_ROTATE_ADMIN=1 are set).
// Otherwise (local/preview) it keeps the SQLite preview-seed flow.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

// Neon strings may carry channel_binding=require, which Prisma's schema
// engine and node-postgres do not support — strip it before any use.
function sanitize(raw) {
  if (!raw) return raw;
  try {
    const u = new URL(raw);
    u.searchParams.delete("channel_binding");
    return u.toString();
  } catch {
    return raw.replace(/([?&])channel_binding=[^&]*&?/g, "$1").replace(/[?&]$/, "");
  }
}
function hostOnly(raw) {
  try {
    return new URL(raw).host;
  } catch {
    return "(unparseable)";
  }
}

const url = sanitize(process.env.DATABASE_URL ?? "");
// Direct/unpooled connection for migrate + seed (pooled breaks advisory locks).
const directUrl = sanitize(
  process.env.DIRECT_URL ?? process.env.DATABASE_URL_UNPOOLED ?? url
);
const isPostgres = /^postgres(ql)?:\/\//.test(url);
if (isPostgres) {
  // Host only — never log credentials. Region mismatch shows up here.
  console.log(`[prepare-db] pooled host: ${hostOnly(url)} | direct host: ${hostOnly(directUrl)}`);
}

if (!isPostgres && process.env.VERCEL && process.env.ALLOW_SQLITE_PREVIEW !== "1") {
  console.error("[prepare-db] DATABASE_URL is not PostgreSQL on Vercel. Refusing silent SQLite-preview deploy (data would reset). Set DATABASE_URL (Neon) or ALLOW_SQLITE_PREVIEW=1 for a deliberate preview.");
  process.exit(1);
}
if (!isPostgres) {
  execSync("npx prisma generate", { stdio: "inherit" });
  execSync("node scripts/ensure-preview-seed.mjs", { stdio: "inherit" });
  console.log("[prepare-db] SQLite preview mode (DATABASE_URL is not PostgreSQL).");
  process.exit(0);
}

const schema = readFileSync("prisma/schema.prisma", "utf8");
if (!schema.includes('provider = "sqlite"')) {
  console.error("[prepare-db] schema.prisma datasource provider is not sqlite; aborting swap.");
  process.exit(1);
}
writeFileSync(
  "prisma-postgres/schema.prisma",
  "// GENERATED at build time by scripts/prepare-db.mjs — do not edit.\n" +
    schema.replace('provider = "sqlite"', 'provider = "postgresql"')
);
const env = {
  ...process.env,
  DATABASE_URL: directUrl,
  DIRECT_URL: directUrl,
  DATABASE_URL_UNPOOLED: directUrl,
};
execSync("npx prisma generate --schema prisma-postgres/schema.prisma", { stdio: "inherit", env });
// Retry migrate: Neon scale-to-zero cold wake can exceed the first connect.
let migrated = false;
for (let attempt = 1; attempt <= 3 && !migrated; attempt++) {
  try {
    execSync("npx prisma migrate deploy --schema prisma-postgres/schema.prisma", { stdio: "inherit", env });
    migrated = true;
  } catch {
    console.error(`[prepare-db] migrate deploy attempt ${attempt}/3 failed (direct host: ${hostOnly(directUrl)}).`);
    if (attempt < 3) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, attempt * 5000);
  }
}
if (!migrated) {
  console.error("[prepare-db] migrate deploy failed after 3 attempts. If this database was created with db push, baseline it once: npx prisma migrate resolve --applied 20261219000000_init --schema prisma-postgres/schema.prisma (see prisma-postgres/README.md). Refusing to db-push production.");
  process.exit(1);
}
execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env });
console.log("[prepare-db] PostgreSQL production database prepared (migrations applied + catalogue seeded).");
