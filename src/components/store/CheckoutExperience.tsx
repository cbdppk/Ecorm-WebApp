"use client";

import Link from "next/link";
import { useState } from "react";
import { beginCheckoutAction } from "@/app/(store)/cart/actions";
import { DELIVERY_OPTIONS, FREE_STANDARD_DELIVERY_THRESHOLD_CENTS, describeDeliveryFee } from "@/lib/delivery";
import { formatMoney } from "@/lib/format";
import { SubmitButton } from "@/components/ui/submit-button";

type CheckoutItem = {
  id: string;
  title: string;
  qty: number;
  unitPriceCents: number;
};

export function CheckoutExperience({
  items,
  subtotalCents,
  discountCents,
  merchandiseTotalCents,
  currency,
  sessionEmail,
  authEnabled
}: {
  items: CheckoutItem[];
  subtotalCents: number;
  discountCents: number;
  merchandiseTotalCents: number;
  currency: string;
  sessionEmail: string | null;
  authEnabled: boolean;
}) {
  const [deliveryMethod, setDeliveryMethod] = useState<(typeof DELIVERY_OPTIONS)[number]["id"]>(
    "standard"
  );
  const delivery = describeDeliveryFee(subtotalCents, deliveryMethod);
  const grandTotalCents = merchandiseTotalCents + delivery.feeCents;

  return (
    <div className="mt-8 gap-8 lg:flex lg:items-start">
      <div className="flex-1">
        {!sessionEmail && (
          <div className="mb-5 rounded-[28px] border border-[var(--border-base)] bg-[var(--surface-elevated)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">Guest checkout is active</h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Enter your delivery details below. Your email and phone will be used for receipts
                  and order tracking.
                </p>
              </div>
              {authEnabled && (
                <Link
                  href="/sign-in"
                  className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
                >
                  Sign in instead
                </Link>
              )}
            </div>
          </div>
        )}

        <form action={beginCheckoutAction} className="space-y-5">
          <section className="rounded-[28px] border border-[var(--border-base)] bg-[var(--surface-elevated)] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/10">
                <svg
                  className="h-5 w-5 text-amber-400"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.5 10.5V6.75A2.25 2.25 0 0014.25 4.5h-9A2.25 2.25 0 003 6.75v10.5a2.25 2.25 0 002.25 2.25h13.5A2.25 2.25 0 0021 17.25V12"
                  />
                </svg>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">Customer information</h2>
                <p className="text-xs text-zinc-500">
                  Email and phone are required so the order can be searched publicly by the customer.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Email address</span>
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue={sessionEmail ?? ""}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="you@example.com"
                />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Full name</span>
                <input
                  name="fullName"
                  type="text"
                  required
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="First and last name"
                />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Phone number</span>
                <input
                  name="phone"
                  type="tel"
                  required
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="+233 20 000 0000"
                />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">WhatsApp number</span>
                <input
                  name="whatsappNumber"
                  type="tel"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="Optional if different from phone"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Delivery instructions</span>
                <textarea
                  name="deliveryInstructions"
                  rows={3}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="Gate code, landmark, or preferred delivery note"
                />
              </label>
              <label className="sm:col-span-2 flex items-start gap-3 rounded-2xl border border-[var(--border-base)] bg-[var(--surface-muted)] px-4 py-3">
                <input
                  name="whatsappOptIn"
                  type="checkbox"
                  value="true"
                  className="mt-1 h-4 w-4 rounded border-[var(--border-strong)] bg-[var(--surface-elevated)] text-amber-400 focus:ring-amber-400/30"
                />
                <span>
                  <span className="block text-sm font-medium text-zinc-200">
                    Use WhatsApp for support-ready follow-up
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">
                    This stores your WhatsApp number with the order so support can identify the order faster.
                  </span>
                </span>
              </label>
            </div>
          </section>

          <section className="rounded-[28px] border border-[var(--border-base)] bg-[var(--surface-elevated)] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/10">
                <svg
                  className="h-5 w-5 text-amber-400"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25"
                  />
                </svg>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">Delivery</h2>
                <p className="text-xs text-zinc-500">
                  Standard delivery becomes free from{" "}
                  {formatMoney(FREE_STANDARD_DELIVERY_THRESHOLD_CENTS, currency)}.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              {DELIVERY_OPTIONS.map((option) => {
                const optionPreview = describeDeliveryFee(subtotalCents, option.id);
                return (
                  <label
                    key={option.id}
                    className={[
                      "flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-4 transition-colors",
                      deliveryMethod === option.id
                        ? "border-amber-400 bg-amber-400/10 shadow-[0_0_0_1px_rgba(251,191,36,0.16)]"
                        : "border-[var(--border-base)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]"
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value={option.id}
                      checked={deliveryMethod === option.id}
                      onChange={() => setDeliveryMethod(option.id)}
                      className="mt-1 h-4 w-4 border-[var(--border-strong)] bg-[var(--surface-elevated)] text-amber-400 focus:ring-amber-400/30"
                    />
                    <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-zinc-100">{option.label}</p>
                        <p className="mt-1 text-xs text-zinc-500">{option.description}</p>
                      </div>
                      <div className="text-sm font-semibold text-zinc-100 sm:text-right">
                        {optionPreview.isFree ? "Free" : formatMoney(optionPreview.feeCents, currency)}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Address line 1</span>
                <input
                  name="addressLine1"
                  type="text"
                  required
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="Street address, area, or neighborhood"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Address line 2</span>
                <input
                  name="addressLine2"
                  type="text"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="Apartment, suite, building, or landmark"
                />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">City</span>
                <input
                  name="city"
                  type="text"
                  required
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="Accra"
                />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Region</span>
                <input
                  name="region"
                  type="text"
                  required
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="Greater Accra"
                />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Postal code</span>
                <input
                  name="postalCode"
                  type="text"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  placeholder="Optional"
                />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">Country</span>
                <select
                  name="country"
                  defaultValue="GH"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                >
                  <option value="GH">Ghana</option>
                </select>
              </label>
            </div>
          </section>

          <section className="rounded-[28px] border border-[var(--border-base)] bg-[var(--surface-elevated)] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/10">
                <svg
                  className="h-5 w-5 text-amber-400"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3"
                  />
                </svg>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">Payment</h2>
                <p className="text-xs text-zinc-500">
                  The order number is created before payment so tracking starts immediately.
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-6 text-zinc-600">
              You&apos;ll be redirected to Stripe for secure payment. Delivery info, public order
              tracking, and customer contact details are attached to the order before the redirect.
            </p>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <SubmitButton
                type="submit"
                pendingText="Redirecting to Stripe..."
                className="w-full px-4 py-3.5 font-bold sm:flex-1"
              >
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2V7a3 3 0 00-6 0v2h6z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Continue to Stripe
                </>
              </SubmitButton>

              <Link
                href="/cart"
                className="inline-flex w-full items-center justify-center rounded-xl border border-zinc-700 px-4 py-3.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100 sm:w-auto"
              >
                Back to Cart
              </Link>
            </div>
          </section>
        </form>
      </div>

      <div className="mt-6 w-full lg:mt-0 lg:w-80 xl:w-96">
        <div className="sticky top-24 rounded-[28px] border border-[var(--border-base)] bg-[var(--surface-elevated)] p-6">
          <h2 className="text-sm font-semibold text-zinc-100">Order Summary</h2>

          <div className="mt-4 space-y-3 text-sm">
            {items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-zinc-300">{item.title}</p>
                  <p className="text-xs text-zinc-600">× {item.qty}</p>
                </div>
                <span className="flex-shrink-0 font-medium text-zinc-100">
                  {formatMoney(item.unitPriceCents * item.qty, currency)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2 border-t border-zinc-800 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Subtotal</span>
              <span className="text-zinc-300">{formatMoney(subtotalCents, currency)}</span>
            </div>
            {discountCents > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-emerald-400">Discount</span>
                <span className="font-medium text-emerald-400">
                  -{formatMoney(discountCents, currency)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">{delivery.label}</span>
              <span className="text-zinc-300">
                {delivery.isFree ? "Free" : formatMoney(delivery.feeCents, currency)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-4">
            <span className="text-sm font-semibold text-zinc-300">Total</span>
            <span className="text-xl font-bold text-zinc-100">
              {formatMoney(grandTotalCents, currency)}
            </span>
          </div>

          <div className="mt-5 rounded-2xl border border-[var(--border-base)] bg-[var(--surface-muted)] p-4 text-xs leading-6 text-zinc-500">
            <p>
              Public tracking works with the generated order number plus the customer email or phone.
            </p>
            <p className="mt-2">
              WhatsApp numbers are optional, but storing one makes support follow-up faster.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
