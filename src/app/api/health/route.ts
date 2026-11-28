import { pingDatabase } from "@/db";

export const dynamic = "force-dynamic";

/**
 * Liveness + database readiness.
 *
 * Returns 503 rather than 500 when the database is unreachable, so an uptime
 * monitor can distinguish "app is down" from "app is up, dependency is not".
 * The error message is never returned to the caller.
 */
export async function GET() {
  try {
    await pingDatabase();
    return Response.json({ ok: true, service: "globify", checks: { database: "up" } });
  } catch {
    return Response.json(
      { ok: false, service: "globify", checks: { database: "down" } },
      { status: 503 },
    );
  }
}
