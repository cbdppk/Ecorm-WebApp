import Link from "next/link";
import Image from "next/image";
import { getSession } from "@/server/auth/session";
import { calcDiscount, cartConstraints, getCartForRequest } from "@/server/services/payments/cart";
import { SubmitButton } from "@/components/ui/submit-button";
import { getRenderableImageSrc } from "@/lib/media";
import {
  applyCouponAction,
  clearCartAction,
  removeCouponAction,
  removeCartItemAction,
  updateCartQtyAction
} from "@/app/(store)/cart/actions";

function toMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export default async function CartPage() {
  const [session, cart] = await Promise.all([getSession(), getCartForRequest()]);

  const subtotalCents =
    cart?.items.reduce((sum, item) => sum + item.variant.priceCents * item.qty, 0) ?? 0;
  const discountCents =
    cart?.discount ? calcDiscount(subtotalCents, cart.discount) : 0;
  const totalCents = Math.max(0, subtotalCents - discountCents);

  const itemCount = cart?.items.reduce((sum, item) => sum + item.qty, 0) ?? 0;

  if (!cart?.items.length) {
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
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-zinc-100">Your cart is empty</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Looks like you haven&apos;t added anything yet. Start exploring our products.
        </p>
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Shopping Cart</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <Link
          href="/"
          className="flex items-center gap-1 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4"
          >
            <path
              fillRule="evenodd"
              d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
              clipRule="evenodd"
            />
          </svg>
          Continue shopping
        </Link>
      </div>

      <div className="mt-8 gap-8 lg:flex lg:items-start">
        {/* Cart items */}
        <div className="flex-1 space-y-3">
          {cart.items.map((item) => {
            const image = item.variant.product.images[0];
            const imageSrc = getRenderableImageSrc(image?.url);

            return (
              <div key={item.id} className="flex gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              {/* Item image */}
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-800 sm:h-24 sm:w-24">
                {imageSrc ? (
                  <Image
                    src={imageSrc}
                    alt={image?.alt ?? item.variant.product.title}
                    fill
                    className="object-cover"
                    sizes="96px"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <svg
                      className="h-8 w-8 text-zinc-700"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="1"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                      />
                    </svg>
                  </div>
                )}
              </div>

              {/* Item details */}
              <div className="flex flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-zinc-100">
                    {item.variant.product.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-500">SKU: {item.variant.sku}</p>
                  <p className="mt-1 text-sm font-medium text-amber-400">
                    {toMoney(item.variant.priceCents, "GHS")} each
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Qty update */}
                  <form action={updateCartQtyAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="itemId" value={item.id} />
                    <input
                      name="qty"
                      type="number"
                      min={1}
                      max={cartConstraints.maxQtyPerItem}
                      defaultValue={item.qty}
                      className="w-16 rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1.5 text-center text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                    />
                    <SubmitButton
                      type="submit"
                      variant="secondary"
                      pendingText="Updating..."
                      className="rounded-lg px-3 py-1.5 text-xs"
                    >
                      Update
                    </SubmitButton>
                  </form>

                  {/* Remove */}
                  <form action={removeCartItemAction}>
                    <input type="hidden" name="itemId" value={item.id} />
                    <SubmitButton
                      type="submit"
                      variant="danger"
                      pendingText="Removing..."
                      className="rounded-lg px-3 py-1.5 text-xs"
                    >
                      Remove
                    </SubmitButton>
                  </form>
                </div>
              </div>
              </div>
            );
          })}

          {/* Clear cart */}
          <div className="flex justify-end pt-2">
            <form action={clearCartAction}>
              <SubmitButton
                type="submit"
                variant="ghost"
                pendingText="Clearing..."
                className="px-0 py-0 text-xs text-zinc-600 hover:text-red-400"
              >
                Clear entire cart
              </SubmitButton>
            </form>
          </div>
        </div>

        {/* Order summary */}
        <div className="mt-6 w-full lg:mt-0 lg:w-80 xl:w-96">
          <div className="sticky top-24 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="text-base font-semibold text-zinc-100">Order Summary</h2>

            <div className="mt-4 space-y-3 border-b border-zinc-800 pb-4 text-sm">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-zinc-400">
                  <span className="truncate pr-2">
                    {item.variant.product.title} × {item.qty}
                  </span>
                  <span className="shrink-0 font-medium text-zinc-300">
                    {toMoney(item.variant.priceCents * item.qty, "GHS")}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon input */}
            <div className="mt-4 border-t border-zinc-800 pt-4">
              {cart.discount ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-emerald-400">
                      {cart.discount.code}
                    </p>
                    <p className="text-[10px] text-zinc-500">Coupon applied</p>
                  </div>
                  <form action={removeCouponAction}>
                    <SubmitButton
                      type="submit"
                      variant="ghost"
                      pendingText="Removing..."
                      className="px-0 py-0 text-xs text-zinc-500 hover:text-red-400"
                    >
                      Remove
                    </SubmitButton>
                  </form>
                </div>
              ) : (
                <form action={applyCouponAction} className="flex gap-2">
                  <input
                    name="code"
                    type="text"
                    placeholder="Coupon code"
                    className="flex-1 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none uppercase"
                  />
                  <SubmitButton
                    type="submit"
                    variant="secondary"
                    pendingText="Applying..."
                    className="rounded-xl px-3 py-2 text-xs"
                  >
                    Apply
                  </SubmitButton>
                </form>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-zinc-400">Subtotal</span>
              <span className="text-sm text-zinc-300">{toMoney(subtotalCents, "GHS")}</span>
            </div>

            {discountCents > 0 && (
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-sm text-emerald-400">Discount</span>
                <span className="text-sm font-medium text-emerald-400">
                  -{toMoney(discountCents, "GHS")}
                </span>
              </div>
            )}

            <div className="mt-2 flex items-center justify-between border-t border-zinc-800 pt-3">
              <span className="text-sm font-semibold text-zinc-300">Total</span>
              <span className="text-xl font-bold text-zinc-100">{toMoney(totalCents, "GHS")}</span>
            </div>

            <p className="mt-2 text-xs text-zinc-600">
              Taxes and shipping calculated at checkout
            </p>

            <Link
              href="/checkout"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-300"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4"
              >
                <path
                  fillRule="evenodd"
                  d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                  clipRule="evenodd"
                />
              </svg>
              {session ? "Checkout Securely" : "Proceed to Checkout"}
            </Link>

            <p className="mt-3 flex items-center justify-center gap-1 text-xs text-zinc-600">
              <svg
                className="h-3 w-3"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                />
              </svg>
              Secured by Stripe
            </p>

            <div className="mt-4 border-t border-zinc-800 pt-4 text-xs text-zinc-600">
              Limits: {cartConstraints.maxDistinctItems} products · {cartConstraints.maxQtyPerItem} units each · expires in {cartConstraints.ttlDays}d
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
