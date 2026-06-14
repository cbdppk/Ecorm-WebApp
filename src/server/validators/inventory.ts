import { z } from "zod";

const variantIdSchema = z.string().cuid();

export const inventoryAdjustSchema = z.object({
  variantId: variantIdSchema,
  deltaStockOnHand: z.number().int().min(-1_000_000).max(1_000_000).default(0),
  deltaReserved: z.number().int().min(-1_000_000).max(1_000_000).default(0),
  reason: z.string().trim().min(2).max(240).optional()
}).refine((value) => !(value.deltaStockOnHand === 0 && value.deltaReserved === 0), {
  message: "At least one delta must be non-zero",
  path: ["deltaStockOnHand"]
});

export const inventoryReserveSchema = z.object({
  variantId: variantIdSchema,
  quantity: z.number().int().positive().max(100_000)
});

export const inventoryReleaseSchema = inventoryReserveSchema;
export const inventoryCommitReservedSchema = inventoryReserveSchema;
