import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { StoreShell } from "@/components/store/StoreShell";
import { isClerkAuthConfigured } from "@/server/auth/config";

function hasAdminAccess(roles: string[]) {
  return roles.some((role) => role === "ADMIN" || role === "OPS" || role === "SUPPORT");
}

export default async function AdminLoginPage({
  searchParams
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const [{ reason }, session] = await Promise.all([searchParams, getSession()]);
  const authEnabled = isClerkAuthConfigured();
  const devAdminEnabled = process.env.DEV_ADMIN === "1";

  if (session && hasAdminAccess(session.roles)) {
    redirect("/admin");
  }

  return (
    <StoreShell>
      <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-6xl items-center px-4 py-12 sm:px-6">
        <div className="grid w-full gap-8 lg:grid-cols-[1fr_0.95fr]">
          <section className="rounded-[32px] border border-zinc-800 bg-zinc-900/70 p-8 shadow-[0_24px_60px_-32px_rgba(15,23,42,0.45)] sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-3 py-1 text-xs font-semibold text-amber-400">
              Admin access
            </span>
            <h1 className="mt-5 text-4xl font-black tracking-tight text-zinc-100">
              Admin is role-based, not a separate password screen.
            </h1>
            <p className="mt-4 text-sm leading-7 text-zinc-400">
              A user becomes an admin when their `User.roles` array contains `ADMIN`, `OPS`, or
              `SUPPORT`. Customer sign-up creates normal `USER` accounts first.
            </p>

            {reason === "forbidden" && (
              <div className="mt-5 rounded-2xl border border-red-500/20 bg-red-500/8 px-4 py-3 text-sm text-red-300">
                You are signed in, but this account does not have admin access yet.
              </div>
            )}

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                "Sign in with Clerk",
                "Bootstrap first admin in dev",
                "Manage roles in /admin/users"
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950/55 px-4 py-4 text-sm font-medium text-zinc-300"
                >
                  {item}
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              {authEnabled ? (
                <>
                  <Link
                    href="/sign-in"
                    className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/sign-up"
                    className="rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
                  >
                    Create user
                  </Link>
                </>
              ) : null}

              {(devAdminEnabled || (session && hasAdminAccess(session.roles))) && (
                <Link
                  href="/admin"
                  className="rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
                >
                  Open admin
                </Link>
              )}
            </div>
          </section>

          <section className="rounded-[32px] border border-zinc-800 bg-zinc-900/55 p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-zinc-100">How admin and users work</h2>

            <div className="mt-5 space-y-4 text-sm leading-7 text-zinc-400">
              <p>
                `USER`: normal customer account created from sign-up or guest checkout email upsert.
              </p>
              <p>
                `ADMIN`, `OPS`, `SUPPORT`: elevated roles that unlock `/admin`. The `/admin/users`
                screen is where an existing admin promotes other accounts.
              </p>
              <p>
                First admin bootstrap:
                if you are developing locally, set `DEV_ADMIN=1` in `.env` and reopen `/admin`.
                That creates a local admin session automatically when Clerk is not signed in.
              </p>
              <p>
                In a real environment, promote the first user by updating the `User.roles` value in
                the database or by seeding an initial admin account.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/45 p-4 text-xs leading-6 text-zinc-500">
              <p>Current auth mode: {authEnabled ? "Clerk enabled" : "Clerk not configured"}</p>
              <p>Local dev admin mode: {devAdminEnabled ? "DEV_ADMIN=1" : "DEV_ADMIN=0"}</p>
            </div>
          </section>
        </div>
      </div>
    </StoreShell>
  );
}
