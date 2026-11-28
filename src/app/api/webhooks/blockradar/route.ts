import { eq } from "drizzle-orm";
import { db } from "@/db";
import { webhookEvents } from "@/db/schema";
import { handleWebhook } from "@/lib/webhooks/handlers";
import { parseWebhook, verifyBlockradarSignature } from "@/infrastructure/providers/blockradar/webhook-verification";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Blockradar webhook receiver.
 *
 * Order matters:
 * 1. read the raw body (the signature is over the raw bytes)
 * 2. verify the signature — an unsigned delivery is stored as evidence, never acted on
 * 3. claim the delivery via its dedupe key, so a replay cannot post twice
 * 4. run the handler
 * 5. always 200 once stored, because a non-200 makes Blockradar retry for ~2h35m
 *
 * A 401 is returned only when the body cannot be attributed to Blockradar at all.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-blockradar-signature");
  const valid = verifyBlockradarSignature(rawBody, signature);

  const parsed = parseWebhook(rawBody);

  if (!parsed) {
    return Response.json({ ok: false, error: "malformed payload" }, { status: 400 });
  }

  // Unverifiable deliveries are recorded for investigation but never processed.
  if (!valid) {
    await db
      .insert(webhookEvents)
      .values({
        provider: "blockradar",
        dedupeKey: `invalid:${parsed.dedupeKey}`,
        event: parsed.event,
        payload: parsed.payload,
        signatureValid: false,
        error: "signature verification failed",
      })
      .onConflictDoNothing({ target: webhookEvents.dedupeKey });

    return Response.json({ ok: false, error: "invalid signature" }, { status: 401 });
  }

  // Claim the delivery. If the key already exists this is a replay: return 200
  // without re-running the handler.
  const claimed = await db
    .insert(webhookEvents)
    .values({
      provider: "blockradar",
      dedupeKey: parsed.dedupeKey,
      event: parsed.event,
      payload: parsed.payload,
      signatureValid: true,
    })
    .onConflictDoNothing({ target: webhookEvents.dedupeKey })
    .returning({ id: webhookEvents.id });

  if (claimed.length === 0) {
    return Response.json({ ok: true, duplicate: true });
  }

  const id = claimed[0].id;

  try {
    const result = await handleWebhook(parsed);
    await db
      .update(webhookEvents)
      .set({ processedAt: new Date(), attempts: 1, error: result.handled ? null : result.note })
      .where(eq(webhookEvents.id, id));
    return Response.json({ ok: true, handled: result.handled });
  } catch (error) {
    await db
      .update(webhookEvents)
      .set({
        attempts: 1,
        error: error instanceof Error ? error.message.slice(0, 500) : "handler failed",
      })
      .where(eq(webhookEvents.id, id));
    // Still 200: the delivery is durably stored, and we do not want a retry
    // storm while the underlying bug is fixed. The row is the work queue.
    return Response.json({ ok: true, handled: false });
  }
}
