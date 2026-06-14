import { OrderStatus, Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/server/db/prisma";
import { generateOrderNumber } from "@/server/services/orders/order-number";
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

const createOrderFromCartSchema = z.object({
  cartId: z.string().cuid(),
  userId: z.string().cuid(),
  shippingAddressId: z.string().cuid().optional(),
  billingAddressId: z.string().cuid().optional(),
  currency: z.string().length(3).default("GHS")
});

const transitionOrderSchema = z.object({
  orderId: z.string().cuid(),
  toStatus: z.enum([
    "CREATED",
    "PAYMENT_PENDING",
    "PAID",
    "FULFILLING",
    "SHIPPED",
    "DELIVERED",
    "CANCELED",
    "REFUNDED"
  ]),
  changedByUserId: z.string().cuid().optional(),
  note: z.string().trim().min(2).max(240).optional()
});

const allowedTransitions: Record<OrderStatus, ReadonlyArray<OrderStatus>> = {
  CREATED: ["PAYMENT_PENDING", "CANCELED"],
  PAYMENT_PENDING: ["PAID", "CANCELED"],
  PAID: ["FULFILLING", "REFUNDED"],
  FULFILLING: ["SHIPPED", "CANCELED"],
  SHIPPED: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELED: [],
  REFUNDED: []
};

function toAddressSnapshot(
  address:
    | {
        id: string;
        fullName: string;
        phone: string | null;
        line1: string;
        line2: string | null;
        city: string;
        region: string;
        postalCode: string | null;
        country: string;
      }
    | null
) {
  if (!address) return undefined;

  return {
    id: address.id,
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    region: address.region,
    postalCode: address.postalCode,
    country: address.country
  };
}

function calculateDiscount(subtotalCents: number, discount: {
  type: "PERCENT" | "FIXED";
  value: number;
  minOrderCents: number | null;
  maxDiscount: number | null;
}) {
  if (discount.minOrderCents !== null && subtotalCents < discount.minOrderCents) {
    return 0;
  }

  const raw = discount.type === "PERCENT"
    ? Math.floor((subtotalCents * discount.value) / 100)
    : discount.value;

  const capped = discount.maxDiscount !== null ? Math.min(raw, discount.maxDiscount) : raw;
  return Math.max(0, Math.min(capped, subtotalCents));
}

export async function createOrderFromCart(rawInput: unknown, db: DbClient = prisma) {
  const input = createOrderFromCartSchema.parse(rawInput);

  return withTransaction(db, async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { id: input.cartId },
      include: {
        discount: true,
        items: {
          include: {
            variant: {
              include: {
                product: {
                  select: { id: true, title: true }
                }
              }
            }
          }
        }
      }
    });

    if (!cart) throw new DomainError("CART_NOT_FOUND", "Cart does not exist.");

    if (cart.userId && cart.userId !== input.userId) {
      throw new DomainError("FORBIDDEN", "Cart does not belong to this user.");
    }

    if (cart.items.length === 0) {
      throw new DomainError("CART_EMPTY", "Cannot create an order from an empty cart.");
    }

    const shippingAddress = input.shippingAddressId
      ? await tx.address.findFirst({ where: { id: input.shippingAddressId, userId: input.userId } })
      : null;

    const billingAddress = input.billingAddressId
      ? await tx.address.findFirst({ where: { id: input.billingAddressId, userId: input.userId } })
      : null;
    const customer = await tx.user.findUnique({
      where: { id: input.userId },
      select: { email: true }
    });

    const subtotalCents = cart.items.reduce((sum, item) => sum + item.qty * item.variant.priceCents, 0);
    const discountCents = cart.discount
      ? calculateDiscount(subtotalCents, cart.discount)
      : 0;

    const totalCents = subtotalCents - discountCents;

    for (const item of cart.items) {
      const updatedRows = await tx.$executeRaw`
        UPDATE "Inventory"
        SET "stockOnHand" = "stockOnHand" - ${item.qty}
        WHERE "variantId" = ${item.variantId}
          AND ("stockOnHand" - "reserved") >= ${item.qty}
      `;

      if (updatedRows !== 1) {
        throw new DomainError("INSUFFICIENT_STOCK", `Insufficient stock for variant ${item.variantId}.`);
      }
    }

    const order = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: input.userId,
        status: "CREATED",
        subtotalCents,
        discountCents,
        deliveryFeeCents: 0,
        totalCents,
        currency: input.currency,
        discountId: cart.discountId,
        couponCode: cart.discount?.code,
        customerName: shippingAddress?.fullName,
        customerEmail: customer?.email ?? undefined,
        customerPhone: shippingAddress?.phone ?? undefined,
        customerPhoneNormalized: shippingAddress?.phone?.replace(/[^\d+]/g, "") ?? undefined,
        deliveryMethod: shippingAddress ? "saved_address" : undefined,
        deliveryLabel: shippingAddress ? "Saved address delivery" : undefined,
        shippingAddressJson: toAddressSnapshot(shippingAddress),
        billingAddressJson: toAddressSnapshot(billingAddress),
        items: {
          create: cart.items.map((item) => ({
            variantId: item.variantId,
            qty: item.qty,
            unitPriceCents: item.variant.priceCents,
            titleSnapshot: item.variant.product.title,
            skuSnapshot: item.variant.sku
          }))
        },
        transitions: {
          create: {
            fromStatus: "CREATED",
            toStatus: "CREATED",
            note: "Order created"
          }
        }
      },
      include: {
        items: true,
        transitions: {
          orderBy: { createdAt: "asc" }
        }
      }
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cart.update({ where: { id: cart.id }, data: { discountId: null } });

    if (cart.discountId) {
      await tx.discount.update({
        where: { id: cart.discountId },
        data: { redeemedCount: { increment: 1 } }
      });
    }

    return order;
  });
}

export async function transitionOrderStatus(rawInput: unknown, db: DbClient = prisma) {
  const input = transitionOrderSchema.parse(rawInput);

  return withTransaction(db, async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: input.orderId },
      select: { id: true, status: true }
    });

    if (!order) throw new DomainError("ORDER_NOT_FOUND", "Order does not exist.");

    const allowed = allowedTransitions[order.status];
    if (!allowed.includes(input.toStatus)) {
      throw new DomainError(
        "INVALID_ORDER_STATUS_TRANSITION",
        `Cannot transition order from ${order.status} to ${input.toStatus}.`
      );
    }

    return tx.order.update({
      where: { id: input.orderId },
      data: {
        status: input.toStatus,
        transitions: {
          create: {
            fromStatus: order.status,
            toStatus: input.toStatus,
            changedByUserId: input.changedByUserId,
            note: input.note
          }
        }
      },
      include: {
        transitions: {
          orderBy: { createdAt: "asc" }
        }
      }
    });
  });
}
