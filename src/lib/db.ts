import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { copyFileSync, existsSync, mkdirSync } from "fs";
import { dirname, join } from "path";

// Database, dual-mode:
// - DATABASE_URL = postgres://…  → production PostgreSQL (permanent,
//   shared across instances; schema pushed + seeded at build time by
//   scripts/prepare-db.mjs). This is the one-step production switch.
// - otherwise → SQLite file (local ./dev.db; on Vercel a seeded copy in
//   /tmp). The /tmp copy is per-instance and can reset on cold start, so
//   it is preview-only, never for real customer data.
export const isPostgres = /^postgres(ql)?:\/\//.test(process.env.DATABASE_URL ?? "");

function resolveSqliteUrl(): string {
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

const adapter = isPostgres
  ? new PrismaPg({ connectionString: process.env.DATABASE_URL })
  : new PrismaBetterSqlite3({ url: resolveSqliteUrl() });
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const db = globalForPrisma.prisma ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

// Best-effort audit for ordinary actions. Fail-closed access gates (client
// profile view, admin media view) write their audit row directly and show
// nothing if that write fails — they never use this helper.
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
