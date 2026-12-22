-- Single-cart checkout: a PLAN_CART order backs every subscription it
-- bought, so Subscription.orderId is no longer unique (it stays the
-- refund/cancel scope key). No column is dropped; old code keeps
-- running against this schema.
DROP INDEX IF EXISTS "Subscription_orderId_key";
CREATE INDEX IF NOT EXISTS "Subscription_orderId_idx" ON "Subscription"("orderId");
