import Link from "next/link";
import { UserProfile } from "@clerk/nextjs";
import { getSession } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { storefrontClerkAppearance } from "@/components/auth/clerk-appearance";
import { isClerkAuthConfigured } from "@/server/auth/config";

export default async function AccountPage() {
  const session = await getSession();
  const authEnabled = isClerkAuthConfigured();

  /* ── Auth not configured (local dev) ──────────────────── */
  if (!authEnabled) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-amber-400/20 bg-amber-400/8">
          <svg className="h-7 w-7 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
          </svg>
        </div>
        <h1 className="mt-5 text-2xl font-bold text-zinc-100">Authentication not configured</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Add both <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-amber-400">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-amber-400">CLERK_SECRET_KEY</code> to enable accounts.
        </p>
      </div>
    );
  }

  /* ── Not signed in ────────────────────────────────────── */
  if (!session) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-center rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/10">
              <svg className="h-7 w-7 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h1 className="mt-5 text-3xl font-black tracking-tight text-zinc-100">Your account</h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Sign in to track orders, manage your details, and enjoy a faster checkout every time.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/sign-in" className="flex-1 rounded-2xl bg-amber-400 px-5 py-3 text-center text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-300">
                Sign in
              </Link>
              <Link href="/sign-up" className="flex-1 rounded-2xl border border-zinc-700 px-5 py-3 text-center text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-500 hover:text-zinc-100">
                Create account
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-8">
            <h2 className="text-base font-semibold text-zinc-100">What you get with an account</h2>
            <ul className="mt-5 space-y-4">
              {[
                { icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z", title: "Full order history", desc: "See every purchase you've made in one place" },
                { icon: "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193", title: "Live order tracking", desc: "Know exactly where your delivery is at all times" },
                { icon: "M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z", title: "Faster checkout", desc: "Skip re-entering details — we remember everything" },
                { icon: "M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z", title: "Priority support", desc: "Get help faster when you have an account" }
              ].map(({ icon, title, desc }) => (
                <li key={title} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                    <svg className="h-4 w-4 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-zinc-200">{title}</p>
                    <p className="text-xs text-zinc-500">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  /* ── Signed in — fetch stats ──────────────────────────── */
  const [orderCount, recentOrders] = await Promise.all([
    prisma.order.count({ where: { userId: session.userId } }),
    prisma.order.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, status: true, totalCents: true, currency: true, createdAt: true, items: { take: 1, select: { titleSnapshot: true } } }
    })
  ]);

  const totalSpentCents = await prisma.order.aggregate({
    where: { userId: session.userId, status: { in: ["PAID", "FULFILLING", "SHIPPED", "DELIVERED"] } },
    _sum: { totalCents: true }
  });

  const totalSpent = (totalSpentCents._sum.totalCents ?? 0) / 100;
  const initials = (session.email ?? "U").charAt(0).toUpperCase();

  function toMoney(cents: number, currency = "GHS") {
    return new Intl.NumberFormat("en-GH", { style: "currency", currency, maximumFractionDigits: 2 }).format(cents / 100);
  }

  const statusColor: Record<string, string> = {
    PAID: "text-emerald-400", DELIVERED: "text-emerald-400", SHIPPED: "text-blue-400",
    FULFILLING: "text-amber-400", PAYMENT_PENDING: "text-amber-400", CREATED: "text-zinc-400",
    CANCELED: "text-red-400", REFUNDED: "text-red-400"
  };

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-10 sm:px-6">

      {/* ── Welcome banner ─────────────────────────────── */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-zinc-800 bg-zinc-900 px-6 py-5">
        <div className="flex items-center gap-4">
          {/* Avatar */}
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-amber-400 to-amber-500 text-xl font-black text-zinc-950 shadow-lg shadow-amber-400/20">
            {initials}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Welcome back</p>
            <p className="mt-0.5 text-lg font-bold text-zinc-100 break-all">{session.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 px-4 py-2.5 text-center">
            <p className="text-2xl font-black text-zinc-100">{orderCount}</p>
            <p className="text-xs text-zinc-500">Orders placed</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 px-4 py-2.5 text-center">
            <p className="text-2xl font-black text-zinc-100">
              {new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", maximumFractionDigits: 0 }).format(totalSpent)}
            </p>
            <p className="text-xs text-zinc-500">Total spent</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.6fr]">
        {/* ── Left column ──────────────────────────────── */}
        <div className="space-y-5">

          {/* Quick actions */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Quick Actions</h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { href: "/orders", label: "My Orders", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", color: "text-blue-400", bg: "bg-blue-500/10" },
                { href: "/track-order", label: "Track Order", icon: "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193", color: "text-emerald-400", bg: "bg-emerald-500/10" },
                { href: "/", label: "Shop Now", icon: "M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z", color: "text-amber-400", bg: "bg-amber-400/10" },
                { href: "/cart", label: "My Cart", icon: "M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z", color: "text-purple-400", bg: "bg-purple-500/10" }
              ].map(({ href, label, icon, color, bg }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4 text-center transition-all hover:border-zinc-700 hover:bg-zinc-800/50"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${bg}`}>
                    <svg className={`h-5 w-5 ${color}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                    </svg>
                  </div>
                  <span className="text-xs font-semibold text-zinc-300">{label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent orders */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Recent Orders</h2>
              <Link href="/orders" className="text-xs text-zinc-600 transition-colors hover:text-amber-400">
                View all →
              </Link>
            </div>
            {recentOrders.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-zinc-800 py-6 text-center">
                <p className="text-xs text-zinc-600">No orders yet</p>
                <Link href="/" className="mt-2 inline-block text-xs text-amber-400 hover:text-amber-300">Browse products →</Link>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {recentOrders.map((order) => (
                  <Link
                    key={order.id}
                    href={`/orders/${order.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/40 px-4 py-3 transition-all hover:border-zinc-700"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-zinc-200">
                        {order.items[0]?.titleSnapshot ?? "Order"}
                      </p>
                      <p className="text-[10px] text-zinc-600">
                        {new Date(order.createdAt).toLocaleDateString("en-GH", { day: "2-digit", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-zinc-100">{toMoney(order.totalCents, order.currency)}</p>
                      <p className={`text-[10px] font-semibold ${statusColor[order.status] ?? "text-zinc-400"}`}>{order.status}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Help */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Need Help?</h2>
            <div className="mt-4 space-y-2">
              {[
                { href: "/contact", label: "Contact Support" },
                { href: "/faq", label: "FAQ" },
                { href: "/terms", label: "Terms & Conditions" },
                { href: "/privacy", label: "Privacy Policy" }
              ].map(({ href, label }) => (
                <Link key={href} href={href} className="flex items-center justify-between rounded-xl border border-zinc-800 px-4 py-2.5 text-sm text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100">
                  {label}
                  <svg className="h-3.5 w-3.5 text-zinc-600" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right column: Clerk profile ───────────────── */}
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-3 sm:p-5">
          <h2 className="mb-4 px-2 text-xs font-bold uppercase tracking-widest text-zinc-500">Profile &amp; Security</h2>
          <UserProfile appearance={storefrontClerkAppearance} path="/account" routing="path" />
        </div>
      </div>
    </div>
  );
}
