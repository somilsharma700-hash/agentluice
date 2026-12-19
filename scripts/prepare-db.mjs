// Build-time database preparation — one-step production switch.
//
// If DATABASE_URL is a PostgreSQL URL (production), this:
//   1. generates the Prisma client for postgresql (from a provider-swapped
//      copy of the schema; the committed schema stays sqlite for local dev),
//   2. applies versioned migrations (prisma-postgres/migrations) with
//      `migrate deploy` — never db push against production,
//   3. seeds catalogue + admin (idempotent upserts; admin password only
//      rotates when ADMIN_SEED_PASSWORD is set).
// Otherwise (local/preview) it keeps the SQLite preview-seed flow.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const url = process.env.DATABASE_URL ?? "";
const isPostgres = /^postgres(ql)?:\/\//.test(url);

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
const env = { ...process.env };
execSync("npx prisma generate --schema prisma-postgres/schema.prisma", { stdio: "inherit", env });
try {
  execSync("npx prisma migrate deploy --schema prisma-postgres/schema.prisma", { stdio: "inherit", env });
} catch {
  console.error("[prepare-db] migrate deploy failed. If this database was created with db push, baseline it once: npx prisma migrate resolve --applied 20261219000000_init --schema prisma-postgres/schema.prisma (see prisma-postgres/README.md). Refusing to db-push production.");
  process.exit(1);
}
execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env });
console.log("[prepare-db] PostgreSQL production database prepared (migrations applied + catalogue seeded).");
