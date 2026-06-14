import { z } from "zod";

const positiveInt = z.coerce.number().int().min(0);

export const searchQuerySchema = z.object({
  q: z.string().trim().max(128).optional(),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional(),
  currency: z.string().trim().toUpperCase().max(8).optional(),
  minPriceCents: positiveInt.optional(),
  maxPriceCents: positiveInt.optional(),
  sort: z.enum(["relevance", "price_asc", "price_desc", "newest"]).default("relevance"),
  page: z.coerce.number().int().min(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(50).default(12)
}).superRefine((value, ctx) => {
  if (
    typeof value.minPriceCents === "number" &&
    typeof value.maxPriceCents === "number" &&
    value.minPriceCents > value.maxPriceCents
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["minPriceCents"],
      message: "minPriceCents cannot exceed maxPriceCents"
    });
  }
});

export const reindexBodySchema = z.object({
  productId: z.string().cuid().optional(),
  full: z.boolean().default(false)
});
