/**
 * Postgres connection + Drizzle client.
 *
 * Two deliberate differences from the previous version:
 *
 * 1. Nothing throws at import time. A module-level `throw` fails the build and
 *    any unrelated route that happens to import the module. The error is raised
 *    when a query is actually attempted, with a message that names the problem.
 * 2. The pool is lazily created and cached on `globalThis` in every
 *    environment, because Next.js can evaluate this module more than once
 *    across route handlers and server components.
 */
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type Globals = typeof globalThis & {
  __globifyPool?: Pool;
  __globifyDb?: NodePgDatabase<typeof schema>;
};

const g = globalThis as Globals;

function connectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and provide a Postgres connection string.",
    );
  }
  return url;
}

function getPool(): Pool {
  if (!g.__globifyPool) {
    g.__globifyPool = new Pool({
      connectionString: connectionString(),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return g.__globifyPool;
}

function getDb(): NodePgDatabase<typeof schema> {
  if (!g.__globifyDb) {
    g.__globifyDb = drizzle(getPool(), { schema });
  }
  return g.__globifyDb;
}

/**
 * Proxy so callers can `import { db }` and use `db.select(...)` naturally,
 * while connection resolution stays lazy.
 */
export const db = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver);
  },
  has(_target, prop) {
    return prop in getDb();
  },
});

/** Escape hatch for health checks and graceful shutdown. */
export async function pingDatabase(): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("select 1");
  } finally {
    client.release();
  }
}

export { schema };
