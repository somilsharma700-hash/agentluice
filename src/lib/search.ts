import { isPostgres } from "./db";
/** Case-insensitive contains that works on both databases.
 * Postgres contains is case-sensitive, so it needs mode:"insensitive";
 * SQLite LIKE is already case-insensitive for ASCII and rejects `mode`. */
export function ci(q: string): { contains: string; mode?: "insensitive" } {
  return isPostgres ? { contains: q, mode: "insensitive" } : { contains: q };
}
