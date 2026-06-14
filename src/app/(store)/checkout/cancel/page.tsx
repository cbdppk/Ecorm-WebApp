import Link from "next/link";
import { prisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";

export default async function CheckoutCancelPage({
  searchParams
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const { order_id } = await searchParams;

  // Cancel the pending order and immediately release reserved inventory.
  // The Stripe webhook also handles this on session.expired, but acting
  // here frees stock the moment the user clicks Cancel.
  if (order_id) {
    try {
      const updated = await prisma.order.updateMany({
        where: { id: order_id, status: "PAYMENT_PENDING" },
        data: { status: "CANCELED" }
      });

      if (updated.count > 0) {
        const items = await prisma.orderItem.findMany({
          where: { orderId: order_id },
          select: { variantId: true, qty: true }
        });

        if (items.length > 0) {
          await prisma.$transaction(
            items.map((item) =>
              prisma.inventory.updateMany({
                where: { variantId: item.variantId, reserved: { gte: item.qty } },
                data: { reserved: { decrement: item.qty } }
              })
            )
          );
        }
      }
    } catch {
      // Non-critical — Stripe webhook handles it on session.expired
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800">
        <svg
          className="h-9 w-9 text-zinc-400"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
          />
        </svg>
      </div>

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-zinc-100">
        Checkout Cancelled
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        No charge was made. Your cart items are still saved — come back whenever you&apos;re ready.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/cart"
          className="rounded-full bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
        >
          Back to Cart
        </Link>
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
