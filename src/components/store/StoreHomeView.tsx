"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useEffect, useState } from "react";
import { formatMoney } from "@/lib/format";
import { getRenderableImageSrc } from "@/lib/media";

type HomeCategory = {
  slug: string;
  name: string;
};

type HomeProduct = {
  slug: string;
  title: string;
  description: string | null;
  image: {
    url: string;
    alt: string | null;
  } | null;
  priceCents: number | null;
  compareAtCents: number | null;
  categories: string[];
};

function pctOff(price: number, compare: number) {
  return Math.round(((compare - price) / compare) * 100);
}

function buildUrl(query: string, categorySlug: string) {
  const next = new URLSearchParams();
  if (query.trim()) next.set("q", query.trim());
  if (categorySlug.trim()) next.set("cat", categorySlug.trim());
  const value = next.toString();
  return value ? `/?${value}` : "/";
}

export function StoreHomeView({
  products,
  categories,
  initialQuery,
  initialCategory
}: {
  products: HomeProduct[];
  categories: HomeCategory[];
  initialQuery: string;
  initialCategory: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [categorySlug, setCategorySlug] = useState(initialCategory);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    const nextUrl = buildUrl(query, categorySlug);
    window.history.replaceState(null, "", nextUrl);
  }, [categorySlug, query]);

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filteredProducts = products.filter((product) => {
    const matchesQuery =
      !normalizedQuery ||
      product.title.toLowerCase().includes(normalizedQuery) ||
      product.description?.toLowerCase().includes(normalizedQuery);
    const matchesCategory =
      !categorySlug || product.categories.includes(categorySlug);

    return matchesQuery && matchesCategory;
  });

  return (
    <>
      <div className="bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-zinc-950">
        Free standard delivery on orders over GHS 500 · Secure checkout powered by Stripe
      </div>

      <section className="relative overflow-hidden border-b border-zinc-800 bg-zinc-950 px-4 py-16 sm:px-6 sm:py-24">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-125 w-225 rounded-full bg-amber-400/4 blur-3xl" />
        </div>

        <div className="animate-fade-in relative mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/8 px-3 py-1.5 text-xs font-semibold text-amber-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
            Delivery, tracking, and customer accounts are now built in
          </div>

          <h1 className="mt-5 text-4xl font-black tracking-tight text-zinc-100 sm:text-5xl lg:text-6xl">
            Build a store that feels
            <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 bg-clip-text text-transparent">
              {" "}
              premium at every click
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            Faster filtering, clearer delivery options, public order tracking, and customer-ready
            auth are all landing in the storefront experience.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="#products"
              className="rounded-full bg-amber-400 px-8 py-3 text-center text-sm font-bold text-zinc-950 transition-all hover:bg-amber-300 hover:shadow-lg hover:shadow-amber-400/25 active:scale-95"
            >
              Shop Now
            </Link>
            <Link
              href="/track-order"
              className="rounded-full border border-zinc-700 px-8 py-3 text-center text-sm font-semibold text-zinc-100 transition-all hover:border-zinc-500 hover:bg-zinc-800 active:scale-95"
            >
              Track an Order
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-zinc-600">
            {[
              "Customer sign-in ready",
              "Public order search",
              "Live delivery summary",
              "Stripe payments"
            ].map((item) => (
              <span key={item} className="flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-amber-400/60" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section id="products" className="scroll-mt-24 mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
              {normalizedQuery ? `Results for "${query.trim()}"` : "Featured Products"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""} · Prices
              in GHS
            </p>
          </div>

          {(query || categorySlug) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategorySlug("");
              }}
              className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-100"
            >
              Clear filters
            </button>
          )}
        </div>

        {categories.length > 0 && (
          <div className="mb-7 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategorySlug("")}
              className={[
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all",
                !categorySlug
                  ? "border-amber-400 bg-amber-400/10 text-amber-400"
                  : "border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-zinc-200"
              ].join(" ")}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.slug}
                type="button"
                onClick={() => setCategorySlug(category.slug)}
                className={[
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all",
                  categorySlug === category.slug
                    ? "border-amber-400 bg-amber-400/10 text-amber-400"
                    : "border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-zinc-200"
                ].join(" ")}
              >
                {category.name}
              </button>
            ))}
          </div>
        )}

        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product, index) => {
              const image = product.image;
              const imageSrc = getRenderableImageSrc(product.image?.url);
              const hasDiscount =
                product.compareAtCents && product.priceCents && product.priceCents < product.compareAtCents;
              const discount =
                hasDiscount && product.priceCents && product.compareAtCents
                  ? pctOff(product.priceCents, product.compareAtCents)
                  : null;

              return (
                <Link
                  key={product.slug}
                  href={`/products/${product.slug}`}
                  style={{ "--i": index } as React.CSSProperties}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700 hover:shadow-xl hover:shadow-black/20"
                >
                  <div className="relative aspect-square overflow-hidden bg-zinc-800">
                    {imageSrc ? (
                      <Image
                        src={imageSrc}
                        alt={image?.alt ?? product.title}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <svg className="h-12 w-12 text-zinc-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                        </svg>
                      </div>
                    )}

                    <div className="absolute left-2.5 top-2.5 flex flex-col gap-1.5">
                      {discount && (
                        <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-black text-white shadow">
                          -{discount}%
                        </span>
                      )}
                      {index < 3 && !discount && (
                        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-zinc-950 shadow">
                          NEW
                        </span>
                      )}
                    </div>

                    <div className="product-card-overlay absolute inset-x-0 bottom-0 bg-linear-to-t from-zinc-950/90 via-zinc-950/40 to-transparent pb-3 pt-8">
                      <p className="text-center text-xs font-semibold text-zinc-100">Quick View →</p>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100 transition-colors group-hover:text-amber-400">
                      {product.title}
                    </h3>

                    <div className="mt-auto flex items-center justify-between pt-2.5">
                      {product.priceCents !== null ? (
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="text-base font-bold text-zinc-100">
                            {formatMoney(product.priceCents, "GHS")}
                          </span>
                          {hasDiscount && product.compareAtCents && (
                            <span className="text-xs text-zinc-500 line-through">
                              {formatMoney(product.compareAtCents, "GHS")}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-zinc-500">No price</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="animate-fade-in flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-24 text-center">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <svg className="h-10 w-10 text-zinc-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
              </svg>
            </div>
            <h3 className="mt-4 text-base font-semibold text-zinc-400">No products matched</h3>
            <p className="mt-1 text-sm text-zinc-600">
              Try a different category or clear the current search terms.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategorySlug("");
              }}
              className="mt-5 rounded-full border border-zinc-700 px-5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-amber-400/50 hover:text-amber-400"
            >
              Reset Catalog
            </button>
          </div>
        )}
      </section>

      <section className="border-t border-zinc-800 bg-zinc-900/30">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-6 min-[360px]:grid-cols-2 sm:grid-cols-4">
            {[
              {
                icon: "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z",
                title: "Secure Checkout",
                desc: "Stripe-powered, SSL encrypted"
              },
              {
                icon: "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
                title: "Tracked Delivery",
                desc: "Standard and express shipping"
              },
              {
                icon: "M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99",
                title: "Order Search",
                desc: "Public tracking by order number"
              },
              {
                icon: "M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z",
                title: "WhatsApp Support",
                desc: "Update-ready customer contact"
              }
            ].map(({ icon, title, desc }) => (
              <div key={title} className="flex flex-col items-center gap-3 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
                  <svg className="h-5 w-5 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-100">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
