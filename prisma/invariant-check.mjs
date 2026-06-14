import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for invariant checks");
}

const pool = new Pool({ connectionString: databaseUrl });
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool)
});

async function main() {
  const created = await prisma.product.create({
    data: {
      title: "Invariant Probe Product",
      slug: `invariant-probe-${Date.now()}`,
      status: "DRAFT",
      variants: {
        create: {
          sku: `INV-PROBE-${Date.now()}`,
          priceCents: 1000,
          currency: "GHS",
          inventory: {
            create: {
              stockOnHand: 10,
              reserved: 2
            }
          }
        }
      }
    },
    include: {
      variants: {
        include: {
          inventory: true
        }
      }
    }
  });

  const variantId = created.variants[0]?.id;
  if (!variantId) throw new Error("Failed to create variant for invariant checks.");

  let violationsBlocked = 0;

  try {
    await prisma.$executeRaw`
      UPDATE "Inventory"
      SET "reserved" = "stockOnHand" + 1
      WHERE "variantId" = ${variantId}
    `;
  } catch {
    violationsBlocked += 1;
  }

  try {
    await prisma.$executeRaw`
      UPDATE "Inventory"
      SET "stockOnHand" = -1
      WHERE "variantId" = ${variantId}
    `;
  } catch {
    violationsBlocked += 1;
  }

  await prisma.product.delete({ where: { id: created.id } });

  if (violationsBlocked !== 2) {
    throw new Error(`Expected 2 invariant violations to be blocked, got ${violationsBlocked}.`);
  }

  console.log("Invariant checks passed: DB constraints blocked negative stock and reserved > stock.");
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
