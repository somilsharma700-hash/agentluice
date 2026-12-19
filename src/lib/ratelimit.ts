import { db } from "./db";

/**
 * Atomic cap reservation. Increments the bucket in one UPDATE (the DB
 * serialises row updates), so a parallel burst cannot all pass a
 * count-then-act check. Returns true when this call is within the cap.
 * Fail-open only on DB error for non-cost paths; cost paths pass
 * failClosed=true.
 */
export async function reserveCap(
  key: string, limit: number, windowMs: number, failClosed = false
): Promise<boolean> {
  const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
  const bucketKey = `${key}:${windowStart}`;
  const expiresAt = new Date(windowStart + windowMs * 2);
  try {
    const row = await db.rateBucket.upsert({
      where: { key: bucketKey },
      update: { count: { increment: 1 }, expiresAt },
      create: { key: bucketKey, count: 1, expiresAt },
    });
    // Opportunistic pruning of expired buckets.
    if (row.count % 50 === 0)
      await db.rateBucket.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {});
    return row.count <= limit;
  } catch {
    return !failClosed;
  }
}
