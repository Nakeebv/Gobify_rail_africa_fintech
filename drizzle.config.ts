import { defineConfig } from "drizzle-kit";

/**
 * Drizzle config. DATABASE_URL is read from the environment so credentials
 * never live in a committed file (the previous config hardcoded them).
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/globify",
  },
  verbose: true,
  strict: true,
});
