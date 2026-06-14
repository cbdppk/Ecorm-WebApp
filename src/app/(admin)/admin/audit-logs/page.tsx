import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";

type AuditLogListItem = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorUserId: string | null;
  beforeJson: unknown | null;
  afterJson: unknown | null;
  ip: string | null;
  createdAt: Date;
  actor: {
    email: string | null;
    name: string | null;
  } | null;
};

const actionColors: Record<string, string> = {
  CREATE: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  UPDATE: "bg-amber-400/10 text-amber-400 border-amber-400/20",
  DELETE: "bg-red-500/10 text-red-400 border-red-500/20",
  ROLE_UPDATE: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  STATUS_UPDATE: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  REFUND: "bg-orange-500/10 text-orange-400 border-orange-500/20"
};

function getActionColor(action: string): string {
  for (const [key, cls] of Object.entries(actionColors)) {
    if (action.toUpperCase().includes(key)) return cls;
  }
  return "bg-zinc-800 text-zinc-400 border-zinc-700";
}

export default async function AdminAuditLogsPage() {
  await requireAdminAccess();

  const logs: AuditLogListItem[] = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 250,
    include: {
      actor: { select: { email: true, name: true } }
    }
  });

  return (
    <section className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Activity Log</h1>
        <p className="mt-1 text-sm text-zinc-500">
          A permanent record of every change made in the admin panel. Showing the last {logs.length} actions.
        </p>
      </div>

      {/* Security notice */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3">
        <div className="flex items-start gap-2">
          <svg
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
            />
          </svg>
          <p className="text-xs text-zinc-500">
            Every action taken in this admin panel is permanently recorded here and cannot be edited or deleted.
            You can see exactly who changed what, when, and from which device.
          </p>
        </div>
      </div>

      {/* Logs */}
      {logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-16 text-center">
          <p className="text-sm text-zinc-600">No activity recorded yet</p>
          <p className="mt-1 text-xs text-zinc-700">
            Actions will appear here once you start managing products, orders, or users
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <article
              key={log.id}
              className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
            >
              {/* Log header */}
              <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-800">
                    <svg
                      className="h-3.5 w-3.5 text-zinc-400"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getActionColor(log.action)}`}
                      >
                        {log.action}
                      </span>
                      <span className="text-xs font-medium text-zinc-300">
                        {log.entityType}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-600">
                        {log.entityId.substring(0, 12)}...
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                      <span>
                        by{" "}
                        <span className="font-medium text-zinc-400">
                          {log.actor?.email ?? log.actorUserId ?? "system"}
                        </span>
                      </span>
                      {log.ip && (
                        <>
                          <span className="text-zinc-700">·</span>
                          <span className="font-mono">{log.ip}</span>
                        </>
                      )}
                      <span className="text-zinc-700">·</span>
                      <span>
                        {new Date(log.createdAt).toLocaleString("en-GH", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Before/after diff */}
              {(log.beforeJson != null || log.afterJson != null) && (
                <div className="grid gap-0 border-t border-zinc-800 sm:grid-cols-2">
                  {log.beforeJson != null && (
                    <div className="border-b border-zinc-800 p-3 sm:border-b-0 sm:border-r">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
                        Before
                      </p>
                      <pre className="overflow-x-auto rounded-lg bg-zinc-950/50 p-3 text-[11px] leading-relaxed text-zinc-500">
                        {JSON.stringify(log.beforeJson, null, 2)}
                      </pre>
                    </div>
                  )}
                  {log.afterJson != null && (
                    <div className="p-3">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
                        After
                      </p>
                      <pre className="overflow-x-auto rounded-lg bg-zinc-950/50 p-3 text-[11px] leading-relaxed text-emerald-400/70">
                        {JSON.stringify(log.afterJson, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
