import { requireAdminAccess } from "@/server/auth/rbac";
import { prisma } from "@/server/db/prisma";
import { Badge } from "@/components/ui/badge";

export default async function AdminCategoriesPage() {
  const session = await requireAdminAccess();
  const canMutate = session.roles.includes("ADMIN") || session.roles.includes("OPS");

  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        parent: { select: { name: true, slug: true } },
        _count: { select: { products: true } }
      }
    }),
    prisma.product.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true, slug: true, categories: { select: { categoryId: true } } }
    })
  ]);

  const topLevel = categories.filter((c) => !c.parentId);
  const children = categories.filter((c) => c.parentId);

  return (
    <section className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Categories</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {categories.length} categor{categories.length !== 1 ? "ies" : "y"} ·
          Organise products into collections
        </p>
      </div>

      {/* Create form */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-sm font-semibold text-zinc-100">Create Category</h2>
        <form
          action="/api/admin/categories?next=/admin/categories"
          method="post"
          className="mt-4 grid gap-3 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Name <span className="text-red-400">*</span>
            </label>
            <input
              required
              name="name"
              placeholder="e.g. Wallets"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Slug <span className="text-red-400">*</span>
            </label>
            <input
              required
              name="slug"
              placeholder="e.g. wallets"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Parent (optional)</label>
            <select
              name="parentId"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none"
            >
              <option value="">— None (top-level) —</option>
              {topLevel.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Description</label>
            <input
              name="description"
              placeholder="Optional description"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={!canMutate}
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Create Category
            </button>
          </div>
        </form>
      </div>

      {/* Category list */}
      {categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-16 text-center">
          <p className="text-sm text-zinc-600">No categories yet. Create one above.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {[...topLevel, ...children].map((cat) => (
            <div key={cat.id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-zinc-100">{cat.name}</h3>
                    {cat.parent && (
                      <Badge variant="zinc">child of {cat.parent.name}</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">/{cat.slug}</p>
                  {cat.description && (
                    <p className="mt-1 text-xs text-zinc-600">{cat.description}</p>
                  )}
                  <p className="mt-1 text-xs text-zinc-600">
                    {cat._count.products} product{cat._count.products !== 1 ? "s" : ""}
                  </p>
                </div>

                {/* Edit + delete */}
                <form
                  action={`/api/admin/categories/${cat.id}?next=/admin/categories`}
                  method="post"
                  className="flex items-center gap-2"
                >
                  <button
                    type="submit"
                    name="_action"
                    value="delete"
                    disabled={!canMutate}
                    className="rounded-lg border border-red-900/40 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Delete
                  </button>
                </form>
              </div>

              {/* Assign products to this category */}
              <div className="mt-4 border-t border-zinc-800 pt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Assign Products
                </p>
                <div className="flex flex-wrap gap-2">
                  {products.map((p) => {
                    const assigned = p.categories.some((pc) => pc.categoryId === cat.id);
                    return (
                      <form
                        key={p.id}
                        action={`/api/admin/categories/${cat.id}/products?next=/admin/categories`}
                        method="post"
                      >
                        <input type="hidden" name="productId" value={p.id} />
                        <input type="hidden" name="action" value={assigned ? "remove" : "add"} />
                        <button
                          type="submit"
                          disabled={!canMutate}
                          className={[
                            "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                            assigned
                              ? "border-amber-400/40 bg-amber-400/10 text-amber-400 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30"
                              : "border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-zinc-200"
                          ].join(" ")}
                          title={assigned ? "Remove from category" : "Add to category"}
                        >
                          {assigned ? "✓ " : "+ "}{p.title}
                        </button>
                      </form>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
