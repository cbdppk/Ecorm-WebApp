import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { Badge, getStatusVariant } from "@/components/ui/badge";
import { normalizePhone } from "@/lib/phone";

const paramsSchema = z.object({
  orderId: z.string().min(1)
});

function toMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

const statusDescriptions: Record<string, string> = {
  CREATED: "Order has been created",
  PAYMENT_PENDING: "Awaiting payment confirmation",
  PAID: "Payment received successfully",
  FULFILLING: "Order is being prepared",
  SHIPPED: "Order has been shipped",
  DELIVERED: "Order has been delivered",
  CANCELED: "Order was canceled",
  REFUNDED: "Order has been refunded"
};

export default async function OrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const session = await getSession();
  if (!session) notFound();

  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) notFound();

  const order = await prisma.order.findFirst({
    where: {
      id: parsed.data.orderId,
      userId: session.userId
    },
    include: {
      items: { orderBy: { id: "asc" } },
      payments: { orderBy: { createdAt: "desc" } }
    }
  });

  if (!order) notFound();

  const orderDate = new Date(order.createdAt).toLocaleDateString("en-GH", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
  const shippingAddress =
    order.shippingAddressJson && typeof order.shippingAddressJson === "object"
      ? (order.shippingAddressJson as Record<string, string | null>)
      : null;
  const supportWhatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER;
  const normalizedSupportPhone = supportWhatsappNumber ? normalizePhone(supportWhatsappNumber) : null;
  const supportLink =
    normalizedSupportPhone && order.orderNumber
      ? `https://wa.me/${normalizedSupportPhone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
          `Hello, I need help with order ${order.orderNumber}.`
        )}`
      : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-zinc-500">
        <Link href="/" className="transition-colors hover:text-zinc-300">
          Home
        </Link>
        <span>/</span>
        <span className="text-zinc-400">Order Details</span>
      </nav>

      {/* Order header */}
      <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Order Number</p>
            <p className="mt-1 font-mono text-sm text-zinc-300">{order.orderNumber}</p>
            <p className="mt-1 text-xs text-zinc-600">Internal ID: {order.id}</p>
            <p className="mt-1 text-xs text-zinc-600">Placed on {orderDate}</p>
          </div>
          <div className="text-right">
            <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
            <p className="mt-2 text-xs text-zinc-500">
              {statusDescriptions[order.status] ?? "Status unknown"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-sm font-semibold text-zinc-100">Customer</h2>
          <div className="mt-3 space-y-1 text-sm text-zinc-400">
            <p className="font-medium text-zinc-200">{order.customerName ?? "Customer"}</p>
            {order.customerEmail && <p>{order.customerEmail}</p>}
            {order.customerPhone && <p>{order.customerPhone}</p>}
            {order.whatsappOptIn && order.whatsappNumber && (
              <p>WhatsApp: {order.whatsappNumber}</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-sm font-semibold text-zinc-100">Delivery</h2>
          <div className="mt-3 space-y-1 text-sm text-zinc-400">
            <p className="font-medium text-zinc-200">{order.deliveryLabel ?? "Delivery pending"}</p>
            {shippingAddress?.line1 && <p>{shippingAddress.line1}</p>}
            {shippingAddress?.line2 && <p>{shippingAddress.line2}</p>}
            {(shippingAddress?.city || shippingAddress?.region) && (
              <p>
                {shippingAddress?.city ?? ""}
                {shippingAddress?.city && shippingAddress?.region ? ", " : ""}
                {shippingAddress?.region ?? ""}
              </p>
            )}
            {order.deliveryInstructions && (
              <p className="text-xs text-zinc-500">Note: {order.deliveryInstructions}</p>
            )}
          </div>
        </div>
      </div>

      {/* Order items */}
      <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-sm font-semibold text-zinc-100">Items Ordered</h2>
        <div className="mt-4 space-y-3">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 p-3"
            >
              <div>
                <p className="text-sm font-medium text-zinc-100">{item.titleSnapshot}</p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  SKU: {item.skuSnapshot} · Qty: {item.qty}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-zinc-100">
                  {toMoney(item.unitPriceCents * item.qty, order.currency)}
                </p>
                <p className="text-xs text-zinc-600">
                  {toMoney(item.unitPriceCents, order.currency)} each
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payments */}
      {order.payments.length > 0 && (
        <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-sm font-semibold text-zinc-100">Payment Information</h2>
          <div className="mt-4 space-y-3">
            {order.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800">
                    <svg
                      className="h-4 w-4 text-zinc-400"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium capitalize text-zinc-300">{payment.provider}</p>
                    <Badge variant={getStatusVariant(payment.status)} className="mt-1">
                      {payment.status}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm font-bold text-zinc-100">
                  {toMoney(payment.amountCents, payment.currency)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Order total */}
      <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-zinc-400">Subtotal</span>
          <span className="text-zinc-300">{toMoney(order.subtotalCents, order.currency)}</span>
        </div>
        {order.discountCents > 0 && (
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="text-emerald-400">Discount applied</span>
            <span className="text-emerald-400">-{toMoney(order.discountCents, order.currency)}</span>
          </div>
        )}
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-zinc-400">{order.deliveryLabel ?? "Delivery"}</span>
          <span className="text-zinc-300">{toMoney(order.deliveryFeeCents, order.currency)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-zinc-300">Total</span>
          <span className="text-2xl font-bold text-zinc-100">
            {toMoney(order.totalCents, order.currency)}
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {supportLink && (
          <Link
            href={supportLink}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-400"
          >
            WhatsApp Support
          </Link>
        )}
        <Link
          href="/"
          className="rounded-full border border-zinc-700 px-6 py-2.5 text-sm font-medium text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-100"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
