import { requireAdminAccess } from "@/server/auth/rbac";
import { prisma } from "@/server/db/prisma";
import { Badge } from "@/components/ui/badge";

function toMoney(cents: number) {
  return new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", maximumFractionDigits: 2 }).format(cents / 100);
}

export default async function AdminCouponsPage() {
  const session = await requireAdminAccess();
  const canMutate = session.roles.includes("ADMIN") || session.roles.includes("OPS");

  const coupons = await prisma.discount.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { orders: true } } }
  });

  const now = new Date();

  function couponStatus(c: typeof coupons[0]): "active" | "inactive" | "expired" | "scheduled" {
    if (!c.isActive) return "inactive";
    if (c.endsAt && c.endsAt < now) return "expired";
    if (c.startsAt && c.startsAt > now) return "scheduled";
    return "active";
  }

  const statusStyle: Record<string, string> = {
    active: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    inactive: "bg-zinc-800 text-zinc-400 border-zinc-700",
    expired: "bg-red-500/10 text-red-400 border-red-500/20",
    scheduled: "bg-blue-500/10 text-blue-400 border-blue-500/20"
  };
  const statusLabel: Record<string, string> = {
    active: "Live",
    inactive: "Disabled",
    expired: "Expired",
    scheduled: "Scheduled"
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Coupon Codes</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {coupons.length} coupon{coupons.length !== 1 ? "s" : ""} · Create discount codes for your store
        </p>
      </div>

      {/* Guide */}
      <div className="rounded-2xl border border-amber-400/15 bg-amber-400/5 px-5 py-4">
        <p className="text-xs font-semibold text-amber-400">How coupons work</p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
          Customers enter the code on the cart page before checkout. <strong className="text-zinc-200">% Off</strong> takes a percentage off the subtotal.{" "}
          <strong className="text-zinc-200">Fixed Amount</strong> deducts a set GHS value.
          Set a usage limit so it cannot be overused. Leave expiry blank for no end date.
        </p>
      </div>

      {/* Create form */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-base font-bold text-zinc-100">Create a New Coupon</h2>
        <form
          action="/api/admin/coupons?next=/admin/coupons"
          method="post"
          className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {/* Code */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Coupon Code <span className="text-red-400">*</span>
            </label>
            <p className="mb-1.5 text-[11px] text-zinc-600">Uppercase letters and numbers only — e.g. SAVE20</p>
            <input
              required
              name="code"
              placeholder="e.g. WELCOME10"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-mono uppercase text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          {/* Type */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Discount Type <span className="text-red-400">*</span>
            </label>
            <p className="mb-1.5 text-[11px] text-zinc-600">Percentage of the total, or a fixed GHS amount</p>
            <select
              name="type"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none"
            >
              <option value="PERCENT">% Off — e.g. 10% discount</option>
              <option value="FIXED">Fixed Amount — e.g. GHS 5.00 off</option>
            </select>
          </div>

          {/* Value */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Discount Value <span className="text-red-400">*</span>
            </label>
            <p className="mb-1.5 text-[11px] text-zinc-600">For % type: enter 10 for 10%. For fixed: enter pesewas (500 = GHS 5)</p>
            <input
              required
              name="value"
              type="number"
              min="1"
              placeholder="e.g. 10"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          {/* Min order */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Minimum Order (pesewas)</label>
            <p className="mb-1.5 text-[11px] text-zinc-600">Coupon only works on orders above this amount (e.g. 10000 = GHS 100). Leave blank for no minimum.</p>
            <input
              name="minOrderCents"
              type="number"
              min="0"
              placeholder="e.g. 10000"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          {/* Max discount (for PERCENT) */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Max Discount Cap (pesewas)</label>
            <p className="mb-1.5 text-[11px] text-zinc-600">For % type only: caps the discount at this amount (e.g. 5000 = max GHS 50 off). Leave blank for no cap.</p>
            <input
              name="maxDiscount"
              type="number"
              min="0"
              placeholder="e.g. 5000"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          {/* Max uses */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Max Times Used</label>
            <p className="mb-1.5 text-[11px] text-zinc-600">How many orders can use this coupon before it stops working. Leave blank for unlimited.</p>
            <input
              name="maxRedemptions"
              type="number"
              min="1"
              placeholder="e.g. 100"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          {/* Starts at */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Start Date (optional)</label>
            <p className="mb-1.5 text-[11px] text-zinc-600">Coupon will only work on or after this date</p>
            <input
              name="startsAt"
              type="datetime-local"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          {/* Ends at */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Expiry Date (optional)</label>
            <p className="mb-1.5 text-[11px] text-zinc-600">Coupon will stop working after this date</p>
            <input
              name="endsAt"
              type="datetime-local"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          {/* Active toggle */}
          <div className="flex items-end">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5">
              <input
                type="checkbox"
                name="isActive"
                value="true"
                defaultChecked
                className="h-4 w-4 accent-amber-400"
              />
              <div>
                <p className="text-sm font-semibold text-zinc-100">Active from creation</p>
                <p className="text-[11px] text-zinc-600">Uncheck to save as disabled</p>
              </div>
            </label>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={!canMutate}
              className="rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Create Coupon
            </button>
          </div>
        </form>
      </div>

      {/* Coupon list */}
      {coupons.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-16 text-center">
          <p className="text-sm text-zinc-600">No coupons yet. Create one above.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {coupons.map((coupon) => {
            const status = couponStatus(coupon);
            return (
              <div key={coupon.id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-amber-400">{coupon.code}</span>
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusStyle[status]}`}>
                        {statusLabel[status]}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-300">
                      {coupon.type === "PERCENT"
                        ? `${coupon.value}% off${coupon.maxDiscount ? ` (max ${toMoney(coupon.maxDiscount)})` : ""}`
                        : `${toMoney(coupon.value)} off`}
                      {coupon.minOrderCents ? ` · min order ${toMoney(coupon.minOrderCents)}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      {coupon._count.orders} use{coupon._count.orders !== 1 ? "s" : ""} of{" "}
                      {coupon.maxRedemptions ?? "∞"}
                      {coupon.endsAt ? ` · expires ${new Date(coupon.endsAt).toLocaleDateString("en-GH")}` : ""}
                    </p>
                  </div>

                  {/* Controls */}
                  <div className="flex flex-wrap gap-2">
                    <form action={`/api/admin/coupons/${coupon.id}?next=/admin/coupons`} method="post" className="flex items-center gap-2">
                      <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5">
                        <input
                          type="checkbox"
                          name="isActive"
                          value="true"
                          defaultChecked={coupon.isActive}
                          className="h-3.5 w-3.5 accent-amber-400"
                          onChange={(e) => e.currentTarget.form?.submit()}
                        />
                        <span className="text-xs text-zinc-400">Active</span>
                      </label>
                    </form>

                    <form action={`/api/admin/coupons/${coupon.id}?next=/admin/coupons`} method="post">
                      <input type="hidden" name="_action" value="delete" />
                      <button
                        type="submit"
                        disabled={!canMutate}
                        className="rounded-lg border border-red-900/40 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
