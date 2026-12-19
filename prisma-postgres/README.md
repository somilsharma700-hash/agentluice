# PostgreSQL migrations (production / Neon)

`schema.prisma` in this folder is GENERATED at build time by
`scripts/prepare-db.mjs` from `prisma/schema.prisma` (provider swapped to
postgresql) — do not edit or commit it. `migrations/` is committed and is
the versioned history applied with `prisma migrate deploy`.

When the schema changes:
1. Edit `prisma/schema.prisma`.
2. Generate the new migration SQL for both providers with
   `prisma migrate diff --from-schema <old> --to-schema <new> --script`
   into `prisma/migrations/<timestamp>_<name>/` and
   `prisma-postgres/migrations/<timestamp>_<name>/`.
3. Never edit an already-applied migration; add a new one.
4. If a database was created with `db push` (no migration history),
   baseline it once with `prisma migrate resolve --applied <migration>`
   before the first `migrate deploy` — do not force it.
