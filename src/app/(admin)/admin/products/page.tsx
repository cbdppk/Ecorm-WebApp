import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";
import { ProductMediaManager } from "@/components/admin/ProductMediaManager";
import { Badge, getStatusVariant } from "@/components/ui/badge";
import { getRenderableImageSrc } from "@/lib/media";

export default async function AdminProductsPage() {
  const session = await requireAdminAccess();
  const canMutate = session.roles.includes("ADMIN") || session.roles.includes("OPS");

  const products = await prisma.product.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      variants: {
        orderBy: { sku: "asc" },
        include: { inventory: true }
      },
      images: {
        where: { isPrimary: true },
        take: 1,
        select: { url: true, alt: true }
      }
    }
  });

  const productOptions = products.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug
  }));

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Products</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {products.length} product{products.length !== 1 ? "s" : ""} total
          </p>
        </div>
        {!canMutate && (
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-2 text-xs text-amber-400">
            Read-only mode (SUPPORT role)
          </div>
        )}
      </div>

      {/* Guide banner */}
      <div className="rounded-2xl border border-amber-400/15 bg-amber-400/5 px-5 py-4">
        <p className="text-xs font-semibold text-amber-400">How products work</p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
          1. Create a product below and save it as <strong className="text-zinc-200">Hidden (Draft)</strong>. &nbsp;
          2. Upload photos in the <strong className="text-zinc-200">Photos</strong> section. &nbsp;
          3. Add at least one <strong className="text-zinc-200">variant</strong> with a price and stock quantity. &nbsp;
          4. Change the status to <strong className="text-zinc-200">Live</strong> — customers can now buy it.
        </p>
      </div>

      {/* Create product form */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-base font-bold text-zinc-100">Add a New Product</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Fill in the basics — you can add photos and set a price after saving.
        </p>
        <form
          action="/api/admin/products?next=/admin/products"
          method="post"
          className="mt-5 grid gap-5 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Product Name <span className="text-red-400">*</span>
            </label>
            <p className="mb-1.5 text-[11px] text-zinc-600">What customers will see in the store</p>
            <input
              required
              name="title"
              placeholder="e.g. Premium Leather Wallet"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              URL Shortname <span className="text-red-400">*</span>
            </label>
            <p className="mb-1.5 text-[11px] text-zinc-600">Lowercase letters and hyphens only — no spaces (e.g. leather-wallet)</p>
            <input
              required
              name="slug"
              placeholder="e.g. leather-wallet"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Visibility</label>
            <p className="mb-1.5 text-[11px] text-zinc-600">Start hidden; switch to Live when ready</p>
            <select
              name="status"
              defaultValue="DRAFT"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
            >
              <option value="DRAFT">Hidden — not visible to customers</option>
              <option value="ACTIVE">Live — customers can browse and buy</option>
              <option value="ARCHIVED">Archived — removed from store</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Description</label>
            <p className="mb-1.5 text-[11px] text-zinc-600">Tell customers what makes this product great — materials, size, use case</p>
            <textarea
              name="description"
              rows={3}
              placeholder="e.g. Hand-stitched full-grain leather wallet with 6 card slots and a slim RFID-blocking design."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={!canMutate}
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Save Product
            </button>
          </div>
        </form>
      </div>

      {/* Product photos */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-base font-bold text-zinc-100">Product Photos</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Upload JPG/PNG/WebP images. Set one as the cover photo — it appears in search and product listings.
        </p>
        <div className="mt-4">
          <ProductMediaManager products={productOptions} />
        </div>
      </div>

      {/* Products list */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-zinc-100">All Products</h2>
        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-16 text-center">
            <p className="text-sm text-zinc-600">No products yet. Create one above.</p>
          </div>
        ) : (
          products.map((product) => (
            <article
              key={product.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
            >
              {/* Product header */}
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {getRenderableImageSrc(product.images[0]?.url) ? (
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                      <Image
                        src={getRenderableImageSrc(product.images[0]?.url)!}
                        alt={product.images[0].alt ?? product.title}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                      <svg
                        className="h-5 w-5 text-zinc-700"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                        />
                      </svg>
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-zinc-100">{product.title}</h3>
                    <p className="truncate text-xs text-zinc-500">/{product.slug}</p>
                  </div>
                </div>
                <Badge variant={getStatusVariant(product.status)}>{product.status}</Badge>
              </div>

              {/* Edit form */}
              <form
                action={`/api/admin/products/${product.id}?next=/admin/products`}
                method="post"
                className="mt-5 grid gap-4 sm:grid-cols-2"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Product Name</label>
                  <input
                    required
                    name="title"
                    defaultValue={product.title}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Visibility</label>
                  <select
                    name="status"
                    defaultValue={product.status}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  >
                    <option value="DRAFT">Hidden — not visible to customers</option>
                    <option value="ACTIVE">Live — customers can browse and buy</option>
                    <option value="ARCHIVED">Archived — removed from store</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    Description
                  </label>
                  <textarea
                    name="description"
                    defaultValue={product.description ?? ""}
                    rows={2}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={!canMutate}
                    className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Save Changes
                  </button>
                  <button
                    type="submit"
                    name="_action"
                    value="delete"
                    disabled={!canMutate}
                    className="rounded-xl border border-red-900/40 px-4 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Delete Product
                  </button>
                </div>
              </form>

              {/* Variants & inventory */}
              {product.variants.length > 0 && (
                <div className="mt-5 space-y-2 border-t border-zinc-800 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Sizes / Options &amp; Stock Levels
                  </p>
                  {product.variants.map((variant) => (
                    <form
                      key={variant.id}
                      action="/api/admin/products/inventory?next=/admin/products"
                      method="post"
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/30 p-3"
                    >
                      <input type="hidden" name="variantId" value={variant.id} />
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-zinc-300">{variant.sku}</p>
                        <p className="mt-0.5 text-[11px] text-zinc-600">
                          GHS {(variant.priceCents / 100).toFixed(2)} · Stock:{" "}
                          <span
                            className={
                              (variant.inventory?.stockOnHand ?? 0) > 0
                                ? "text-emerald-400"
                                : "text-red-400"
                            }
                          >
                            {variant.inventory?.stockOnHand ?? 0}
                          </span>{" "}
                          · Reserved:{" "}
                          <span className="text-amber-400">
                            {variant.inventory?.reserved ?? 0}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          required
                          name="delta"
                          type="number"
                          title="Enter a positive number to add stock (e.g. +10) or a negative number to remove (e.g. -5)"
                          placeholder="+10 or -5"
                          className="w-28 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-center text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!canMutate}
                          className="rounded-lg bg-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-100 transition-colors hover:bg-zinc-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Update Stock
                        </button>
                      </div>
                    </form>
                  ))}
                </div>
              )}

              {/* Add variant form — always visible */}
              <div className="mt-5 border-t border-zinc-800 pt-4">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  {product.variants.length === 0 ? "Add First Variant" : "Add Variant"}
                </p>
                <form
                  action="/api/admin/products/variants?next=/admin/products"
                  method="post"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  <input type="hidden" name="productId" value={product.id} />
                  <input
                    required
                    name="sku"
                    placeholder="SKU (e.g. WLT-BLK-L)"
                    className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
                  />
                  <input
                    required
                    name="priceCents"
                    type="number"
                    min="1"
                    placeholder="Price (pesewas)"
                    className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
                  />
                  <input
                    name="attributes"
                    placeholder="Attrs e.g. Size:L,Colour:Black"
                    className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none col-span-2 sm:col-span-1"
                  />
                  <input
                    name="compareAtCents"
                    type="number"
                    min="0"
                    placeholder="Compare-at (optional)"
                    className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      name="stockOnHand"
                      type="number"
                      min="0"
                      defaultValue={0}
                      placeholder="Stock"
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!canMutate}
                      className="shrink-0 rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Add
                    </button>
                  </div>
                </form>
                <p className="mt-1.5 text-[10px] text-zinc-700">
                  Price in pesewas (1 GHS = 100 pesewas) · SKU must be unique
                </p>
              </div>

            </article>
          ))
        )}
      </div>
    </section>
  );
}
