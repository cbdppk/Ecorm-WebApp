import Link from "next/link";
import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";
import { Badge, getStatusVariant } from "@/components/ui/badge";

const PAGE_SIZE = 20;

function toMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export default async function AdminOrdersPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdminAccess();

  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const skip = (page - 1) * PAGE_SIZE;

  const [orders, totalCount, paidCount, fulfillingCount, shippedCount, deliveredCount] =
    await Promise.all([
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        skip,
        take: PAGE_SIZE,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          totalCents: true,
          currency: true,
          customerName: true,
          customerPhone: true,
          createdAt: true,
          user: { select: { email: true, name: true } }
        }
      }),
      prisma.order.count(),
      prisma.order.count({ where: { status: "PAID" } }),
      prisma.order.count({ where: { status: "FULFILLING" } }),
      prisma.order.count({ where: { status: "SHIPPED" } }),
      prisma.order.count({ where: { status: "DELIVERED" } })
    ]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const statusGroups = {
    PAID: paidCount,
    FULFILLING: fulfillingCount,
    SHIPPED: shippedCount,
    DELIVERED: deliveredCount
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Orders</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {totalCount} order{totalCount !== 1 ? "s" : ""} total
        </p>
      </div>

      {/* Status summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.entries(statusGroups).map(([status, count]) => (
          <div
            key={status}
            className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-center"
          >
            <p className="text-2xl font-bold text-zinc-100">{count}</p>
            <Badge variant={getStatusVariant(status)} className="mt-2">
              {status}
            </Badge>
          </div>
        ))}
      </div>

      {/* Orders table */}
      {orders.length > 0 ? (
        <>
          <div className="overflow-hidden rounded-2xl border border-zinc-800">
            {/* Desktop table */}
            <div className="hidden sm:block">
              <table className="min-w-full">
                <thead className="border-b border-zinc-800 bg-zinc-900">
                  <tr>
                    {["Order Number", "Customer", "Total", "Status", "Date", ""].map((h) => (
                      <th
                        key={h}
                        className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 bg-zinc-950/30">
                  {orders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-zinc-900/50">
                      <td className="px-5 py-4">
                        <span className="font-mono text-xs font-semibold text-amber-400">
                          {order.orderNumber ?? order.id.substring(0, 12)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs text-zinc-300">
                          {order.customerName ?? order.user?.email ?? "Guest"}
                        </p>
                        <p className="text-[11px] text-zinc-600">
                          {order.customerPhone ?? order.user?.email ?? "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-sm font-semibold text-zinc-100">
                        {toMoney(order.totalCents, order.currency)}
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
                      </td>
                      <td className="px-5 py-4 text-xs text-zinc-600">
                        {new Date(order.createdAt).toLocaleDateString("en-GH", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric"
                        })}
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:border-amber-400/50 hover:text-amber-400"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile card list */}
            <div className="divide-y divide-zinc-800 sm:hidden">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-zinc-900/50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-semibold text-amber-400">
                      {order.orderNumber ?? order.id.substring(0, 16)}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">{order.user?.email ?? "Guest"}</p>
                    <p className="mt-1 text-xs text-zinc-600">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <p className="text-sm font-bold text-zinc-100">
                      {toMoney(order.totalCents, order.currency)}
                    </p>
                    <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-zinc-600">
                Page {page} of {totalPages} · {totalCount} orders
              </p>
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Link
                    href={`/admin/orders?page=${page - 1}`}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-100"
                  >
                    ← Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/admin/orders?page=${page + 1}`}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-100"
                  >
                    Next →
                  </Link>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-16 text-center">
          <p className="text-sm text-zinc-600">No orders yet</p>
        </div>
      )}
    </section>
  );
}
