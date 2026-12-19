// Data-retention cleanup. Dry-run by default; pass --apply to delete.
// Policy (docs/47): auth attempts 7d, expired rate buckets, read
// notifications 180d, succeeded jobs 90d, dead jobs kept for inspection,
// audit log kept, published site versions kept, draft versions newest 50.
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
const url = process.env.DATABASE_URL ?? "file:./dev.db";
const adapter = /^postgres(ql)?:\/\//.test(url)
  ? new PrismaPg({ connectionString: url })
  : new PrismaBetterSqlite3({ url });
const db = new PrismaClient({ adapter });
const apply = process.argv.includes("--apply");
const days = (n: number) => new Date(Date.now() - n * 86400000);
async function main() {
  const jobs: [string, () => Promise<number>, () => Promise<{ count: number }>][] = [
    ["authAttempt>7d",
      () => db.authAttempt.count({ where: { createdAt: { lt: days(7) } } }),
      () => db.authAttempt.deleteMany({ where: { createdAt: { lt: days(7) } } })],
    ["rateBucket expired",
      () => db.rateBucket.count({ where: { expiresAt: { lt: new Date() } } }),
      () => db.rateBucket.deleteMany({ where: { expiresAt: { lt: new Date() } } })],
    ["notification read>180d",
      () => db.notification.count({ where: { readAt: { lt: days(180) } } }),
      () => db.notification.deleteMany({ where: { readAt: { lt: days(180) } } })],
    ["job succeeded>90d",
      () => db.job.count({ where: { status: "SUCCEEDED", updatedAt: { lt: days(90) } } }),
      () => db.job.deleteMany({ where: { status: "SUCCEEDED", updatedAt: { lt: days(90) } } })],
    ["session expired",
      () => db.session.count({ where: { expiresAt: { lt: new Date() } } }),
      () => db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } })],
  ];
  for (const [name, count, del] of jobs) {
    const n = await count();
    console.log(`${apply ? "DELETE" : "DRY-RUN"} ${name}: ${n}`);
    if (apply && n) await del();
  }
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });
