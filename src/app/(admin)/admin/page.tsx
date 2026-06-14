import Link from "next/link";
import { requireAdminAccess } from "@/server/auth/rbac";
import { prisma } from "@/server/db/prisma";

export default async function AdminHomePage() {
  const session = await requireAdminAccess();

  const [productCount, orderCount, userCount, recentOrders, activeProducts, revenueResult] =
    await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
      prisma.user.count(),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { user: { select: { email: true } } }
      }),
      prisma.product.count({ where: { status: "ACTIVE" } }),
      prisma.order.aggregate({
        where: { status: { in: ["PAID", "FULFILLING", "SHIPPED", "DELIVERED"] } },
        _sum: { totalCents: true }
      })
    ]);

  const totalRevenueCents = revenueResult._sum.totalCents ?? 0;
  const totalRevenue = new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 0
  }).format(totalRevenueCents / 100);

  const stats: { label: string; value: string | number; sub: string; href: string; icon: string; color: string; bg: string }[] = [
    {
      label: "Total Products",
      value: productCount,
      sub: `${activeProducts} active`,
      href: "/admin/products",
      icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
      color: "text-blue-400",
      bg: "bg-blue-500/10"
    },
    {
      label: "Total Orders",
      value: orderCount,
      sub: "all time",
      href: "/admin/orders",
      icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
      color: "text-amber-400",
      bg: "bg-amber-400/10"
    },
    {
      label: "Registered Users",
      value: userCount,
      sub: "total accounts",
      href: "/admin/users",
      icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
      color: "text-emerald-400",
      bg: "bg-emerald-500/10"
    },
    {
      label: "Total Revenue",
      value: totalRevenue,
      sub: "paid + fulfilled orders",
      href: "/admin/orders",
      icon: "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
      color: "text-emerald-400",
      bg: "bg-emerald-500/10"
    }
  ];

  const quickLinks = [
    {
      href: "/admin/products",
      label: "Manage Products",
      desc: "Create, edit, delete and adjust inventory",
      icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
    },
    {
      href: "/admin/orders",
      label: "Manage Orders",
      desc: "Review orders and update fulfillment status",
      icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
    },
    {
      href: "/admin/users",
      label: "Manage Users",
      desc: "Assign roles with full audit trail",
      icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
    },
    {
      href: "/admin/audit-logs",
      label: "Audit Logs",
      desc: "Immutable trail of all admin activity",
      icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    }
  ];

  return (
    <section className="space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Dashboard</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Welcome back,{" "}
          <span className="font-medium text-zinc-300">{session.email ?? session.userId}</span>
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-5 transition-colors hover:border-zinc-700"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                {stat.label}
              </p>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.bg}`}>
                <svg
                  className={`h-4 w-4 ${stat.color}`}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d={stat.icon} />
                </svg>
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-zinc-100">{stat.value}</p>
            <p className="mt-1 text-xs text-zinc-600">{stat.sub}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick navigation */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-sm font-semibold text-zinc-100">Quick Actions</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-start gap-3 rounded-xl border border-zinc-800 p-3 transition-colors hover:border-zinc-700 hover:bg-zinc-800/50"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-800 transition-colors group-hover:bg-amber-400/10">
                  <svg
                    className="h-3.5 w-3.5 text-zinc-400 group-hover:text-amber-400"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d={link.icon} />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-200 group-hover:text-zinc-100">
                    {link.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-600">{link.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent orders */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="text-xs text-zinc-500 transition-colors hover:text-amber-400"
            >
              View all →
            </Link>
          </div>

          {recentOrders.length > 0 ? (
            <div className="mt-4 space-y-2">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 p-3 transition-colors hover:border-zinc-700 hover:bg-zinc-800/50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-medium text-zinc-300">
                      {order.id}
                    </p>
                    <p className="truncate text-[11px] text-zinc-600">
                      {order.user?.email ?? "Guest"}
                    </p>
                  </div>
                  <div className="ml-3 text-right">
                    <p className="text-xs font-semibold text-zinc-100">
                      {order.currency} {(order.totalCents / 100).toFixed(2)}
                    </p>
                    <span
                      className={`text-[10px] font-medium ${
                        order.status === "PAID" || order.status === "DELIVERED"
                          ? "text-emerald-400"
                          : order.status === "CANCELED" || order.status === "REFUNDED"
                          ? "text-red-400"
                          : "text-amber-400"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-800 py-8 text-center">
              <p className="text-xs text-zinc-600">No orders yet</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
