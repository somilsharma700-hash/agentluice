import { existsSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";

// The shipped seed DB is rebuilt fresh at build time so the deployed site
// always starts from catalogue-only data (no demo account, no client data),
// even when an older binary seed DB is present in the source snapshot.
// SECURITY: never preserve an admin password hash from a previous seed DB.
// A shipped/preserved hash is offline-crack material and may match a burned
// credential. Admin password comes from ADMIN_SEED_PASSWORD env at build,
// or a fresh random one written outside the repo by the seed.
rmSync("prisma/preview-seed.db", { force: true });
// Throwaway preview/CI database only: its seeded admin is the OWNER of
// this disposable DB, so owner-only flows (offline payment, team edit)
// are testable in CI. Production (Postgres) seeding never sets this.
const env = { ...process.env, DATABASE_URL: "file:./prisma/preview-seed.db", SEED_OWNER: "1" };
execSync("npx prisma db push", { stdio: "inherit", env });
execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env });
