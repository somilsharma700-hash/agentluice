-- Security fix round (audit B): MFA pending-secret shown-once marker,
-- publish snapshots on SiteVersion (rollback restores basics+media),
-- atomic webhook dedupe receipts, legacy publish-snapshot backfill.
ALTER TABLE "User" ADD COLUMN "mfaPendingShownAt" DATETIME;
ALTER TABLE "SiteVersion" ADD COLUMN "publishedBasics" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteVersion" ADD COLUMN "publishedMedia" TEXT NOT NULL DEFAULT '';
CREATE TABLE "WebhookReceipt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "WebhookReceipt_eventKey_key" ON "WebhookReceipt"("eventKey");
CREATE INDEX "WebhookReceipt_createdAt_idx" ON "WebhookReceipt"("createdAt");
-- Backfill legacy PUBLISHED sites that predate publish snapshots: freeze
-- exactly what the old fallback served (current content/services/basics/
-- ready media) into the snapshot, so the fallback can be removed without
-- taking live sites offline or leaking later draft edits.
UPDATE "Site" SET "publishedContent" = "content"
  WHERE "status" = 'PUBLISHED' AND "publishedContent" = '';
UPDATE "Site" SET "publishedServices" = "services"
  WHERE "status" = 'PUBLISHED' AND "publishedServices" = '';
UPDATE "Site" SET "publishedBasics" = json_object(
    'name', "name", 'category', "category", 'city', "city",
    'phone', "phone", 'whatsapp', "whatsapp")
  WHERE "status" = 'PUBLISHED' AND "publishedBasics" = '';
UPDATE "Site" SET "publishedMedia" = COALESCE((
    SELECT json_group_array("id") FROM (
      SELECT "id" FROM "MediaAsset"
      WHERE "siteId" = "Site"."id" AND "userId" = "Site"."userId" AND "status" = 'READY'
      ORDER BY "sortOrder" ASC, "createdAt" ASC LIMIT 12)
  ), '[]')
  WHERE "status" = 'PUBLISHED' AND "publishedMedia" = '';
-- Backfill PUBLISHED SiteVersion rows from their own snapshot fields so
-- rollback to a pre-existing published version restores basics too.
-- (Media ids were not recorded per-version before this migration; those
-- versions keep publishedMedia='' and rollback keeps current live media
-- rather than guessing — see rollbackPublishAction.)
UPDATE "SiteVersion" SET "publishedBasics" = "basics"
  WHERE "kind" = 'PUBLISHED' AND "publishedBasics" = '';
