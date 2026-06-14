import Link from "next/link";
import { getSession } from "@/server/auth/session";
import { getServerValidatedCartTotals } from "@/server/services/payments/cart";
import { CheckoutExperience } from "@/components/store/CheckoutExperience";
import { isClerkAuthConfigured } from "@/server/auth/config";

export default async function CheckoutPage() {
  const [session, totals] = await Promise.all([getSession(), getServerValidatedCartTotals()]);
  const authEnabled = isClerkAuthConfigured();

  if (!totals.cart || totals.cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900">
          <svg
            className="h-9 w-9 text-zinc-600"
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
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-zinc-100">
          Nothing to checkout
        </h1>
        <p className="mt-2 text-sm text-zinc-500">Your cart is empty. Add some products first.</p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-zinc-500">
        <Link href="/" className="transition-colors hover:text-zinc-300">
          Home
        </Link>
        <span>/</span>
        <Link href="/cart" className="transition-colors hover:text-zinc-300">
          Cart
        </Link>
        <span>/</span>
        <span className="text-zinc-400">Checkout</span>
      </nav>

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-zinc-100">Checkout</h1>
      <CheckoutExperience
        authEnabled={authEnabled}
        sessionEmail={session?.email ?? null}
        subtotalCents={totals.subtotalCents}
        discountCents={totals.discountCents}
        merchandiseTotalCents={totals.totalCents}
        currency={totals.currency}
        items={totals.cart.items.map((item) => ({
          id: item.id,
          title: item.variant.product.title,
          qty: item.qty,
          unitPriceCents: item.variant.priceCents
        }))}
      />
    </div>
  );
}
