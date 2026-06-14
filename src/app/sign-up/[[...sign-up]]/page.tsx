import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { StoreShell } from "@/components/store/StoreShell";
import { storefrontClerkAppearance } from "@/components/auth/clerk-appearance";
import { isClerkAuthConfigured } from "@/server/auth/config";

export default function SignUpPage() {
  const authEnabled = isClerkAuthConfigured();

  return (
    <StoreShell>
      <div className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-6xl items-center px-4 py-12 sm:px-6">
        <div className="grid w-full gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="rounded-[32px] border border-zinc-800 bg-zinc-900/70 p-8 shadow-[0_24px_60px_-32px_rgba(15,23,42,0.5)] sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-3 py-1 text-xs font-semibold text-amber-400">
              Become a customer
            </span>
            <h1 className="mt-5 text-4xl font-black tracking-tight text-zinc-100">
              Create an account for faster checkout and cleaner order tracking.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-400">
              Accounts connect your email-based guest orders with your profile, give you a proper
              customer area, and set the app up to scale like a premium commerce product.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                "Persistent delivery details",
                "Reusable order history",
                "Better support workflows"
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950/60 px-4 py-4 text-sm font-medium text-zinc-300"
                >
                  {item}
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/sign-in"
                className="rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
              >
                Already have an account?
              </Link>
              <Link
                href="/"
                className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
              >
                Continue shopping
              </Link>
            </div>
          </section>

          <section className="flex items-center justify-center rounded-[32px] border border-zinc-800 bg-zinc-900/55 p-6 sm:p-8">
            {authEnabled ? (
              <SignUp
                appearance={storefrontClerkAppearance}
                path="/sign-up"
                routing="path"
                signInUrl="/sign-in"
                fallbackRedirectUrl="/orders"
                forceRedirectUrl="/orders"
              />
            ) : (
              <div className="max-w-sm text-center">
                <h2 className="text-xl font-semibold text-zinc-100">Authentication is not configured</h2>
                <p className="mt-3 text-sm leading-6 text-zinc-400">
                  Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to enable customer sign-up.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </StoreShell>
  );
}
