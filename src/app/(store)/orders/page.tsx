import Link from "next/link";
import { getSession } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { Badge, getStatusVariant } from "@/components/ui/badge";
import { TrackOrderSearchForm } from "@/components/store/TrackOrderSearchForm";
import { isClerkAuthConfigured } from "@/server/auth/config";

function toMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export default async function OrdersPage() {
  const session = await getSession();
  const authEnabled = isClerkAuthConfigured();

  if (!session) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="rounded-[32px] border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-3 py-1 text-xs font-semibold text-amber-400">
              Customer area
            </span>
            <h1 className="mt-5 text-3xl font-black tracking-tight text-zinc-100 sm:text-4xl">
              Sign in to view your customer orders.
            </h1>
            <p className="mt-4 text-sm leading-7 text-zinc-400">
              Signed-in customers get a proper order dashboard. If you checked out as a guest, use
              the public tracking tool with your order number and contact details.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              {authEnabled && (
                <Link
                  href="/sign-in"
                  className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
                >
                  Sign in
                </Link>
              )}
              {authEnabled && (
                <Link
                  href="/sign-up"
                  className="rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
                >
                  Create account
                </Link>
              )}
            </div>
          </section>

          <section className="rounded-[32px] border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-zinc-100">Track a guest order</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-500">
              Public tracking works with the generated order number plus the email or phone used at checkout.
            </p>

            <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/45 p-4">
              <TrackOrderSearchForm compact />
            </div>
          </section>
        </div>
      </div>
    );
  }

  const orders = await prisma.order.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      items: {
        select: { titleSnapshot: true, qty: true, unitPriceCents: true }
      }
    }
  });

  return (
    <div className="animate-fade-in mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">My Orders</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {orders.length} order{orders.length !== 1 ? "s" : ""} placed
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
            <svg className="h-7 w-7 text-zinc-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h3 className="mt-4 text-base font-semibold text-zinc-300">No orders yet</h3>
          <p className="mt-1 text-sm text-zinc-600">Your orders will appear here once you place one.</p>
          <Link href="/" className="mt-5 rounded-full bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="group flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 transition-all hover:border-zinc-700 hover:shadow-lg hover:shadow-black/30 sm:flex-row sm:items-center sm:justify-between"
            >
              {/* Order info */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-xs font-medium text-zinc-400">
                    {order.orderNumber}
                  </p>
                  <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
                </div>
                <p className="mt-1.5 text-xs text-zinc-600">
                  {new Date(order.createdAt).toLocaleDateString("en-GH", {
                    year: "numeric",
                    month: "long",
                    day: "numeric"
                  })}
                  {" · "}
                  {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                </p>
                <p className="mt-1.5 truncate text-xs text-zinc-500">
                  {order.items
                    .slice(0, 2)
                    .map((i) => i.titleSnapshot)
                    .join(", ")}
                  {order.items.length > 2 && ` +${order.items.length - 2} more`}
                </p>
              </div>

              {/* Total + caret */}
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-lg font-bold text-zinc-100">
                  {toMoney(order.totalCents, order.currency)}
                </span>
                <svg className="h-4 w-4 text-zinc-600 transition-colors group-hover:text-amber-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
