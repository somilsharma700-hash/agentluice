-- Lead conversion / manual offline orders (additive only).
ALTER TABLE "Lead" ADD COLUMN "convertedAt" DATETIME;
ALTER TABLE "Order" ADD COLUMN "leadId" TEXT;
ALTER TABLE "Order" ADD COLUMN "paymentMethod" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Order" ADD COLUMN "paymentReference" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Order" ADD COLUMN "paidAt" DATETIME;
ALTER TABLE "Order" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'CHECKOUT';
ALTER TABLE "Order" ADD COLUMN "createdBy" TEXT NOT NULL DEFAULT '';
CREATE INDEX "Order_leadId_idx" ON "Order"("leadId");
