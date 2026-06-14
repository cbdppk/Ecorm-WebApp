import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import type { Session } from "@/server/auth/session";
import { sanitizeAuditPayload } from "./sanitize";

export type AuditLogInput = {
  session: Session;
  action: string;
  entityType: string;
  entityId: string;
  ip: string | null;
  userAgent: string | null;
  before?: unknown;
  after?: unknown;
};

export async function writeAuditLog(input: AuditLogInput) {
  const beforeJson =
    input.before === undefined
      ? undefined
      : (sanitizeAuditPayload(input.before) ?? Prisma.JsonNull);

  const afterJson =
    input.after === undefined
      ? undefined
      : (sanitizeAuditPayload(input.after) ?? Prisma.JsonNull);

  await prisma.auditLog.create({
    data: {
      actorUserId: input.session.userId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeJson,
      afterJson,
      ip: input.ip,
      userAgent: input.userAgent
    }
  });
}
