import { prisma } from "@/server/db/prisma";
import type { IndexableProduct, SearchParams, SearchResponse, SearchSort } from "./types";

function sortProducts(products: IndexableProduct[], sort: SearchSort) {
  if (sort === "newest") {
    return products.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  if (sort === "price_asc") {
    return products.sort((a, b) => a.minPriceCents - b.minPriceCents);
  }

  if (sort === "price_desc") {
    return products.sort((a, b) => b.maxPriceCents - a.maxPriceCents);
  }

  return products;
}

function toIndexable(data: {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  variants: Array<{
    priceCents: number;
    currency: string;
    inventory: {
      stockOnHand: number;
      reserved: number;
    } | null;
  }>;
}): IndexableProduct {
  const prices = data.variants.map((variant) => variant.priceCents);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
  const currency = data.variants[0]?.currency ?? "GHS";

  const inStock = data.variants.some((variant) => {
    const stock = variant.inventory?.stockOnHand ?? 0;
    const reserved = variant.inventory?.reserved ?? 0;
    return stock - reserved > 0;
  });

  return {
    objectID: data.id,
    id: data.id,
    slug: data.slug,
    title: data.title,
    description: data.description,
    status: data.status,
    minPriceCents: minPrice,
    maxPriceCents: maxPrice,
    currency,
    inStock,
    createdAt: data.createdAt.toISOString(),
    updatedAt: data.updatedAt.toISOString()
  };
}

export async function fetchIndexableProductsFromDb(productId?: string): Promise<IndexableProduct[]> {
  const products = await prisma.product.findMany({
    where: productId ? { id: productId } : undefined,
    include: {
      variants: {
        select: {
          priceCents: true,
          currency: true,
          inventory: {
            select: {
              stockOnHand: true,
              reserved: true
            }
          }
        }
      }
    }
  });

  return products.map(toIndexable);
}

function includesQuery(product: IndexableProduct, q?: string) {
  if (!q) return true;
  const normalized = q.toLowerCase();
  return (
    product.title.toLowerCase().includes(normalized) ||
    (product.description ?? "").toLowerCase().includes(normalized) ||
    product.slug.toLowerCase().includes(normalized)
  );
}

export async function searchProductsFromDb(params: SearchParams): Promise<SearchResponse> {
  const products = await fetchIndexableProductsFromDb();

  const filtered = products.filter((product) => {
    if (!includesQuery(product, params.q)) return false;
    if (params.status && product.status !== params.status) return false;
    if (params.currency && product.currency !== params.currency) return false;
    if (typeof params.minPriceCents === "number" && product.minPriceCents < params.minPriceCents) return false;
    if (typeof params.maxPriceCents === "number" && product.maxPriceCents > params.maxPriceCents) return false;
    return true;
  });

  const facets = filtered.reduce(
    (acc, product) => {
      acc.status[product.status] = (acc.status[product.status] ?? 0) + 1;
      acc.currency[product.currency] = (acc.currency[product.currency] ?? 0) + 1;
      return acc;
    },
    { status: {} as Record<string, number>, currency: {} as Record<string, number> }
  );

  const sorted = sortProducts(filtered, params.sort);
  const start = params.page * params.pageSize;
  const end = start + params.pageSize;
  const hits = sorted.slice(start, end);

  return {
    hits,
    page: params.page,
    pageSize: params.pageSize,
    totalHits: sorted.length,
    totalPages: Math.ceil(sorted.length / params.pageSize),
    facets,
    source: "database"
  };
}
