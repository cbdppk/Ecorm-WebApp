import type Stripe from "stripe";
import { prisma } from "@/server/db/prisma";
import { getStripeClient, getStripeWebhookSecret } from "@/server/services/payments/stripe";
import { sendOrderConfirmationEmail } from "@/server/services/email/order-confirmation";

function eventLogId(eventId: string) {
  return `stripe_evt_${eventId}`;
}

async function transitionOrderStatus(
  orderId: string,
  to: "PAID" | "CANCELED" | "REFUNDED",
  allowedFrom: string[]
) {
  await prisma.order.updateMany({
    where: { id: orderId, status: { in: allowedFrom as never[] } },
    data: { status: to }
  });
}

async function markPaymentSucceededByOrder(
  orderId: string,
  providerRef: string,
  amountCents?: number,
  currency?: string
) {
  await prisma.payment.updateMany({
    where: { orderId, provider: "stripe" },
    data: {
      providerRef,
      status: "SUCCEEDED",
      ...(typeof amountCents === "number" ? { amountCents } : {}),
      ...(typeof currency === "string" ? { currency: currency.toUpperCase() } : {})
    }
  });
}

async function markPaymentFailedByRef(providerRef: string) {
  const payment = await prisma.payment.findFirst({
    where: { provider: "stripe", providerRef },
    select: { orderId: true }
  });
  if (!payment) return;

  await prisma.payment.updateMany({
    where: { provider: "stripe", providerRef },
    data: { status: "FAILED" }
  });
  await transitionOrderStatus(payment.orderId, "CANCELED", ["PAYMENT_PENDING", "CREATED"]);
  await releaseInventory(payment.orderId);
}

async function markRefundedByPaymentIntent(paymentIntentId: string) {
  const payment = await prisma.payment.findFirst({
    where: { provider: "stripe", providerRef: paymentIntentId },
    select: { orderId: true }
  });
  if (!payment) return;

  await prisma.payment.updateMany({
    where: { provider: "stripe", providerRef: paymentIntentId },
    data: { status: "REFUNDED" }
  });
  await transitionOrderStatus(payment.orderId, "REFUNDED", [
    "PAID",
    "FULFILLING",
    "SHIPPED",
    "DELIVERED"
  ]);
}

/** On payment success: deduct stockOnHand and clear the reservation */
async function commitInventory(orderId: string) {
  const items = await prisma.orderItem.findMany({
    where: { orderId },
    select: { variantId: true, qty: true }
  });

  await prisma.$transaction(
    items.map((item) =>
      prisma.inventory.updateMany({
        where: { variantId: item.variantId },
        data: {
          stockOnHand: { decrement: item.qty },
          reserved: { decrement: item.qty }
        }
      })
    )
  );
}

/** On cancellation/expiry: release the reserved stock without deducting */
async function releaseInventory(orderId: string) {
  const items = await prisma.orderItem.findMany({
    where: { orderId },
    select: { variantId: true, qty: true }
  });

  await prisma.$transaction(
    items.map((item) =>
      prisma.inventory.updateMany({
        where: { variantId: item.variantId, reserved: { gte: item.qty } },
        data: { reserved: { decrement: item.qty } }
      })
    )
  );
}

async function sendConfirmationEmail(orderId: string) {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { email: true } },
        items: { select: { titleSnapshot: true, qty: true, unitPriceCents: true } }
      }
    });

    if (!order?.user?.email) return;

    await sendOrderConfirmationEmail({
      to: order.user.email,
      orderId: order.id,
      items: order.items,
      totalCents: order.totalCents,
      currency: order.currency
    });
  } catch (err) {
    // Non-critical — log but don't fail the webhook
    console.error("[webhook] Failed to send confirmation email:", err);
  }
}

async function applyEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;
      if (!orderId) return;
      const shippingDetails = (
        session as Stripe.Checkout.Session & {
          shipping_details?: {
            name?: string | null;
            address?: {
              line1?: string | null;
              line2?: string | null;
              city?: string | null;
              state?: string | null;
              postal_code?: string | null;
              country?: string | null;
            } | null;
          } | null;
        }
      ).shipping_details;

      const providerRef =
        typeof session.payment_intent === "string" ? session.payment_intent : session.id;

      await markPaymentSucceededByOrder(
        orderId,
        providerRef,
        typeof session.amount_total === "number" ? session.amount_total : undefined,
        session.currency ?? undefined
      );
      await transitionOrderStatus(orderId, "PAID", ["PAYMENT_PENDING", "CREATED"]);
      await commitInventory(orderId);
      await sendConfirmationEmail(orderId);
      // Save shipping address if Stripe collected it
      if (shippingDetails?.address) {
        await prisma.order.update({
          where: { id: orderId },
          data: {
            shippingAddressJson: {
              name: shippingDetails.name ?? null,
              line1: shippingDetails.address.line1 ?? null,
              line2: shippingDetails.address.line2 ?? null,
              city: shippingDetails.address.city ?? null,
              region: shippingDetails.address.state ?? null,
              postalCode: shippingDetails.address.postal_code ?? null,
              country: shippingDetails.address.country ?? null
            }
          }
        });
      }
      // Increment coupon redemption count if one was used
      const paidOrder = await prisma.order.findUnique({
        where: { id: orderId },
        select: { discountId: true }
      });
      if (paidOrder?.discountId) {
        await prisma.discount.update({
          where: { id: paidOrder.discountId },
          data: { redeemedCount: { increment: 1 } }
        });
      }
      return;
    }

    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;
      if (!orderId) return;
      await transitionOrderStatus(orderId, "CANCELED", ["PAYMENT_PENDING", "CREATED"]);
      await releaseInventory(orderId);
      return;
    }

    case "payment_intent.payment_failed": {
      const pi = event.data.object as Stripe.PaymentIntent;
      await markPaymentFailedByRef(pi.id);
      return;
    }

    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      if (typeof charge.payment_intent === "string") {
        await markRefundedByPaymentIntent(charge.payment_intent);
      }
      return;
    }

    default:
      return;
  }
}

export function constructStripeEvent(payload: string, signature: string) {
  const stripe = getStripeClient();
  const secret = getStripeWebhookSecret();
  return stripe.webhooks.constructEvent(payload, signature, secret);
}

function isPrismaUniqueViolation(error: unknown) {
  if (!error || typeof error !== "object") return false;
  return "code" in error && (error as { code?: string }).code === "P2002";
}

export async function handleStripeWebhookEvent(event: Stripe.Event) {
  try {
    await prisma.auditLog.create({
      data: {
        id: eventLogId(event.id),
        action: "STRIPE_EVENT_RECEIVED",
        entityType: "stripe_event",
        entityId: event.id,
        afterJson: { type: event.type, created: event.created }
      }
    });
  } catch (error) {
    if (isPrismaUniqueViolation(error)) {
      return { duplicated: true };
    }
    throw error;
  }

  await applyEvent(event);
  return { duplicated: false };
}
