import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { getSession } from "@/server/auth/session";

const CART_COOKIE = "eb_cart_sid";
const CART_TTL_DAYS = 14;
const MAX_DISTINCT_ITEMS = 30;
const MAX_QTY_PER_ITEM = 10;

const addItemInputSchema = z.object({
  variantId: z.string().min(1),
  qty: z.coerce.number().int().min(1).max(MAX_QTY_PER_ITEM)
});

const updateQtySchema = z.object({
  itemId: z.string().min(1),
  qty: z.coerce.number().int().min(1).max(MAX_QTY_PER_ITEM)
});

const removeItemSchema = z.object({
  itemId: z.string().min(1)
});

function expiresAtDate() {
  return new Date(Date.now() + CART_TTL_DAYS * 24 * 60 * 60 * 1000);
}

function minimalCartSelect() {
  return {
    id: true,
    userId: true,
    sessionId: true,
    expiresAt: true,
    discountId: true,
    discount: {
      select: {
        id: true,
        code: true,
        type: true,
        value: true,
        maxDiscount: true,
        minOrderCents: true
      }
    },
    items: {
      orderBy: { id: "asc" as const },
      include: {
        variant: {
          include: {
            product: {
              select: {
                title: true,
                slug: true,
                status: true,
                images: {
                  where: { isPrimary: true },
                  take: 1,
                  select: { url: true, alt: true }
                }
              }
            }
          }
        }
      }
    }
  };
}

/** Calculate discount amount in cents given subtotal and a Discount record. */
export function calcDiscount(
  subtotalCents: number,
  discount: { type: string; value: number; maxDiscount: number | null; minOrderCents: number | null }
): number {
  if (discount.minOrderCents && subtotalCents < discount.minOrderCents) return 0;
  if (discount.type === "PERCENT") {
    const raw = Math.round((subtotalCents * discount.value) / 100);
    return discount.maxDiscount ? Math.min(raw, discount.maxDiscount) : raw;
  }
  // FIXED
  return Math.min(discount.value, subtotalCents);
}

async function getOrCreateSessionId(allowCreate: boolean) {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CART_COOKIE)?.value;
  if (existing) return existing;
  if (!allowCreate) return null;

  const generated = randomUUID();
  cookieStore.set(CART_COOKIE, generated, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_TTL_DAYS * 24 * 60 * 60
  });
  return generated;
}

async function findActiveCartByUserId(userId: string) {
  return prisma.cart.findFirst({
    where: {
      userId,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
    },
    orderBy: { createdAt: "desc" },
    select: minimalCartSelect()
  });
}

async function findActiveCartBySessionId(sessionId: string) {
  return prisma.cart.findFirst({
    where: {
      sessionId,
      userId: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
    },
    orderBy: { createdAt: "desc" },
    select: minimalCartSelect()
  });
}

async function mergeGuestCartIntoUserCart(userId: string, sessionId: string) {
  const guestCart = await findActiveCartBySessionId(sessionId);
  if (!guestCart || guestCart.items.length === 0) return;

  let userCart = await findActiveCartByUserId(userId);
  if (!userCart) {
    userCart = await prisma.cart.create({
      data: { userId, expiresAt: expiresAtDate() },
      select: minimalCartSelect()
    });
  }

  await prisma.$transaction(async (tx) => {
    for (const item of guestCart.items) {
      const existing = await tx.cartItem.findUnique({
        where: {
          cartId_variantId: {
            cartId: userCart.id,
            variantId: item.variantId
          }
        }
      });

      const nextQty = Math.min(MAX_QTY_PER_ITEM, (existing?.qty ?? 0) + item.qty);
      const latestVariant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        select: { priceCents: true }
      });
      if (!latestVariant) continue;

      await tx.cartItem.upsert({
        where: {
          cartId_variantId: {
            cartId: userCart.id,
            variantId: item.variantId
          }
        },
        update: {
          qty: nextQty,
          unitPriceCents: latestVariant.priceCents
        },
        create: {
          cartId: userCart.id,
          variantId: item.variantId,
          qty: nextQty,
          unitPriceCents: latestVariant.priceCents
        }
      });
    }

    await tx.cart.delete({ where: { id: guestCart.id } });
    await tx.cart.update({
      where: { id: userCart.id },
      data: { expiresAt: expiresAtDate() }
    });
  });
}

export async function getCartForRequest(opts?: { createIfMissing?: boolean }) {
  const createIfMissing = opts?.createIfMissing ?? false;
  const session = await getSession();

  if (session?.userId) {
    const sessionId = await getOrCreateSessionId(false);
    if (sessionId) {
      await mergeGuestCartIntoUserCart(session.userId, sessionId);
    }

    let cart = await findActiveCartByUserId(session.userId);
    if (!cart && createIfMissing) {
      cart = await prisma.cart.create({
        data: {
          userId: session.userId,
          expiresAt: expiresAtDate()
        },
        select: minimalCartSelect()
      });
    }
    return cart;
  }

  const sessionId = await getOrCreateSessionId(createIfMissing);
  if (!sessionId) return null;

  let cart = await findActiveCartBySessionId(sessionId);
  if (!cart && createIfMissing) {
    cart = await prisma.cart.create({
      data: {
        sessionId,
        expiresAt: expiresAtDate()
      },
      select: minimalCartSelect()
    });
  }

  return cart;
}

export async function addItemToCart(input: unknown) {
  const { variantId, qty } = addItemInputSchema.parse(input);

  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: {
      id: true,
      priceCents: true,
      product: {
        select: {
          status: true
        }
      }
    }
  });

  if (!variant || variant.product.status !== "ACTIVE") {
    throw new Error("Variant not available");
  }

  const cart = await getCartForRequest({ createIfMissing: true });
  if (!cart) throw new Error("Unable to create cart");

  const existing = await prisma.cartItem.findUnique({
    where: {
      cartId_variantId: {
        cartId: cart.id,
        variantId
      }
    }
  });

  if (!existing) {
    const distinctCount = await prisma.cartItem.count({ where: { cartId: cart.id } });
    if (distinctCount >= MAX_DISTINCT_ITEMS) {
      throw new Error("Cart item limit reached");
    }
  }

  const nextQty = Math.min(MAX_QTY_PER_ITEM, (existing?.qty ?? 0) + qty);

  await prisma.$transaction([
    prisma.cartItem.upsert({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId
        }
      },
      update: {
        qty: nextQty,
        unitPriceCents: variant.priceCents
      },
      create: {
        cartId: cart.id,
        variantId,
        qty: nextQty,
        unitPriceCents: variant.priceCents
      }
    }),
    prisma.cart.update({
      where: { id: cart.id },
      data: { expiresAt: expiresAtDate() }
    })
  ]);

  return getCartForRequest();
}

export async function updateCartItemQty(input: unknown) {
  const { itemId, qty } = updateQtySchema.parse(input);
  const cart = await getCartForRequest();
  if (!cart) throw new Error("Cart not found");

  await prisma.cartItem.updateMany({
    where: {
      id: itemId,
      cartId: cart.id
    },
    data: {
      qty
    }
  });

  await prisma.cart.update({
    where: { id: cart.id },
    data: { expiresAt: expiresAtDate() }
  });

  return getCartForRequest();
}

export async function removeCartItem(input: unknown) {
  const { itemId } = removeItemSchema.parse(input);
  const cart = await getCartForRequest();
  if (!cart) return null;

  await prisma.cartItem.deleteMany({
    where: {
      id: itemId,
      cartId: cart.id
    }
  });

  await prisma.cart.update({
    where: { id: cart.id },
    data: { expiresAt: expiresAtDate() }
  });

  return getCartForRequest();
}

export async function clearCart() {
  const cart = await getCartForRequest();
  if (!cart) return null;

  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  await prisma.cart.update({
    where: { id: cart.id },
    data: { expiresAt: expiresAtDate() }
  });

  return getCartForRequest();
}

export async function getServerValidatedCartTotals() {
  const cart = await getCartForRequest();
  if (!cart) {
    return { cart: null, subtotalCents: 0, discountCents: 0, totalCents: 0, currency: "GHS" };
  }

  let subtotalCents = 0;

  for (const item of cart.items) {
    const latest = item.variant.priceCents;
    if (item.unitPriceCents !== latest) {
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { unitPriceCents: latest }
      });
    }
    subtotalCents += latest * item.qty;
  }

  const discountCents = cart.discount
    ? calcDiscount(subtotalCents, cart.discount)
    : 0;
  const totalCents = Math.max(0, subtotalCents - discountCents);

  const freshCart = await getCartForRequest();
  return {
    cart: freshCart,
    subtotalCents,
    discountCents,
    totalCents,
    currency: "GHS"
  };
}

const couponSchema = z.object({ code: z.string().min(1).max(50).trim() });

export async function applyCoupon(input: unknown) {
  const { code } = couponSchema.parse(input);
  const cart = await getCartForRequest();
  if (!cart) throw new Error("Cart not found");

  const discount = await prisma.discount.findFirst({
    where: { code: { equals: code, mode: "insensitive" }, isActive: true }
  });

  if (!discount) throw new Error("Invalid or expired coupon code");

  const now = new Date();
  if (discount.startsAt && discount.startsAt > now) {
    throw new Error("This coupon is not yet active");
  }
  if (discount.endsAt && discount.endsAt < now) {
    throw new Error("This coupon has expired");
  }
  if (discount.maxRedemptions !== null && discount.redeemedCount >= discount.maxRedemptions) {
    throw new Error("This coupon has reached its usage limit");
  }

  await prisma.cart.update({
    where: { id: cart.id },
    data: { discountId: discount.id }
  });

  return getCartForRequest();
}

export async function removeCoupon() {
  const cart = await getCartForRequest();
  if (!cart) return null;

  await prisma.cart.update({
    where: { id: cart.id },
    data: { discountId: null }
  });

  return getCartForRequest();
}

export const cartConstraints = {
  maxDistinctItems: MAX_DISTINCT_ITEMS,
  maxQtyPerItem: MAX_QTY_PER_ITEM,
  ttlDays: CART_TTL_DAYS
};
