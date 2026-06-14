import { auth, clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/server/db/prisma";
import { isClerkAuthConfigured } from "@/server/auth/config";

export type Role = "USER" | "ADMIN" | "OPS" | "SUPPORT";

export type Session = {
  userId: string;
  email: string | null;
  roles: Role[];
};

type Identity = {
  externalId: string;
  email: string | null;
};

const CLERK_AUTH_TIMEOUT_MS = 1500;

function canonicalizeClerkEmail(email: string | null) {
  if (!email) return null;

  const [localPart, domain] = email.split("@");
  if (!localPart || !domain) return email;

  return `${localPart.replace(/\+clerk_test$/i, "")}@${domain}`;
}

async function getDevAdminSession(): Promise<Session | null> {
  if (process.env.DEV_ADMIN !== "1") return null;

  const user = await prisma.user.upsert({
    where: { email: "dev-admin@local.example.test" },
    update: {
      name: "Dev Admin",
      roles: ["ADMIN", "OPS", "SUPPORT"]
    },
    create: {
      email: "dev-admin@local.example.test",
      name: "Dev Admin",
      roles: ["ADMIN", "OPS", "SUPPORT"]
    }
  });

  return {
    userId: user.id,
    email: user.email,
    roles: user.roles as Role[]
  };
}

async function getClerkIdentity(): Promise<Identity | null> {
  if (!isClerkAuthConfigured()) return null;

  try {
    const { userId } = await withTimeout(auth(), CLERK_AUTH_TIMEOUT_MS);
    if (!userId) return null;

    const client = await withTimeout(clerkClient(), CLERK_AUTH_TIMEOUT_MS);
    const user = await withTimeout(client.users.getUser(userId), CLERK_AUTH_TIMEOUT_MS);
    const primaryEmail =
      user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress;

    return {
      externalId: userId,
      email: canonicalizeClerkEmail(primaryEmail ?? null)
    };
  } catch {
    return null;
  }
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutId: NodeJS.Timeout | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error("Clerk auth timed out")), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    promise.catch(() => undefined);
  }
}

async function ensureUser(identity: Identity) {
  const fallbackEmail = `${identity.externalId}@clerk.local`;
  const email = identity.email ?? fallbackEmail;

  return prisma.user.upsert({
    where: { email },
    create: { email, name: null, roles: ["USER"] },
    update: {}
  });
}

export async function getSession(): Promise<Session | null> {
  const identity = await getClerkIdentity();
  if (!identity) return getDevAdminSession();

  const user = await ensureUser(identity);
  return {
    userId: user.id,
    email: user.email,
    roles: user.roles as Role[]
  };
}
