-- Lead pipeline fields (SQLite twin of the Postgres migration).
ALTER TABLE "Lead" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'Website';
ALTER TABLE "Lead" ADD COLUMN "followUpAt" DATETIME;
CREATE INDEX IF NOT EXISTS "Lead_followUpAt_idx" ON "Lead"("followUpAt");
