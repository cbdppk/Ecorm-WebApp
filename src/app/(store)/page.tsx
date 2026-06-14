import { unstable_cache } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { StoreHomeView } from "@/components/store/StoreHomeView";

// Cache the full product + category list for 60 s.
// Filtering/search is done client-side in StoreHomeView so we always
// fetch the same data regardless of ?q or ?cat params.
const getHomeData = unstable_cache(
  async () => {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 80,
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
            select: { priceCents: true, compareAtCents: true },
            take: 1
          },
          categories: {
            select: { category: { select: { slug: true } } }
          }
        }
      }),
      prisma.category.findMany({
        orderBy: { name: "asc" },
        select: { slug: true, name: true }
      })
    ]);
    return { products, categories };
  },
  ["home-products-categories"],
  { revalidate: 60, tags: ["home"] }
);

export default async function StoreHomePage({
  searchParams
}: {
  searchParams: Promise<{ q?: string; cat?: string }>;
}) {
  const { q, cat } = await searchParams;
  const query = q?.trim() ?? "";
  const categorySlug = cat?.trim() ?? "";

  const { products, categories } = await getHomeData();

  return (
    <StoreHomeView
      key={`${query}:${categorySlug}`}
      initialQuery={query}
      initialCategory={categorySlug}
      categories={categories}
      products={products.map((product) => ({
        slug: product.slug,
        title: product.title,
        description: product.description,
        image: product.images[0] ?? null,
        priceCents: product.variants[0]?.priceCents ?? null,
        compareAtCents: product.variants[0]?.compareAtCents ?? null,
        categories: product.categories.map((entry) => entry.category.slug)
      }))}
    />
  );
}
