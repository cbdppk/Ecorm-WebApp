import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const globalForPg = globalThis as unknown as { pgPool?: Pool };

function getPoolConfig() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is required for Prisma client initialization");

  // Strip sslmode from the connection string and configure SSL explicitly
  // to avoid the pg-connection-string deprecation warning about 'require'/'prefer'/'verify-ca'.
  const url = new URL(raw);
  const sslMode = url.searchParams.get("sslmode") ?? "require";
  url.searchParams.delete("sslmode");
  url.searchParams.delete("uselibpqcompat");

  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const useSsl = !isLocal && sslMode !== "disable";

  return {
    connectionString: url.toString(),
    ssl: useSsl ? { rejectUnauthorized: true } : undefined
  };
}

const pgPool = globalForPg.pgPool ?? new Pool(getPoolConfig());

if (process.env.NODE_ENV !== "production") {
  globalForPg.pgPool = pgPool;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg(pgPool),
    log: ["error", "warn"]
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
