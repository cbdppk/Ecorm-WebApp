import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { getSession } from "@/server/auth/session";
import { Badge, getStatusVariant } from "@/components/ui/badge";
import { normalizePhone } from "@/lib/phone";

function toMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export default async function CheckoutSuccessPage({
  searchParams
}: {
  searchParams: Promise<{ order_id?: string; session_id?: string }>;
}) {
  const { order_id } = await searchParams;

  if (!order_id) notFound();

  const [order, session] = await Promise.all([
    prisma.order.findUnique({
      where: { id: order_id },
      include: { items: { orderBy: { id: "asc" } } }
    }),
    getSession()
  ]);

  if (!order) notFound();

  // If a logged-in user is viewing this page they must own the order.
  // Guests can view via the URL (UUID is unguessable; no sensitive PII shown beyond totals).
  if (session && order.userId !== session.userId) notFound();

  const isPaid = order.status === "PAID" || order.status === "FULFILLING" ||
    order.status === "SHIPPED" || order.status === "DELIVERED";
  const isPending = order.status === "PAYMENT_PENDING" || order.status === "CREATED";
  const isFailed = order.status === "CANCELED" || order.status === "REFUNDED";
  const supportWhatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER;
  const normalizedSupportPhone = supportWhatsappNumber ? normalizePhone(supportWhatsappNumber) : null;
  const supportLink =
    normalizedSupportPhone && order.orderNumber
      ? `https://wa.me/${normalizedSupportPhone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
          `Hello, I need help with order ${order.orderNumber}.`
        )}`
      : null;
  const shippingAddress =
    order.shippingAddressJson && typeof order.shippingAddressJson === "object"
      ? (order.shippingAddressJson as Record<string, string | null>)
      : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      {/* Status icon */}
      <div
        className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full border ${
          isPaid
            ? "border-emerald-500/30 bg-emerald-500/10"
            : isPending
            ? "border-amber-400/30 bg-amber-400/10"
            : "border-red-500/30 bg-red-500/10"
        }`}
      >
        {isPaid ? (
          <svg
            className="h-9 w-9 text-emerald-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        ) : isPending ? (
          <svg
            className="h-9 w-9 animate-spin text-amber-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        ) : (
          <svg
            className="h-9 w-9 text-red-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        )}
      </div>

      {/* Heading */}
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-zinc-100">
        {isPaid ? "Order Confirmed!" : isPending ? "Processing Payment…" : "Payment Failed"}
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        {isPaid
          ? "Thank you for your purchase. Your order has been received."
          : isPending
          ? "Your payment is being processed. This page will update shortly — check your order for the latest status."
          : "Something went wrong with your payment. No charge was made."}
      </p>

      {/* Order summary */}
      <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-left">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Order number</p>
            <p className="mt-1 font-mono text-xs text-zinc-300">{order.orderNumber}</p>
            <p className="mt-1 text-[11px] text-zinc-500">Internal ID: {order.id}</p>
          </div>
          <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
        </div>

        {(shippingAddress?.city || order.deliveryLabel) && (
          <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/50 px-4 py-3 text-sm text-zinc-400">
            <p className="font-medium text-zinc-200">{order.deliveryLabel ?? "Delivery"}</p>
            {shippingAddress?.city && (
              <p className="mt-1 text-xs text-zinc-500">
                {shippingAddress.city}
                {shippingAddress.region ? `, ${shippingAddress.region}` : ""}
              </p>
            )}
          </div>
        )}

        <div className="mt-5 space-y-2">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <span className="text-zinc-400">
                {item.titleSnapshot} × {item.qty}
              </span>
              <span className="font-medium text-zinc-100">
                {toMoney(item.unitPriceCents * item.qty, order.currency)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2 border-t border-zinc-800 pt-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Subtotal</span>
            <span className="text-zinc-300">{toMoney(order.subtotalCents, order.currency)}</span>
          </div>
          {order.discountCents > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-emerald-400">Discount</span>
              <span className="text-emerald-400">-{toMoney(order.discountCents, order.currency)}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">{order.deliveryLabel ?? "Delivery"}</span>
            <span className="text-zinc-300">{toMoney(order.deliveryFeeCents, order.currency)}</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-sm text-zinc-400">Total</span>
            <span className="text-lg font-bold text-zinc-100">
              {toMoney(order.totalCents, order.currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {(isPaid || isPending) && (
          <Link
            href={session ? `/orders/${order.id}` : `/track-order?order=${encodeURIComponent(order.orderNumber)}`}
            className="rounded-full bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
          >
            Track Your Order
          </Link>
        )}
        {isFailed && (
          <Link
            href="/cart"
            className="rounded-full bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
          >
            Return to Cart
          </Link>
        )}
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
          className="rounded-full border border-zinc-700 px-6 py-2.5 text-sm font-semibold text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-100"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
