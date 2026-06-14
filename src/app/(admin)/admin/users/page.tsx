import Link from "next/link";
import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";
import { Badge } from "@/components/ui/badge";

const ROLE_OPTIONS = ["USER", "ADMIN", "OPS", "SUPPORT"] as const;

const roleColors: Record<string, string> = {
  ADMIN: "bg-amber-400/10 text-amber-400 border-amber-400/20",
  OPS: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  SUPPORT: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  USER: "bg-zinc-800 text-zinc-400 border-zinc-700"
};

export default async function AdminUsersPage() {
  const session = await requireAdminAccess();
  const canEditRoles = session.roles.includes("ADMIN");

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      email: true,
      name: true,
      roles: true,
      createdAt: true
    }
  });

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Users</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {users.length} user{users.length !== 1 ? "s" : ""} registered
          </p>
        </div>
        {!canEditRoles && (
          <div className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs text-zinc-400">
            Read-only — only ADMIN can edit roles
          </div>
        )}
      </div>

      {/* Info banner */}
      <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-xs text-amber-400/80">
        <strong className="text-amber-400">Note:</strong> All role changes are recorded in the
        audit log with before/after snapshots.
      </div>

      {/* Users list */}
      <div className="space-y-3">
        {users.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-16 text-center">
            <p className="text-sm text-zinc-600">No users registered yet</p>
          </div>
        ) : (
          users.map((user) => (
            <form
              key={user.id}
              action={`/api/admin/users/${user.id}/roles?next=/admin/users`}
              method="post"
              className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"
            >
              {/* User header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-zinc-400">
                    {(user.email ?? "U").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-zinc-100">{user.name ?? user.email}</p>
                    {user.name && <p className="text-xs text-zinc-500">{user.email}</p>}
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-700">{user.id}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {user.roles.map((role) => (
                    <span
                      key={role}
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${roleColors[role] ?? "bg-zinc-800 text-zinc-400 border-zinc-700"}`}
                    >
                      {role}
                    </span>
                  ))}
                  {user.roles.length === 0 && (
                    <Badge variant="zinc">No roles</Badge>
                  )}
                </div>
              </div>

              {/* Role checkboxes */}
              <div className="mt-4 flex flex-wrap gap-4 border-t border-zinc-800 pt-4">
                {ROLE_OPTIONS.map((role) => (
                  <label
                    key={role}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      canEditRoles
                        ? "border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                        : "cursor-not-allowed border-zinc-800 text-zinc-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="roles"
                      value={role}
                      defaultChecked={user.roles.includes(role)}
                      disabled={!canEditRoles}
                      className="h-3.5 w-3.5 accent-amber-400"
                    />
                    {role}
                  </label>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs text-zinc-600">
                  Joined {new Date(user.createdAt).toLocaleDateString("en-GH")}
                </p>
                <button
                  type="submit"
                  disabled={!canEditRoles}
                  className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Save Roles
                </button>
              </div>
            </form>
          ))
        )}
      </div>
    </section>
  );
}
