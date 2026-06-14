import { Spinner } from "@/components/ui/loading-indicator";

export default function AccountLoading() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-10rem)] max-w-5xl items-center justify-center px-4 py-10 sm:px-6">
      <div className="flex flex-col items-center gap-4 rounded-[32px] border border-zinc-800 bg-zinc-900/70 px-8 py-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/25 bg-amber-400/10">
          <Spinner className="h-6 w-6 text-amber-400" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Loading account</h2>
          <p className="mt-1 text-sm text-zinc-400">Preparing your customer profile and settings.</p>
        </div>
      </div>
    </div>
  );
}
