import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/server/db/prisma";
import {
  productCreateSchema,
  productDeleteSchema,
  productUpdateSchema,
  variantCreateForProductSchema,
  variantDeleteSchema,
  variantUpdateSchema
} from "@/server/validators";

import { adminProductSelect, storeProductSelect } from "./selects";

type DbClient = PrismaClient | Prisma.TransactionClient;
type ProductUpdateParsedInput = z.infer<typeof productUpdateSchema>;

function hasTransaction(db: DbClient): db is PrismaClient {
  return "$transaction" in db;
}

async function withTransaction<T>(db: DbClient, fn: (tx: Prisma.TransactionClient) => Promise<T>) {
  if (hasTransaction(db)) {
    return db.$transaction(fn);
  }

  return fn(db);
}

function whitelistProductUpdate(input: ProductUpdateParsedInput) {
  const update: Prisma.ProductUpdateInput = {};

  if (input.title !== undefined) update.title = input.title;
  if (input.slug !== undefined) update.slug = input.slug;
  if (input.description !== undefined) update.description = input.description;
  if (input.status !== undefined) update.status = input.status;

  return update;
}

export async function createProduct(rawInput: unknown, db: DbClient = prisma) {
  const input = productCreateSchema.parse(rawInput);

  return withTransaction(db, async (tx) => {
    const product = await tx.product.create({
      data: {
        title: input.title,
        slug: input.slug,
        description: input.description,
        status: input.status
      },
      select: { id: true }
    });

    if (input.categoryIds.length > 0) {
      const existingCategories = await tx.category.findMany({
        where: { id: { in: input.categoryIds } },
        select: { id: true }
      });

      if (existingCategories.length !== input.categoryIds.length) {
        throw new Error("One or more category IDs do not exist.");
      }

      await tx.productCategory.createMany({
        data: input.categoryIds.map((categoryId) => ({ productId: product.id, categoryId })),
        skipDuplicates: true
      });
    }

    await Promise.all(
      input.variants.map(async (variant) => {
        await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: variant.sku,
            priceCents: variant.priceCents,
            compareAtCents: variant.compareAtCents,
            currency: variant.currency,
            attributes: variant.attributes,
            inventory: {
              create: {
                stockOnHand: variant.stockOnHand,
                reserved: variant.reserved
              }
            }
          }
        });
      })
    );

    if (input.images.length > 0) {
      await tx.productImage.createMany({
        data: input.images.map((image) => ({
          productId: product.id,
          storageKey: image.storageKey,
          url: image.url,
          alt: image.alt,
          width: image.width,
          height: image.height,
          format: image.format,
          sortOrder: image.sortOrder,
          isPrimary: image.isPrimary
        }))
      });
    }

    return tx.product.findUniqueOrThrow({
      where: { id: product.id },
      select: adminProductSelect
    });
  });
}

export async function updateProduct(rawInput: unknown, db: DbClient = prisma) {
  const input = productUpdateSchema.parse(rawInput);

  return withTransaction(db, async (tx) => {
    const product = await tx.product.update({
      where: { id: input.productId },
      data: whitelistProductUpdate(input),
      select: { id: true }
    });

    if (input.categoryIds !== undefined) {
      const existingCategories = await tx.category.findMany({
        where: { id: { in: input.categoryIds } },
        select: { id: true }
      });

      if (existingCategories.length !== input.categoryIds.length) {
        throw new Error("One or more category IDs do not exist.");
      }

      await tx.productCategory.deleteMany({ where: { productId: input.productId } });

      if (input.categoryIds.length > 0) {
        await tx.productCategory.createMany({
          data: input.categoryIds.map((categoryId) => ({ productId: input.productId, categoryId })),
          skipDuplicates: true
        });
      }
    }

    return tx.product.findUniqueOrThrow({
      where: { id: product.id },
      select: adminProductSelect
    });
  });
}

export async function deleteProduct(rawInput: unknown, db: DbClient = prisma) {
  const input = productDeleteSchema.parse(rawInput);
  await db.product.delete({ where: { id: input.productId } });
}

export async function createVariant(rawInput: unknown, db: DbClient = prisma) {
  const input = variantCreateForProductSchema.parse(rawInput);

  return db.productVariant.create({
    data: {
      productId: input.productId,
      sku: input.sku,
      priceCents: input.priceCents,
      compareAtCents: input.compareAtCents,
      currency: input.currency,
      attributes: input.attributes,
      inventory: {
        create: {
          stockOnHand: input.stockOnHand,
          reserved: input.reserved
        }
      }
    },
    include: { inventory: true }
  });
}

export async function updateVariant(rawInput: unknown, db: DbClient = prisma) {
  const input = variantUpdateSchema.parse(rawInput);

  const data: Prisma.ProductVariantUpdateInput = {};

  if (input.sku !== undefined) data.sku = input.sku;
  if (input.priceCents !== undefined) data.priceCents = input.priceCents;
  if (input.compareAtCents !== undefined) data.compareAtCents = input.compareAtCents;
  if (input.currency !== undefined) data.currency = input.currency;
  if (input.attributes !== undefined) data.attributes = input.attributes;
  if (input.clearAttributes) data.attributes = Prisma.JsonNull;

  return db.productVariant.update({
    where: { id: input.variantId },
    data,
    include: { inventory: true }
  });
}

export async function deleteVariant(rawInput: unknown, db: DbClient = prisma) {
  const input = variantDeleteSchema.parse(rawInput);
  await db.productVariant.delete({ where: { id: input.variantId } });
}

export async function getStoreProductBySlug(slug: string, db: DbClient = prisma) {
  return db.product.findUnique({
    where: { slug },
    select: storeProductSelect
  });
}

export async function listStoreProducts(db: DbClient = prisma) {
  return db.product.findMany({
    where: {
      status: "ACTIVE"
    },
    select: storeProductSelect,
    orderBy: {
      createdAt: "desc"
    }
  });
}
