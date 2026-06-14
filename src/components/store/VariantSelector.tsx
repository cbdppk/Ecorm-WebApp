"use client";

import { useState } from "react";
import { addToCartAction } from "@/app/(store)/cart/actions";
import { SubmitButton } from "@/components/ui/submit-button";

interface Variant {
  id: string;
  sku: string;
  priceCents: number;
  compareAtCents: number | null;
  available?: number; // stockOnHand - reserved; undefined = unknown
  attributes?: Record<string, string> | null;
}

/** Returns a human-readable label from variant attributes, falling back to SKU. */
function variantLabel(v: Variant): string {
  if (v.attributes && typeof v.attributes === "object") {
    const parts = Object.entries(v.attributes)
      .map(([, val]) => String(val))
      .filter(Boolean);
    if (parts.length > 0) return parts.join(" / ");
  }
  return v.sku;
}

interface VariantSelectorProps {
  variants: Variant[];
  currency: string;
}

function toMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export function VariantSelector({ variants, currency }: VariantSelectorProps) {
  const [selectedId, setSelectedId] = useState(variants[0]?.id ?? "");
  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];

  if (!selected) return null;

  const hasDiscount =
    selected.compareAtCents !== null && selected.priceCents < (selected.compareAtCents ?? 0);

  const availableQty = selected.available ?? null;
  const isOutOfStock = availableQty !== null && availableQty <= 0;
  const isLowStock = availableQty !== null && availableQty > 0 && availableQty <= 5;

  return (
    <div>
      {/* Price */}
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-black text-zinc-100">
          {toMoney(selected.priceCents, currency)}
        </span>
        {hasDiscount && selected.compareAtCents && (
          <>
            <span className="text-lg text-zinc-500 line-through">
              {toMoney(selected.compareAtCents, currency)}
            </span>
            <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-bold text-red-400">
              SALE
            </span>
          </>
        )}
      </div>

      {/* Stock indicator */}
      {availableQty !== null && (
        <div className="mt-2">
          {isOutOfStock ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-red-400">
              <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
              Out of stock
            </p>
          ) : isLowStock ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-amber-400">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Only {availableQty} left in stock
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              In stock
            </p>
          )}
        </div>
      )}

      {/* Variant selector — shown when more than one */}
      {variants.length > 1 && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Select variant
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((v) => {
              const vOutOfStock = v.available !== undefined && v.available <= 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedId(v.id)}
                  disabled={vOutOfStock}
                  className={[
                    "rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
                    vOutOfStock
                      ? "cursor-not-allowed border-zinc-800 text-zinc-700 line-through"
                      : v.id === selectedId
                      ? "border-amber-400 bg-amber-400/10 text-amber-400"
                      : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
                  ].join(" ")}
                >
                  {variantLabel(v)} — {toMoney(v.priceCents, currency)}
                  {vOutOfStock && " (sold out)"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Add to cart */}
      <form
        action={addToCartAction}
        className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <input type="hidden" name="variantId" value={selectedId} />
        <div className="flex items-center gap-2">
          <label htmlFor="qty" className="text-xs font-medium text-zinc-500">
            Qty
          </label>
          <input
            id="qty"
            name="qty"
            type="number"
            min={1}
            max={10}
            defaultValue={1}
            disabled={isOutOfStock}
            className="w-20 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-center text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20 disabled:opacity-40"
          />
        </div>
        <SubmitButton
          type="submit"
          disabled={isOutOfStock}
          pendingText="Adding..."
          className="flex-1 px-6 py-3 font-bold sm:flex-none"
        >
          {isOutOfStock ? (
            "Out of Stock"
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                <path d="M1 1.75A.75.75 0 011.75 1h1.628a1.75 1.75 0 011.734 1.51L5.43 3h13.32a.75.75 0 01.74.874l-1.5 7.5a.75.75 0 01-.734.626H6.979l.322 1.5H15a.75.75 0 010 1.5H6.5a.75.75 0 01-.73-.577L3.265 3.5H1.75A.75.75 0 011 2.75v-1z" />
              </svg>
              Add to Cart
            </>
          )}
        </SubmitButton>
      </form>
    </div>
  );
}
