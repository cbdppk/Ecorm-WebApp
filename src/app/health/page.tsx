import Link from "next/link";

export default function HealthPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link className="text-sm text-slate-600 hover:underline" href="/">← Back</Link>
      <h1 className="mt-4 text-xl font-semibold">Health</h1>
      <p className="mt-2 text-sm text-slate-700">
        This page exists so you have a human-friendly route. The machine-checkable endpoint is:
        <code className="mx-1 rounded bg-slate-100 px-1 py-0.5">/api/health</code>
      </p>
      <a className="mt-4 inline-block rounded-lg border px-3 py-2 text-sm hover:bg-slate-50" href="/api/health">
        Open /api/health
      </a>
    </main>
  );
}
