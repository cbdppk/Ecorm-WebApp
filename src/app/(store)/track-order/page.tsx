import Link from "next/link";
import { prisma } from "@/server/db/prisma";
import { Badge, getStatusVariant } from "@/components/ui/badge";
import { TrackOrderSearchForm } from "@/components/store/TrackOrderSearchForm";
import { normalizePhone } from "@/lib/phone";
import { formatMoney } from "@/lib/format";

const statusDescriptions: Record<string, string> = {
  CREATED: "Order received. Payment is still being confirmed.",
  PAYMENT_PENDING: "Payment is pending confirmation.",
  PAID: "Payment received. The order is queued for fulfilment.",
  FULFILLING: "The team is preparing your items for dispatch.",
  SHIPPED: "The order has left the store and is on the way.",
  DELIVERED: "The order has been delivered.",
  CANCELED: "The order was canceled.",
  REFUNDED: "The order has been refunded."
};

export default async function TrackOrderPage({
  searchParams
}: {
  searchParams: Promise<{ order?: string; contact?: string }>;
}) {
  const { order: rawOrder = "", contact: rawContact = "" } = await searchParams;
  const orderNumber = rawOrder.trim().toUpperCase();
  const contact = rawContact.trim();
  const normalizedEmail = contact.toLowerCase();
  const normalizedPhone = normalizePhone(contact);

  const order =
    orderNumber && contact
      ? await prisma.order.findFirst({
          where: {
            OR: [{ orderNumber }, { id: rawOrder.trim() }],
            AND: [
              {
                OR: [
                  { customerEmail: normalizedEmail },
                  ...(normalizedPhone
                    ? [
                        { customerPhoneNormalized: normalizedPhone },
                        { whatsappNumberNormalized: normalizedPhone }
                      ]
                    : [])
                ]
              }
            ]
          },
          include: {
            items: {
              orderBy: { id: "asc" },
              select: {
                id: true,
                titleSnapshot: true,
                qty: true,
                unitPriceCents: true
              }
            }
          }
        })
      : null;

  const showError = Boolean(orderNumber && contact && !order);
  const supportWhatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER;
  const normalizedSupportPhone = supportWhatsappNumber ? normalizePhone(supportWhatsappNumber) : null;
  const supportLink =
    normalizedSupportPhone && order
      ? `https://wa.me/${normalizedSupportPhone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
          `Hello, I need help with order ${order.orderNumber}.`
        )}`
      : null;
  const shippingAddress =
    order?.shippingAddressJson && typeof order.shippingAddressJson === "object"
      ? (order.shippingAddressJson as Record<string, string | null>)
      : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <section className="rounded-[32px] border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-3 py-1 text-xs font-semibold text-amber-400">
            Public order search
          </span>
          <h1 className="mt-5 text-3xl font-black tracking-tight text-zinc-100 sm:text-4xl">
            Find an order with the order number and customer contact.
          </h1>
          <p className="mt-4 text-sm leading-7 text-zinc-400">
            This page is for public users. Enter the generated order number together with the email
            or phone used during checkout.
          </p>

          <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/45 p-4">
            <TrackOrderSearchForm initialOrder={rawOrder} initialContact={rawContact} />
          </div>

          {showError && (
            <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/8 px-4 py-3 text-sm text-red-300">
              No order matched that order number and contact combination.
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/sign-in"
              className="rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
            >
              Sign in for customer dashboard
            </Link>
            <Link
              href="/"
              className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
            >
              Continue shopping
            </Link>
          </div>
        </section>

        <section className="rounded-[32px] border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
          {order ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Order number
                  </p>
                  <p className="mt-1 font-mono text-sm text-zinc-200">{order.orderNumber}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Placed{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-GH", {
                      year: "numeric",
                      month: "long",
                      day: "numeric"
                    })}
                  </p>
                </div>
                <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
              </div>

              <p className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950/50 px-4 py-3 text-sm leading-6 text-zinc-400">
                {statusDescriptions[order.status] ?? "Status updated."}
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/45 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Delivery
                  </p>
                  <p className="mt-2 text-sm font-semibold text-zinc-100">
                    {order.deliveryLabel ?? "Delivery pending"}
                  </p>
                  {shippingAddress?.city && (
                    <p className="mt-1 text-xs text-zinc-500">
                      {shippingAddress.city}
                      {shippingAddress.region ? `, ${shippingAddress.region}` : ""}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/45 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Total
                  </p>
                  <p className="mt-2 text-lg font-bold text-zinc-100">
                    {formatMoney(order.totalCents, order.currency)}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950/45 p-4">
                <h2 className="text-sm font-semibold text-zinc-100">Items</h2>
                <div className="mt-4 space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-zinc-300">
                        {item.titleSnapshot} × {item.qty}
                      </span>
                      <span className="font-medium text-zinc-100">
                        {formatMoney(item.unitPriceCents * item.qty, order.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {supportLink && (
                <Link
                  href={supportLink}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center justify-center rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-400"
                >
                  Contact support on WhatsApp
                </Link>
              )}
            </>
          ) : (
            <div className="flex h-full min-h-[20rem] flex-col items-center justify-center rounded-[24px] border border-dashed border-zinc-800 bg-zinc-950/35 px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
                <svg
                  className="h-7 w-7 text-zinc-500"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 3v11.25A2.25 2.25 0 006 16.5h3.75m0 0l-1.5-1.5m1.5 1.5l-1.5 1.5"
                  />
                </svg>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-zinc-100">Order details will appear here</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
                Search with the order number plus the email or phone used at checkout.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
