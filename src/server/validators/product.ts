import { z } from "zod";

const slugSchema = z
  .string()
  .min(2)
  .max(160)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be kebab-case");

const skuSchema = z
  .string()
  .min(3)
  .max(64)
  .regex(/^[A-Z0-9_-]+$/, "SKU must be uppercase and contain only A-Z, 0-9, _ or -");

const moneyCentsSchema = z.number().int().min(0).max(100_000_000);
const optionalText = z.string().trim().min(1).max(5000).optional();

const variantAttributesSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional();

export const productImageInputSchema = z.object({
  storageKey: z.string().trim().min(3).max(255),
  url: z.url().max(2048),
  alt: z.string().trim().min(1).max(140).optional(),
  width: z.number().int().positive().max(10000).optional(),
  height: z.number().int().positive().max(10000).optional(),
  format: z.string().trim().min(1).max(40).optional(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isPrimary: z.boolean().default(false)
});

export const variantCreateSchema = z.object({
  sku: skuSchema,
  priceCents: moneyCentsSchema,
  compareAtCents: moneyCentsSchema.optional(),
  currency: z.string().length(3).default("GHS"),
  attributes: variantAttributesSchema,
  stockOnHand: z.number().int().min(0).max(10_000_000).default(0),
  reserved: z.number().int().min(0).max(10_000_000).default(0)
}).refine((value) => value.reserved <= value.stockOnHand, {
  message: "reserved must be less than or equal to stockOnHand",
  path: ["reserved"]
});

export const variantUpdateSchema = z.object({
  variantId: z.string().cuid(),
  sku: skuSchema.optional(),
  priceCents: moneyCentsSchema.optional(),
  compareAtCents: moneyCentsSchema.nullable().optional(),
  currency: z.string().length(3).optional(),
  attributes: variantAttributesSchema,
  clearAttributes: z.boolean().default(false)
});

export const productCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: slugSchema,
  description: optionalText,
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  categoryIds: z.array(z.string().cuid()).max(30).default([]),
  variants: z.array(variantCreateSchema).min(1).max(50),
  images: z.array(productImageInputSchema).max(25).default([])
});

export const productUpdateSchema = z.object({
  productId: z.string().cuid(),
  title: z.string().trim().min(2).max(120).optional(),
  slug: slugSchema.optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
  categoryIds: z.array(z.string().cuid()).max(30).optional()
});

export const productDeleteSchema = z.object({
  productId: z.string().cuid()
});

export const variantCreateForProductSchema = variantCreateSchema.extend({
  productId: z.string().cuid()
});

export const variantDeleteSchema = z.object({
  variantId: z.string().cuid()
});

export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type VariantCreateInput = z.infer<typeof variantCreateForProductSchema>;
export type VariantUpdateInput = z.infer<typeof variantUpdateSchema>;
