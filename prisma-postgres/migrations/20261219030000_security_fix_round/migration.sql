-- Security fix round (audit B): MFA pending-secret shown-once marker,
-- publish snapshots on SiteVersion (rollback restores basics+media),
-- atomic webhook dedupe receipts, legacy publish-snapshot backfill.
ALTER TABLE "User" ADD COLUMN "mfaPendingShownAt" TIMESTAMP(3);
ALTER TABLE "SiteVersion" ADD COLUMN "publishedBasics" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteVersion" ADD COLUMN "publishedMedia" TEXT NOT NULL DEFAULT '';
CREATE TABLE "WebhookReceipt" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WebhookReceipt_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WebhookReceipt_eventKey_key" ON "WebhookReceipt"("eventKey");
CREATE INDEX "WebhookReceipt_createdAt_idx" ON "WebhookReceipt"("createdAt");
-- Backfill legacy PUBLISHED sites that predate publish snapshots: freeze
-- exactly what the old fallback served into the snapshot, so the fallback
-- can be removed without taking live sites offline or leaking draft edits.
UPDATE "Site" SET "publishedContent" = "content"
  WHERE "status" = 'PUBLISHED' AND "publishedContent" = '';
UPDATE "Site" SET "publishedServices" = "services"
  WHERE "status" = 'PUBLISHED' AND "publishedServices" = '';
UPDATE "Site" SET "publishedBasics" = json_build_object(
    'name', "name", 'category', "category", 'city', "city",
    'phone', "phone", 'whatsapp', "whatsapp")::text
  WHERE "status" = 'PUBLISHED' AND "publishedBasics" = '';
UPDATE "Site" SET "publishedMedia" = COALESCE((
    SELECT json_agg("id")::text FROM (
      SELECT "id" FROM "MediaAsset"
      WHERE "siteId" = "Site"."id" AND "userId" = "Site"."userId" AND "status" = 'READY'
      ORDER BY "sortOrder" ASC, "createdAt" ASC LIMIT 12) AS m
  ), '[]')
  WHERE "status" = 'PUBLISHED' AND "publishedMedia" = '';
UPDATE "SiteVersion" SET "publishedBasics" = "basics"
  WHERE "kind" = 'PUBLISHED' AND "publishedBasics" = '';
