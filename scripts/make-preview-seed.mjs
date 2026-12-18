import { rmSync } from "node:fs";
import { execSync } from "node:child_process";

// Build prisma/preview-seed.db FRESH from the seed only (demo data +
// generated/env admin password). This deliberately never copies dev.db,
// which may contain real users, chats, and password hashes.
rmSync("prisma/preview-seed.db", { force: true });
const env = { ...process.env, DATABASE_URL: "file:./prisma/preview-seed.db" };
execSync("npx prisma db push", { stdio: "inherit", env });
execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env });
console.log("preview-seed.db rebuilt from seed only.");
