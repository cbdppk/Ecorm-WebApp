import type { PrismaClient, Prisma } from "@prisma/client";

import { DomainError } from "./errors";
import {
  inventoryAdjustSchema,
  inventoryCommitReservedSchema,
  inventoryReleaseSchema,
  inventoryReserveSchema
} from "@/server/validators";

type DbClient = PrismaClient | Prisma.TransactionClient;

async function ensureInventoryRow(db: DbClient, variantId: string) {
  await db.inventory.upsert({
    where: { variantId },
    create: { variantId, stockOnHand: 0, reserved: 0 },
    update: {}
  });
}

export async function adjustInventory(db: DbClient, rawInput: unknown) {
  const input = inventoryAdjustSchema.parse(rawInput);
  await ensureInventoryRow(db, input.variantId);

  const updatedRows = await db.$executeRaw`
    UPDATE "Inventory"
    SET
      "stockOnHand" = "stockOnHand" + ${input.deltaStockOnHand},
      "reserved" = "reserved" + ${input.deltaReserved}
    WHERE "variantId" = ${input.variantId}
      AND ("stockOnHand" + ${input.deltaStockOnHand}) >= 0
      AND ("reserved" + ${input.deltaReserved}) >= 0
      AND ("reserved" + ${input.deltaReserved}) <= ("stockOnHand" + ${input.deltaStockOnHand})
  `;

  if (updatedRows !== 1) {
    throw new DomainError("INVENTORY_CONSTRAINT", "Inventory update would violate stock/reserved constraints.");
  }

  return db.inventory.findUniqueOrThrow({ where: { variantId: input.variantId } });
}

export async function reserveInventory(db: DbClient, rawInput: unknown) {
  const input = inventoryReserveSchema.parse(rawInput);
  await ensureInventoryRow(db, input.variantId);

  const updatedRows = await db.$executeRaw`
    UPDATE "Inventory"
    SET "reserved" = "reserved" + ${input.quantity}
    WHERE "variantId" = ${input.variantId}
      AND ("stockOnHand" - "reserved") >= ${input.quantity}
  `;

  if (updatedRows !== 1) {
    throw new DomainError("INSUFFICIENT_STOCK", "Not enough available stock to reserve inventory.");
  }

  return db.inventory.findUniqueOrThrow({ where: { variantId: input.variantId } });
}

export async function releaseInventory(db: DbClient, rawInput: unknown) {
  const input = inventoryReleaseSchema.parse(rawInput);
  await ensureInventoryRow(db, input.variantId);

  const updatedRows = await db.$executeRaw`
    UPDATE "Inventory"
    SET "reserved" = "reserved" - ${input.quantity}
    WHERE "variantId" = ${input.variantId}
      AND "reserved" >= ${input.quantity}
  `;

  if (updatedRows !== 1) {
    throw new DomainError("INVENTORY_CONSTRAINT", "Cannot release more inventory than reserved.");
  }

  return db.inventory.findUniqueOrThrow({ where: { variantId: input.variantId } });
}

export async function commitReservedInventory(db: DbClient, rawInput: unknown) {
  const input = inventoryCommitReservedSchema.parse(rawInput);
  await ensureInventoryRow(db, input.variantId);

  const updatedRows = await db.$executeRaw`
    UPDATE "Inventory"
    SET
      "stockOnHand" = "stockOnHand" - ${input.quantity},
      "reserved" = "reserved" - ${input.quantity}
    WHERE "variantId" = ${input.variantId}
      AND "reserved" >= ${input.quantity}
      AND "stockOnHand" >= ${input.quantity}
  `;

  if (updatedRows !== 1) {
    throw new DomainError("INVENTORY_CONSTRAINT", "Cannot commit reserved inventory; reservation is insufficient.");
  }

  return db.inventory.findUniqueOrThrow({ where: { variantId: input.variantId } });
}
