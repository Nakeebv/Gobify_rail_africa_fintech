
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Blockradar webhook signature verification.
 *
 * Per the documentation the `x-blockradar-signature` header is an HMAC-SHA512
 * of the raw request body, keyed with the wallet API key. Because this product
 * runs one key per chain, every configured key is tried — an attacker cannot
 * benefit from us having several, but a delivery must still match exactly one.
 *
 * The raw body must be used, not `JSON.stringify(parsed)` — re-serialising can
 * reorder keys or change escaping and produce a false negative.
 */
export function verifyBlockradarSignature(rawBody: string, header: string | null): boolean {
  if (!header) return false;

  const candidates = Object.entries(process.env)
    .filter(([name, value]) => name.startsWith("BLOCKRADAR_API_KEY_") && Boolean(value))
    .map(([, value]) => value as string);

  if (candidates.length === 0) return false;

  const provided = Buffer.from(header, "utf8");

  for (const key of candidates) {
    const expected = Buffer.from(createHmac("sha512", key).update(rawBody).digest("hex"), "utf8");
    if (expected.length !== provided.length) continue;
    if (timingSafeEqual(expected, provided)) return true;
  }
  return false;
}

/**
 * Stable identity for a delivery.
 *
 * Prefers an explicit provider event id; otherwise hashes the body so a replay
 * of the same payload collapses onto the same row. The unique index on
 * `webhook_events.dedupe_key` is what actually prevents a double credit.
 */
export function dedupeKeyFor(payload: Record<string, unknown>, rawBody: string): string {
  const candidate =
    (payload.eventId as string | undefined) ??
    (payload.id as string | undefined) ??
    ((payload.data as Record<string, unknown> | undefined)?.id as string | undefined);

  if (candidate) return `evt:${candidate}`;
  return `sha:${createHash("sha256").update(rawBody).digest("hex")}`;
}

export type ParsedWebhook = {
  event: string;
  payload: Record<string, unknown>;
  dedupeKey: string;
};

/** Returns null when the body is not a webhook we can act on. */
export function parseWebhook(rawBody: string): ParsedWebhook | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;

  const payload = parsed as Record<string, unknown>;
  const event = typeof payload.event === "string" ? payload.event : null;
  if (!event) return null;

  return { event, payload, dedupeKey: dedupeKeyFor(payload, rawBody) };
}
