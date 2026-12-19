import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Migrate/CLI must use the direct (unpooled) connection when present:
    // pooled PgBouncer transaction mode breaks migrate advisory locks.
    // Runtime (src/lib/db.ts) keeps using pooled DATABASE_URL.
    url:
      process.env.DIRECT_URL ??
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.DATABASE_URL ??
      "file:./dev.db",
  },
});
