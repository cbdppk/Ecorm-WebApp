import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import type { Metadata } from "next";
import { cache } from "react";
import { prisma } from "@/server/db/prisma";
import { ProductImageGallery } from "@/components/store/ProductImageGallery";
import { VariantSelector } from "@/components/store/VariantSelector";
import { toAbsoluteImageUrl } from "@/lib/media";

const paramsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/)
});

// Cache the DB call so generateMetadata + page component share one query per request
const getProduct = cache(async (slug: string) => {
  return prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      variants: {
        orderBy: { priceCents: "asc" },
        take: 10,
        include: { inventory: { select: { stockOnHand: true, reserved: true } } }
      },
      images: { orderBy: { sortOrder: "asc" } }
    }
  });
});

export async function generateStaticParams() {
  try {
    const products = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: { slug: true }
    });
    return products.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export const revalidate = 60; // ISR — re-generate every 60 s

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) return {};

  const product = await getProduct(parsed.data.slug);
  if (!product) return {};

  const primaryImage = product.images.find((i) => i.isPrimary) ?? product.images[0];
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const primaryImageUrl = toAbsoluteImageUrl(primaryImage?.url, appUrl);
  const price = product.variants[0]
    ? (product.variants[0].priceCents / 100).toFixed(2)
    : null;

  return {
    title: product.title,
    description: product.description ?? `Buy ${product.title} at Ecorm WebApp.`,
    openGraph: {
      title: product.title,
      description: product.description ?? `Buy ${product.title} at Ecorm WebApp.`,
      images: primaryImageUrl
        ? [{ url: primaryImageUrl, alt: primaryImage?.alt ?? product.title }]
        : []
    },
    other: price
      ? { "product:price:amount": price, "product:price:currency": "GHS" }
      : {}
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) notFound();

  const product = await getProduct(parsed.data.slug);
  if (!product) notFound();

  const lowestVariant = product.variants[0];
  const hasDiscount =
    lowestVariant?.compareAtCents &&
    lowestVariant.priceCents < lowestVariant.compareAtCents;

  // JSON-LD structured data for Google Product rich results
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const primaryImage = product.images.find((i) => i.isPrimary) ?? product.images[0];
  const primaryImageUrl = toAbsoluteImageUrl(primaryImage?.url, appUrl);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description ?? undefined,
    url: `${appUrl}/products/${product.slug}`,
    image: primaryImageUrl,
    offers:
      product.variants.length > 0
        ? {
            "@type": "AggregateOffer",
            priceCurrency: "GHS",
            lowPrice: (product.variants[0].priceCents / 100).toFixed(2),
            highPrice: (
              product.variants[product.variants.length - 1].priceCents / 100
            ).toFixed(2),
            offerCount: product.variants.length,
            availability:
              product.variants.some(
                (v) => (v.inventory?.stockOnHand ?? 0) - (v.inventory?.reserved ?? 0) > 0
              )
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock"
          }
        : undefined
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="animate-fade-in mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-zinc-600">
          <Link href="/" className="transition-colors hover:text-zinc-300">Home</Link>
          <span>/</span>
          <span className="text-zinc-400">{product.title}</span>
        </nav>

        {/* Main layout */}
        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-start">

          {/* ── Left: image gallery ─────────────────────────────── */}
          <div className="lg:sticky lg:top-24">
            <ProductImageGallery
              images={product.images.map((img) => ({
                url: img.url,
                alt: img.alt,
                isPrimary: img.isPrimary
              }))}
              title={product.title}
            />
          </div>

          {/* ── Right: product info ─────────────────────────────── */}
          <div className="flex flex-col gap-6">
            {/* Title + badges */}
            <div>
              {hasDiscount && (
                <span className="mb-2 inline-block rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-bold text-red-400">
                  ON SALE
                </span>
              )}
              <h1 className="text-3xl font-black leading-tight tracking-tight text-zinc-100">
                {product.title}
              </h1>
              {product.description && (
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {product.description}
                </p>
              )}
            </div>

            <div className="h-px bg-zinc-800" />

            {/* Variant selector (price + stock + add to cart) */}
            {product.variants.length > 0 ? (
              <VariantSelector
                variants={product.variants.map((v) => ({
                  id: v.id,
                  sku: v.sku,
                  priceCents: v.priceCents,
                  compareAtCents: v.compareAtCents,
                  available: (v.inventory?.stockOnHand ?? 0) - (v.inventory?.reserved ?? 0),
                  attributes: v.attributes as Record<string, string> | null
                }))}
                currency="GHS"
              />
            ) : (
              <div className="rounded-xl border border-dashed border-zinc-800 p-4 text-sm text-zinc-500">
                No variants available for this product yet.
              </div>
            )}

            {/* View cart */}
            {product.variants.length > 0 && (
              <Link
                href="/cart"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 py-3 text-sm font-semibold text-zinc-300 transition-all hover:border-zinc-500 hover:bg-zinc-800"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path d="M1 1.75A.75.75 0 011.75 1h1.628a1.75 1.75 0 011.734 1.51L5.43 3h13.32a.75.75 0 01.74.874l-1.5 7.5a.75.75 0 01-.734.626H6.979l.322 1.5H15a.75.75 0 010 1.5H6.5a.75.75 0 01-.73-.577L3.265 3.5H1.75A.75.75 0 011 2.75v-1zM6 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15.5 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                </svg>
                View Cart
              </Link>
            )}

            <div className="h-px bg-zinc-800" />

            {/* Trust badges */}
            <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2">
              {[
                { icon: "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z", label: "Secure checkout" },
                { icon: "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12", label: "Fast dispatch" },
                { icon: "M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99", label: "Easy returns" },
                { icon: "M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z", label: "Support 24/7" }
              ].map(({ icon, label }) => (
                <div key={label} className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 px-3 py-2.5 text-xs text-zinc-500">
                  <svg className="h-4 w-4 shrink-0 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                  </svg>
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
