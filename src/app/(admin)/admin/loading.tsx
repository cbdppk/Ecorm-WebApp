export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-48 animate-pulse rounded-xl bg-zinc-800" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 animate-pulse rounded bg-zinc-800" />
              <div className="h-8 w-8 animate-pulse rounded-lg bg-zinc-800" />
            </div>
            <div className="mt-3 h-8 w-16 animate-pulse rounded-lg bg-zinc-800" />
            <div className="mt-2 h-3 w-20 animate-pulse rounded bg-zinc-800" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="h-5 w-32 animate-pulse rounded bg-zinc-800" />
            <div className="mt-4 space-y-3">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j} className="h-12 animate-pulse rounded-xl bg-zinc-800" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
