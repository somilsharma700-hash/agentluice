import { existsSync } from "node:fs";
import { execSync } from "node:child_process";

// On hosts where the binary seed DB is not present (e.g. pushed via a
// text-only snapshot), create and seed it at build time.
if (!existsSync("prisma/preview-seed.db")) {
  console.log("preview-seed.db missing; creating and seeding...");
  const env = { ...process.env, DATABASE_URL: "file:./prisma/preview-seed.db" };
  execSync("npx prisma db push", { stdio: "inherit", env });
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env });
} else {
  console.log("preview-seed.db present.");
}
