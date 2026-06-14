import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";
import { Badge, getStatusVariant } from "@/components/ui/badge";

const ORDER_STATUSES = [
  "CREATED",
  "PAYMENT_PENDING",
  "PAID",
  "FULFILLING",
  "SHIPPED",
  "DELIVERED",
  "CANCELED",
  "REFUNDED"
] as const;

function toMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export default async function AdminOrderDetailPage({
  params
}: {
  params: Promise<{ orderId: string }>;
}) {
  const session = await requireAdminAccess();
  const canMutate = session.roles.includes("ADMIN") || session.roles.includes("OPS");
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: { select: { email: true, name: true } },
      items: true,
      payments: true,
      transitions: {
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { changedBy: { select: { email: true } } }
      }
    }
  });

  if (!order) notFound();

  const orderDate = new Date(order.createdAt).toLocaleDateString("en-GH", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const shipping =
    order.shippingAddressJson && typeof order.shippingAddressJson === "object"
      ? (order.shippingAddressJson as Record<string, string | null>)
      : null;

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/orders"
            className="flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
          >
            ← Back to orders
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-100">Order Details</h1>
          <p className="mt-1 font-mono text-xs text-zinc-500">{order.id}</p>
        </div>
        <Badge variant={getStatusVariant(order.status)} className="text-sm">
          {order.status}
        </Badge>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-2">
          {/* Customer + Contact info */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Customer &amp; Contact
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-zinc-400">
                  {(order.customerName ?? order.user?.email ?? "G").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-100">
                    {order.customerName ?? order.user?.name ?? order.user?.email ?? "Guest"}
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {order.customerEmail ?? order.user?.email ?? "—"}
                  </p>
                  <p className="text-[10px] text-zinc-700">Placed {orderDate}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                {order.customerPhone && (
                  <a
                    href={`tel:${order.customerPhone}`}
                    className="flex items-center gap-2 text-xs text-zinc-400 transition-colors hover:text-zinc-100"
                  >
                    <span className="text-zinc-600">📞</span>
                    {order.customerPhone}
                  </a>
                )}
                {order.whatsappNumber && (
                  <a
                    href={`https://wa.me/${order.whatsappNumber.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Hi, regarding order ${order.orderNumber ?? order.id}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-xs font-semibold text-emerald-400 transition-colors hover:text-emerald-300"
                  >
                    <span>💬</span> WhatsApp customer
                  </a>
                )}
                {order.deliveryLabel && (
                  <p className="text-xs text-zinc-500">
                    <span className="text-zinc-600">🚚</span> {order.deliveryLabel}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Shipping address */}
          {shipping && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Delivery Address
              </h2>
              <address className="mt-3 space-y-0.5 not-italic text-sm text-zinc-300">
                {shipping.fullName && <p className="font-semibold">{shipping.fullName}</p>}
                {shipping.line1 && <p>{shipping.line1}</p>}
                {shipping.line2 && <p>{shipping.line2}</p>}
                {(shipping.city || shipping.region) && (
                  <p>{[shipping.city, shipping.region].filter(Boolean).join(", ")}</p>
                )}
                {shipping.postalCode && <p>{shipping.postalCode}</p>}
                {shipping.country && <p className="text-zinc-500">{shipping.country}</p>}
                {shipping.deliveryInstructions && (
                  <p className="mt-2 rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2 text-xs text-zinc-400 italic">
                    Note: {shipping.deliveryInstructions}
                  </p>
                )}
              </address>
            </div>
          )}

          {/* Items */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Items ({order.items.length})
            </h2>
            <div className="mt-3 space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {item.titleSnapshot}
                    </p>
                    <p className="text-xs text-zinc-500">
                      SKU: {item.skuSnapshot} · Qty: {item.qty}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-zinc-100">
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
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Payments
              </h2>
              <div className="mt-3 space-y-2">
                {order.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800">
                        <svg
                          className="h-3.5 w-3.5 text-zinc-400"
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
                        <p className="text-xs font-medium capitalize text-zinc-300">
                          {payment.provider}
                        </p>
                        <Badge variant={getStatusVariant(payment.status)} className="mt-0.5">
                          {payment.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-zinc-100">
                      {toMoney(payment.amountCents, payment.currency)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Status history */}
          {order.transitions.length > 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Status History
              </h2>
              <div className="mt-3 space-y-2">
                {order.transitions.map((t) => (
                  <div key={t.id} className="flex items-start gap-3 text-xs text-zinc-500">
                    <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-600" />
                    <div>
                      <span className="font-medium text-zinc-300">
                        {t.fromStatus} → {t.toStatus}
                      </span>
                      {t.note && <span className="ml-2 text-zinc-600">· {t.note}</span>}
                      <p className="mt-0.5 text-zinc-600">
                        by {t.changedBy?.email ?? "system"} ·{" "}
                        {new Date(t.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Update status */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Move Order To
            </h2>
            <p className="mt-1 text-[11px] text-zinc-600">Change where this order is in its journey</p>
            <form
              action={`/api/admin/orders/${order.id}/status?next=/admin/orders/${order.id}`}
              method="post"
              className="mt-3 space-y-3"
            >
              <select
                name="status"
                defaultValue={order.status}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
              >
                <option value="CREATED">New — just received</option>
                <option value="PAYMENT_PENDING">Awaiting payment</option>
                <option value="PAID">Paid — ready to pack</option>
                <option value="FULFILLING">Packing now</option>
                <option value="SHIPPED">Shipped — on its way</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELED">Canceled</option>
                <option value="REFUNDED">Refunded</option>
              </select>
              <button
                type="submit"
                disabled={!canMutate}
                className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Save Order Status
              </button>
            </form>
          </div>

          {/* Order total */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Order Total
            </h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between text-zinc-400">
                <span>Subtotal</span>
                <span>{toMoney(order.subtotalCents, order.currency)}</span>
              </div>
              {order.discountCents > 0 && (
                <div className="flex items-center justify-between text-emerald-400">
                  <span>Discount</span>
                  <span>-{toMoney(order.discountCents, order.currency)}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-zinc-800 pt-2 text-base font-bold text-zinc-100">
                <span>Total</span>
                <span>{toMoney(order.totalCents, order.currency)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
