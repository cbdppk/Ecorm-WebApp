import { prisma } from "@/server/db/prisma";
import { getSession } from "@/server/auth/session";
import { clearCart, getServerValidatedCartTotals } from "@/server/services/payments/cart";
import { getStripeClient } from "@/server/services/payments/stripe";
import { normalizePhone } from "@/lib/phone";
import { describeDeliveryFee } from "@/lib/delivery";
import { checkoutInputSchema } from "@/server/validators/checkout";
import { generateOrderNumber } from "@/server/services/orders/order-number";

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

async function ensureCheckoutUser(emailFromInput: string) {
  const session = await getSession();
  if (session?.userId) {
    const existing = await prisma.user.findUnique({ where: { id: session.userId } });
    if (existing) return existing;

    const fallbackEmail = `${session.userId}@local.example.test`;
    return prisma.user.create({
      data: { id: session.userId, email: fallbackEmail, roles: ["USER"] }
    });
  }

  const normalizedEmail = emailFromInput.trim().toLowerCase();

  return prisma.user.upsert({
    where: { email: normalizedEmail },
    update: {},
    create: { email: normalizedEmail, roles: ["USER"] }
  });
}

async function reserveInventory(
  tx: Omit<typeof prisma, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">,
  items: Array<{ variantId: string; qty: number; variant: { sku: string } }>
) {
  for (const item of items) {
    const inv = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
    const available = (inv?.stockOnHand ?? 0) - (inv?.reserved ?? 0);

    if (available < item.qty) {
      throw new Error(`Insufficient stock for SKU: ${item.variant.sku}`);
    }

    await tx.inventory.upsert({
      where: { variantId: item.variantId },
      update: { reserved: { increment: item.qty } },
      create: { variantId: item.variantId, stockOnHand: 0, reserved: item.qty }
    });
  }
}

export async function createStripeCheckoutSession(input: unknown) {
  const parsed = checkoutInputSchema.parse(input);
  const stripe = getStripeClient();
  const appUrl = getAppUrl();
  const normalizedEmail = parsed.email.trim().toLowerCase();

  const { cart, subtotalCents, discountCents, totalCents, currency } =
    await getServerValidatedCartTotals();
  if (!cart || cart.items.length === 0) {
    throw new Error("Cart is empty");
  }

  const user = await ensureCheckoutUser(normalizedEmail);
  const delivery = describeDeliveryFee(subtotalCents, parsed.deliveryMethod);
  const grandTotalCents = totalCents + delivery.feeCents;
  const customerPhoneNormalized = normalizePhone(parsed.phone);
  const whatsappNumberNormalized = normalizePhone(parsed.whatsappNumber);
  const countryCode = parsed.country.trim().toUpperCase();

  // Create order + items + reserve inventory in one transaction
  const { order } = await prisma.$transaction(async (tx) => {
    const newOrder = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: user.id,
        status: "PAYMENT_PENDING",
        subtotalCents,
        discountCents,
        deliveryFeeCents: delivery.feeCents,
        totalCents: grandTotalCents,
        currency,
        discountId: cart.discountId ?? undefined,
        couponCode: cart.discount?.code ?? undefined,
        customerName: parsed.fullName,
        customerEmail: normalizedEmail,
        customerPhone: parsed.phone,
        customerPhoneNormalized: customerPhoneNormalized ?? undefined,
        whatsappNumber: parsed.whatsappNumber,
        whatsappNumberNormalized: whatsappNumberNormalized ?? undefined,
        whatsappOptIn: parsed.whatsappOptIn && Boolean(whatsappNumberNormalized),
        deliveryMethod: delivery.id,
        deliveryLabel: delivery.label,
        deliveryInstructions: parsed.deliveryInstructions,
        shippingAddressJson: {
          fullName: parsed.fullName,
          email: normalizedEmail,
          phone: parsed.phone,
          whatsappNumber: parsed.whatsappNumber ?? null,
          line1: parsed.addressLine1,
          line2: parsed.addressLine2 ?? null,
          city: parsed.city,
          region: parsed.region,
          postalCode: parsed.postalCode ?? null,
          country: countryCode,
          deliveryMethod: delivery.id,
          deliveryLabel: delivery.label,
          deliveryInstructions: parsed.deliveryInstructions ?? null
        }
      }
    });

    await tx.orderItem.createMany({
      data: cart.items.map((item) => ({
        orderId: newOrder.id,
        variantId: item.variantId,
        qty: item.qty,
        unitPriceCents: item.variant.priceCents,
        titleSnapshot: item.variant.product.title,
        skuSnapshot: item.variant.sku
      }))
    });

    // Reserve stock so two users can't buy the last item simultaneously
    await reserveInventory(tx, cart.items);

    return { order: newOrder };
  });

  try {
    const lineItems =
      discountCents > 0
        ? [
            {
              quantity: 1,
              price_data: {
                currency: currency.toLowerCase(),
                unit_amount: grandTotalCents,
                product_data: {
                  name: `Order ${order.orderNumber}`,
                  description: `${cart.items.length} item${cart.items.length === 1 ? "" : "s"} · ${delivery.label}`
                }
              }
            }
          ]
        : [
            ...cart.items.map((item) => ({
              quantity: item.qty,
              price_data: {
                currency: currency.toLowerCase(),
                unit_amount: item.variant.priceCents,
                product_data: { name: item.variant.product.title }
              }
            })),
            ...(delivery.feeCents > 0
              ? [
                  {
                    quantity: 1,
                    price_data: {
                      currency: currency.toLowerCase(),
                      unit_amount: delivery.feeCents,
                      product_data: {
                        name: delivery.label
                      }
                    }
                  }
                ]
              : [])
          ];

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${appUrl}/checkout/success?order_id=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout/cancel?order_id=${order.id}`,
      client_reference_id: order.id,
      customer_email: normalizedEmail,
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId: user.id,
        cartId: cart.id,
        deliveryMethod: delivery.id
      },
      payment_intent_data: {
        metadata: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          userId: user.id,
          deliveryMethod: delivery.id
        },
        shipping: {
          name: parsed.fullName,
          phone: parsed.phone,
          address: {
            line1: parsed.addressLine1,
            line2: parsed.addressLine2 ?? undefined,
            city: parsed.city,
            state: parsed.region,
            postal_code: parsed.postalCode ?? undefined,
            country: countryCode
          }
        }
      },
      line_items: lineItems
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "stripe",
        providerRef: session.id,
        status: "PROCESSING",
        amountCents: grandTotalCents,
        currency
      }
    });

    await clearCart();

    return {
      checkoutUrl: session.url,
      sessionId: session.id,
      orderId: order.id,
      orderNumber: order.orderNumber
    };
  } catch (error) {
    // Cancel order and release reserved inventory on Stripe error
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: "CANCELED" } });

      for (const item of cart.items) {
        await tx.inventory.updateMany({
          where: { variantId: item.variantId },
          data: { reserved: { decrement: item.qty } }
        });
      }
    });

    throw error;
  }
}
