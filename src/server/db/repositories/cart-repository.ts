import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/server/db/prisma";
import { DomainError } from "./errors";

type DbClient = PrismaClient | Prisma.TransactionClient;

function hasTransaction(db: DbClient): db is PrismaClient {
  return "$transaction" in db;
}

async function withTransaction<T>(db: DbClient, fn: (tx: Prisma.TransactionClient) => Promise<T>) {
  if (hasTransaction(db)) {
    return db.$transaction(fn);
  }

  return fn(db);
}

const cartIdentitySchema = z
  .object({
    userId: z.string().cuid().optional(),
    sessionId: z.string().trim().min(8).max(128).optional()
  })
  .refine((value) => !!value.userId || !!value.sessionId, {
    message: "userId or sessionId must be provided"
  });

const addCartItemSchema = cartIdentitySchema.extend({
  cartId: z.string().cuid().optional(),
  variantId: z.string().cuid(),
  qty: z.number().int().positive().max(100)
});

const updateCartQtySchema = z.object({
  cartId: z.string().cuid(),
  variantId: z.string().cuid(),
  qty: z.number().int().min(0).max(100)
});

const removeCartItemSchema = z.object({
  cartId: z.string().cuid(),
  variantId: z.string().cuid()
});

const applyCouponSchema = z.object({
  cartId: z.string().cuid(),
  code: z.string().trim().min(3).max(64)
});

async function findOrCreateCart(identity: z.infer<typeof cartIdentitySchema>, db: DbClient) {
  const whereByOwner = identity.userId
    ? { userId: identity.userId }
    : { sessionId: identity.sessionId! };

  const existing = await db.cart.findFirst({ where: whereByOwner });
  if (existing) return existing;

  return db.cart.create({
    data: {
      userId: identity.userId,
      sessionId: identity.sessionId,
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
    }
  });
}

export async function getOrCreateCart(rawIdentity: unknown, db: DbClient = prisma) {
  const identity = cartIdentitySchema.parse(rawIdentity);
  return findOrCreateCart(identity, db);
}

export async function addCartItem(rawInput: unknown, db: DbClient = prisma) {
  const input = addCartItemSchema.parse(rawInput);

  return withTransaction(db, async (tx) => {
    const cart = input.cartId
      ? await tx.cart.findUnique({ where: { id: input.cartId } })
      : await findOrCreateCart({ userId: input.userId, sessionId: input.sessionId }, tx);

    if (!cart) throw new DomainError("CART_NOT_FOUND", "Cart does not exist.");

    const variant = await tx.productVariant.findUnique({
      where: { id: input.variantId },
      select: { id: true, priceCents: true }
    });

    if (!variant) throw new DomainError("VARIANT_NOT_FOUND", "Variant does not exist.");

    await tx.cartItem.upsert({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId: input.variantId
        }
      },
      create: {
        cartId: cart.id,
        variantId: input.variantId,
        qty: input.qty,
        unitPriceCents: variant.priceCents
      },
      update: {
        qty: { increment: input.qty },
        unitPriceCents: variant.priceCents
      }
    });

    return tx.cart.findUniqueOrThrow({
      where: { id: cart.id },
      include: {
        items: true,
        discount: true
      }
    });
  });
}

export async function updateCartItemQty(rawInput: unknown, db: DbClient = prisma) {
  const input = updateCartQtySchema.parse(rawInput);

  if (input.qty === 0) {
    await db.cartItem.deleteMany({
      where: {
        cartId: input.cartId,
        variantId: input.variantId
      }
    });
    return;
  }

  await db.cartItem.update({
    where: {
      cartId_variantId: {
        cartId: input.cartId,
        variantId: input.variantId
      }
    },
    data: {
      qty: input.qty
    }
  });
}

export async function removeCartItem(rawInput: unknown, db: DbClient = prisma) {
  const input = removeCartItemSchema.parse(rawInput);

  await db.cartItem.deleteMany({
    where: {
      cartId: input.cartId,
      variantId: input.variantId
    }
  });
}

export async function clearCart(cartId: string, db: DbClient = prisma) {
  await db.cartItem.deleteMany({ where: { cartId } });
  await db.cart.update({ where: { id: cartId }, data: { discountId: null } });
}

export async function applyCouponToCart(rawInput: unknown, db: DbClient = prisma) {
  const input = applyCouponSchema.parse(rawInput);
  const now = new Date();

  const discount = await db.discount.findFirst({
    where: {
      code: input.code,
      isActive: true,
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }]
    }
  });

  if (!discount) {
    throw new DomainError("DISCOUNT_NOT_FOUND", "Discount code is invalid or expired.");
  }

  await db.cart.update({
    where: { id: input.cartId },
    data: { discountId: discount.id }
  });

  return discount;
}
