import { existsSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";

// The shipped seed DB is rebuilt fresh at build time so the deployed site
// always starts from catalogue-only data (no demo account, no client data),
// even when an older binary seed DB is present in the source snapshot.
// The existing admin password hash is preserved so admin login keeps working.
let admin = null;
if (existsSync("prisma/preview-seed.db")) {
  try {
    const { DatabaseSync } = await import("node:sqlite");
    const old = new DatabaseSync("prisma/preview-seed.db", { readOnly: true });
    admin = old.prepare("SELECT email, passwordHash FROM User WHERE role='ADMIN' LIMIT 1").get() ?? null;
    old.close();
  } catch { admin = null; }
}
rmSync("prisma/preview-seed.db", { force: true });
const env = { ...process.env, DATABASE_URL: "file:./prisma/preview-seed.db" };
execSync("npx prisma db push", { stdio: "inherit", env });
execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env });
if (admin?.passwordHash && !process.env.ADMIN_SEED_PASSWORD) {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync("prisma/preview-seed.db");
  db.prepare("UPDATE User SET passwordHash=? WHERE role='ADMIN'").run(admin.passwordHash);
  db.close();
  console.log("Admin password preserved from previous seed DB.");
}
