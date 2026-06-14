import "dotenv/config";
import { defineConfig } from "prisma/config";

// Neon uses a pooler URL for the app (DATABASE_URL) but migrations
// must run against the direct connection (DATABASE_URL_UNPOOLED).
// Falls back to DATABASE_URL when running locally without a separate direct URL.
const migrateUrl =
  process.env["DATABASE_URL_UNPOOLED"] ?? process.env["DATABASE_URL"];

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mjs"
  },
  datasource: {
    url: migrateUrl
  }
});
