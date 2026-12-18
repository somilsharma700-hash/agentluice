import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

// Local dev: SQLite file. Production: swap adapter to @prisma/adapter-pg
// and point DATABASE_URL at Neon/Postgres — schema is Postgres-compatible.
const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
});

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

export async function audit(actor: string, action: string, detail = "") {
  try {
    await db.auditLog.create({ data: { actor, action, detail } });
  } catch {
    // audit must never break the main flow
  }
}
