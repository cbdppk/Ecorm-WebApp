import "dotenv/config";
import { createRequire } from "module";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const require = createRequire(import.meta.url);
const { clerkClient } = require("@clerk/nextjs/server");

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to sync seeded Clerk users.");
}

if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
  throw new Error(
    "CLERK_SECRET_KEY and NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY are required to sync seeded Clerk users."
  );
}

const SEEDED_TEST_USER_PASSWORD = process.env.SEEDED_TEST_USER_PASSWORD;
if (!SEEDED_TEST_USER_PASSWORD) {
  throw new Error("SEEDED_TEST_USER_PASSWORD is required to sync seeded Clerk users.");
}

const pool = new Pool({ connectionString: databaseUrl });
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool)
});

function toClerkTestEmail(email) {
  const [localPart, domain] = email.split("@");
  if (!localPart || !domain) return email;
  if (/\+clerk_test$/i.test(localPart)) return email;
  return `${localPart}+clerk_test@${domain}`;
}

function splitName(name, fallbackEmail) {
  const safeName = (name ?? "").trim();
  if (!safeName) {
    return {
      firstName: fallbackEmail.split("@")[0],
      lastName: "User"
    };
  }

  const parts = safeName.split(/\s+/);
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" ") || "User"
  };
}

async function upsertClerkUser(client, user) {
  const clerkEmail = toClerkTestEmail(user.email);
  const { firstName, lastName } = splitName(user.name, user.email);
  const existing = await client.users.getUserList({
    emailAddress: [clerkEmail],
    limit: 1
  });
  const metadata = {
    seeded: true,
    roles: user.roles,
    canonicalEmail: user.email
  };

  if (existing.data[0]) {
    const updated = await client.users.updateUser(existing.data[0].id, {
      firstName,
      lastName,
      password: SEEDED_TEST_USER_PASSWORD,
      publicMetadata: metadata
    });

    return {
      action: "updated",
      id: updated.id,
      email: clerkEmail,
      canonicalEmail: user.email
    };
  }

  const created = await client.users.createUser({
    emailAddress: [clerkEmail],
    password: SEEDED_TEST_USER_PASSWORD,
    firstName,
    lastName,
    skipPasswordChecks: false,
    skipPasswordRequirement: false,
    publicMetadata: metadata
  });

  return {
    action: "created",
    id: created.id,
    email: clerkEmail,
    canonicalEmail: user.email
  };
}

async function main() {
  const client = await clerkClient();
  const seededUsers = await prisma.user.findMany({
    where: {
      email: {
        not: {
          contains: "@local.example.test"
        }
      }
    },
    orderBy: { email: "asc" },
    select: {
      email: true,
      name: true,
      roles: true
    }
  });

  const results = [];
  for (const user of seededUsers) {
    results.push(await upsertClerkUser(client, user));
  }

  console.log(`Synced ${results.length} seeded Clerk users.`);
  console.log("Shared test password loaded from SEEDED_TEST_USER_PASSWORD.");
  console.log("Client Trust / test-mode verification code: 424242");
  for (const result of results) {
    console.log(
      `${result.action.toUpperCase()}: ${result.email} -> ${result.canonicalEmail} (${result.id})`
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
