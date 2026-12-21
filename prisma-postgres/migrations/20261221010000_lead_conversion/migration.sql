-- Lead conversion / manual offline orders (additive only; no existing
-- column is altered or dropped, so old code keeps running against it).
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "convertedAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "leadId" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentMethod" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentReference" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paidAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'CHECKOUT';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "createdBy" TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS "Order_leadId_idx" ON "Order"("leadId");
DO $$ BEGIN
  ALTER TABLE "Order" ADD CONSTRAINT "Order_leadId_fkey"
    FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
