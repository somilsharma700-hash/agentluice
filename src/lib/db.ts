import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { copyFileSync, existsSync, mkdirSync } from "fs";
import { dirname, join } from "path";

// Database: SQLite file today (local ./dev.db; on Vercel a seeded copy in
// /tmp). The /tmp copy is per-instance and can reset on cold start, so real
// customer data needs the production PostgreSQL database — see
// docs/41-production-fix-delivery.md for the one-step switch (DATABASE_URL
// + provider change). The seed DB ships catalogue data only: no demo
// account, no client data.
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

// Internal product event for admin metrics. Best-effort, no third party.
export async function emitEvent(type: string, userId?: string, detail = "") {
  try {
    await db.event.create({ data: { type, userId, detail: detail.slice(0, 200) } });
  } catch { /* metrics only */ }
}

export function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  try { return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
