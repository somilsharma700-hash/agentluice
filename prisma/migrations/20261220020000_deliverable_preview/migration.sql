-- Deliverable preview link (SQLite twin of the Postgres migration).
ALTER TABLE "ServiceDeliverable" ADD COLUMN "previewUrl" TEXT NOT NULL DEFAULT '';
