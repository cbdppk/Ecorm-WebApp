import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache, type CSSProperties } from "react";
import { prisma } from "@/server/db/prisma";
import { getRenderableImageSrc } from "@/lib/media";

function toMoney(cents: number) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 2
  }).format(cents / 100);
}

function pctOff(price: number, compare: number) {
  return Math.round(((compare - price) / compare) * 100);
}

const getCategory = cache(async (slug: string) => {
  return prisma.category.findUnique({
    where: { slug },
    include: {
      parent: { select: { slug: true, name: true } },
      children: { select: { slug: true, name: true } },
      products: {
        where: {
          product: {
            status: "ACTIVE"
          }
        },
        include: {
          product: {
            select: {
              slug: true,
              title: true,
              description: true,
              images: {
                where: { isPrimary: true },
                take: 1,
                select: { url: true, alt: true }
              },
              variants: {
                orderBy: { priceCents: "asc" },
                take: 1,
                select: { priceCents: true, compareAtCents: true }
              }
            }
          }
        }
      }
    }
  });
});

export async function generateStaticParams() {
  try {
    const cats = await prisma.category.findMany({ select: { slug: true } });
    return cats.map((c) => ({ slug: c.slug }));
  } catch {
    return [];
  }
}

export const revalidate = 120;

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCategory(slug);
  if (!cat) return {};
  return {
    title: cat.name,
    description: cat.description ?? `Shop ${cat.name} at Ecorm WebApp.`
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();

  const products = category.products
    .map((pc) => pc.product)
    .filter((p) => p.variants.length > 0);

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-zinc-600">
        <Link href="/" className="transition-colors hover:text-zinc-300">Home</Link>
        <span>/</span>
        {category.parent && (
          <>
            <Link href={`/categories/${category.parent.slug}`} className="transition-colors hover:text-zinc-300">
              {category.parent.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-zinc-400">{category.name}</span>
      </nav>

      {/* Header */}
      <div className="mt-6">
        <h1 className="text-3xl font-black tracking-tight text-zinc-100">{category.name}</h1>
        {category.description && (
          <p className="mt-2 text-sm text-zinc-500">{category.description}</p>
        )}
        <p className="mt-1 text-sm text-zinc-600">
          {products.length} product{products.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Sub-categories */}
      {category.children.length > 0 && (
        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {category.children.map((child) => (
            <Link
              key={child.slug}
              href={`/categories/${child.slug}`}
              className="shrink-0 rounded-full border border-zinc-700 px-3.5 py-1.5 text-xs font-semibold text-zinc-400 transition-all hover:border-amber-400/50 hover:text-amber-400"
            >
              {child.name}
            </Link>
          ))}
        </div>
      )}

      {/* Product grid */}
      <div className="mt-8">
        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-20 text-center">
            <p className="text-sm text-zinc-500">No active products in this category yet.</p>
            <Link href="/" className="mt-4 text-xs text-amber-400 hover:text-amber-300">
              Browse all products →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => {
              const variant = p.variants[0];
              const image = p.images[0];
              const imageSrc = getRenderableImageSrc(image?.url);
              const hasDiscount = variant?.compareAtCents && variant.priceCents < variant.compareAtCents;
              const discount = hasDiscount ? pctOff(variant.priceCents, variant.compareAtCents!) : null;

              return (
                <Link
                  key={p.slug}
                  href={`/products/${p.slug}`}
                  style={{ "--i": i } as CSSProperties}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700 hover:shadow-xl hover:shadow-black/40"
                >
                  <div className="relative aspect-square overflow-hidden bg-zinc-800">
                    {imageSrc ? (
                      <Image
                        src={imageSrc}
                        alt={image.alt ?? p.title}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <svg className="h-10 w-10 text-zinc-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5z" />
                        </svg>
                      </div>
                    )}
                    {discount && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-black text-white">
                        -{discount}%
                      </span>
                    )}
                    <div className="product-card-overlay absolute inset-x-0 bottom-0 bg-linear-to-t from-zinc-950/90 via-zinc-950/40 to-transparent pb-3 pt-8">
                      <p className="text-center text-xs font-semibold text-zinc-100">Quick View →</p>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100 transition-colors group-hover:text-amber-400">
                      {p.title}
                    </h3>
                    <div className="mt-auto flex items-baseline gap-1.5 pt-2.5">
                      {variant && (
                        <>
                          <span className="text-base font-bold text-zinc-100">{toMoney(variant.priceCents)}</span>
                          {hasDiscount && variant.compareAtCents && (
                            <span className="text-xs text-zinc-500 line-through">{toMoney(variant.compareAtCents)}</span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
