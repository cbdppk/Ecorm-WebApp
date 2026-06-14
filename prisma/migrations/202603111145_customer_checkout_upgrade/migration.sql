ALTER TABLE "Order"
  ADD COLUMN "orderNumber" TEXT,
  ADD COLUMN "deliveryFeeCents" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "customerName" TEXT,
  ADD COLUMN "customerEmail" TEXT,
  ADD COLUMN "customerPhone" TEXT,
  ADD COLUMN "customerPhoneNormalized" TEXT,
  ADD COLUMN "whatsappNumber" TEXT,
  ADD COLUMN "whatsappNumberNormalized" TEXT,
  ADD COLUMN "whatsappOptIn" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "deliveryMethod" TEXT,
  ADD COLUMN "deliveryLabel" TEXT,
  ADD COLUMN "deliveryInstructions" TEXT;

UPDATE "Order"
SET "orderNumber" = 'BST-' || to_char("createdAt", 'YYYYMMDD') || '-' || upper(substr(md5("id"), 1, 8))
WHERE "orderNumber" IS NULL;

UPDATE "Order" o
SET "customerEmail" = u."email"
FROM "User" u
WHERE o."userId" = u."id"
  AND o."customerEmail" IS NULL;

ALTER TABLE "Order"
  ALTER COLUMN "orderNumber" SET NOT NULL;

CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");
CREATE INDEX "Order_customerEmail_createdAt_idx" ON "Order"("customerEmail", "createdAt");
CREATE INDEX "Order_customerPhoneNormalized_createdAt_idx" ON "Order"("customerPhoneNormalized", "createdAt");
