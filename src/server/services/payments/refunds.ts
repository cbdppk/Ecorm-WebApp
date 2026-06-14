import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { getStripeClient } from "@/server/services/payments/stripe";

const refundInputSchema = z.object({
  orderId: z.string().min(1),
  actorUserId: z.string().min(1),
  reason: z.string().trim().max(300).optional(),
  ip: z.string().optional(),
  userAgent: z.string().optional()
});

export async function refundOrder(input: unknown) {
  const { orderId, actorUserId, reason, ip, userAgent } = refundInputSchema.parse(input);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      payments: {
        where: {
          provider: "stripe",
          status: "SUCCEEDED"
        },
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });

  if (!order) throw new Error("Order not found");
  if (!["PAID", "FULFILLING", "SHIPPED", "DELIVERED"].includes(order.status)) {
    throw new Error(`Order cannot be refunded from status ${order.status}`);
  }

  const payment = order.payments[0];
  if (!payment) throw new Error("No successful Stripe payment found");
  if (!payment.providerRef.startsWith("pi_")) {
    throw new Error("Payment is not linked to a Stripe payment_intent yet");
  }

  const stripe = getStripeClient();
  const refund = await stripe.refunds.create({
    payment_intent: payment.providerRef,
    reason: "requested_by_customer",
    metadata: {
      orderId: order.id,
      actorUserId,
      internalReason: reason ?? ""
    }
  });

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "REFUNDED"
      }
    }),
    prisma.order.update({
      where: { id: order.id },
      data: {
        status: "REFUNDED"
      }
    }),
    prisma.auditLog.create({
      data: {
        actorUserId,
        action: "ORDER_REFUND_INITIATED",
        entityType: "order",
        entityId: order.id,
        beforeJson: {
          orderStatus: order.status,
          paymentStatus: payment.status,
          providerRef: payment.providerRef
        },
        afterJson: {
          orderStatus: "REFUNDED",
          paymentStatus: "REFUNDED",
          refundId: refund.id,
          reason: reason ?? null
        },
        ip,
        userAgent
      }
    })
  ]);

  return {
    orderId: order.id,
    refundId: refund.id,
    status: "REFUNDED"
  };
}
