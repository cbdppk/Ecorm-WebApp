ALTER TABLE "Order"
  DROP CONSTRAINT IF EXISTS "order_total_consistent";

ALTER TABLE "Order"
  ADD CONSTRAINT "order_delivery_nonnegative" CHECK ("deliveryFeeCents" >= 0);

ALTER TABLE "Order"
  ADD CONSTRAINT "order_total_consistent"
  CHECK ("totalCents" = "subtotalCents" - "discountCents" + "deliveryFeeCents");
