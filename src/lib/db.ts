import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { copyFileSync, existsSync, mkdirSync } from "fs";
import { dirname, join } from "path";

// Local dev: SQLite file ./dev.db (unchanged flow).
// Preview (e.g. Vercel): set DATABASE_URL=file:/tmp/agentluice.db (the
// repository/Vercel slug remains "agentluice"; the product is Louis Agent).
// On first
// use the seeded template DB (prisma/preview-seed.db) is copied to /tmp so
// demo login works on a fresh deployment. Preview data MAY RESET on cold
// start/redeploy. Real launch needs PostgreSQL (+RLS) - see DELIVERY_NOTES.
function resolveUrl(): string {
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  if (url.startsWith("file:/tmp/")) {
    const target = url.slice("file:".length);
    if (!existsSync(target)) {
      const candidates = [
        join(process.cwd(), "prisma", "preview-seed.db"),
        join(process.cwd(), ".next", "server", "prisma", "preview-seed.db"),
      ];
      const seed = candidates.find((c) => existsSync(c));
      if (seed) {
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(seed, target);
      }
    }
  }
  return url;
}

const adapter = new PrismaBetterSqlite3({ url: resolveUrl() });
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const db = globalForPrisma.prisma ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

// Best-effort audit for ordinary actions. Admin content access does NOT use
// this helper: it writes its audit row in the same transaction as the access
// grant, fail-closed (see adminViewWorkspaceAction in actions.ts).
export async function audit(actor: string, action: string, detail = "", actorId?: string) {
  try {
    await db.auditLog.create({ data: { actor, action, detail: detail.slice(0, 500), actorId } });
  } catch { /* best-effort only; never used to gate private content */ }
}
