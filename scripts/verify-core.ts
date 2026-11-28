/**
 * Assertion suite for the financial and security invariants.
 *
 * Run: npx tsx scripts/verify-core.ts
 *
 * This is deliberately dependency-free (node:assert) so it cannot rot behind a
 * test-runner upgrade. It touches the real database, so it also proves the
 * migrations are applied.
 */
import "../src/db/load-env";
import assert from "node:assert/strict";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db, pingDatabase } from "../src/db";
import { journalEntries, journalLines, ledgerAccounts, transactions } from "../src/db/schema";
import { ensureAccount, postJournal, UnbalancedJournalError } from "../src/lib/ledger";
import { dedupeKeyFor, parseWebhook, verifyBlockradarSignature } from "../src/infrastructure/providers/blockradar/webhook-verification";

/**
 * Drizzle wraps driver errors, so the constraint name lives on `cause`.
 * Matching only the outer message would make these assertions vacuous.
 */
const failsWithConstraint = (name: string) => (error: unknown) => {
  const e = error as { message?: string; cause?: { message?: string; constraint?: string } };
  return Boolean(e.cause?.constraint === name || String(e.cause?.message ?? e.message ?? "").includes(name));
};

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`  ok    ${name}`);
  } catch (error) {
    failed++;
    console.log(`  FAIL  ${name}`);
    console.log(`        ${error instanceof Error ? error.message.split("\n")[0] : error}`);
  }
}

async function main() {
  await pingDatabase();

  console.log("\nledger");
  const runId = randomUUID().slice(0, 8);
  const clearing = await ensureAccount({
    code: `test:clearing:${runId}`,
    name: "Test clearing",
    type: "asset",
    currency: "USDT",
  });
  const liability = await ensureAccount({
    code: `test:liability:${runId}`,
    name: "Test liability",
    type: "liability",
    currency: "USDT",
  });

  await test("rejects an unbalanced journal before touching the database", async () => {
    await assert.rejects(
      () =>
        postJournal({
          sourceKey: `test:unbalanced:${runId}`,
          memo: "deliberately unbalanced",
          occurredAt: new Date(),
          lines: [
            { accountId: clearing, debit: "100", currency: "USDT" },
            { accountId: liability, credit: "99", currency: "USDT" },
          ],
        }),
      UnbalancedJournalError,
    );
    const rows = await db
      .select({ id: journalEntries.id })
      .from(journalEntries)
      .where(eq(journalEntries.sourceKey, `test:unbalanced:${runId}`));
    assert.equal(rows.length, 0, "a rejected journal must not be stored");
  });

  await test("rejects a journal that mixes unbalanced currencies", async () => {
    await assert.rejects(
      () =>
        postJournal({
          sourceKey: `test:crosscurrency:${runId}`,
          memo: "cross currency",
          occurredAt: new Date(),
          lines: [
            { accountId: clearing, debit: "100", currency: "USDT" },
            { accountId: clearing, debit: "50", currency: "USDC" },
            { accountId: liability, credit: "100", currency: "USDT" },
            { accountId: liability, credit: "49", currency: "USDC" },
          ],
        }),
      UnbalancedJournalError,
    );
  });

  await test("posts a balanced journal once and is idempotent on replay", async () => {
    const first = await postJournal({
      sourceKey: `test:deposit:${runId}`,
      memo: "test deposit",
      occurredAt: new Date(),
      lines: [
        { accountId: clearing, debit: "250.00", currency: "USDT" },
        { accountId: liability, credit: "250.00", currency: "USDT" },
      ],
    });
    assert.equal(first.duplicate, false);

    const second = await postJournal({
      sourceKey: `test:deposit:${runId}`,
      memo: "test deposit replayed",
      occurredAt: new Date(),
      lines: [
        { accountId: clearing, debit: "250.00", currency: "USDT" },
        { accountId: liability, credit: "250.00", currency: "USDT" },
      ],
    });
    assert.equal(second.duplicate, true, "replay must not post again");
    assert.equal(second.journalEntryId, first.journalEntryId);

    const lines = await db
      .select({ id: journalLines.id })
      .from(journalLines)
      .where(eq(journalLines.journalEntryId, first.journalEntryId));
    assert.equal(lines.length, 2, "exactly two lines after a replay");
  });

  await test("database rejects a two-sided line", async () => {
    const entry = await db
      .insert(journalEntries)
      .values({ sourceKey: `test:twosided:${runId}`, memo: "x", occurredAt: new Date() })
      .returning({ id: journalEntries.id });
    await assert.rejects(
      () =>
        db.insert(journalLines).values({
          journalEntryId: entry[0].id,
          accountId: clearing,
          debit: "1",
          credit: "1",
          currency: "USDT",
        }),
      failsWithConstraint("journal_lines_one_sided"),
    );
  });

  await test("database rejects a negative amount", async () => {
    await assert.rejects(
      () =>
        db.insert(transactions).values({
          reference: `TEST-NEG-${runId}`,
          type: "deposit",
          status: "confirmed",
          assetSymbol: "USDT",
          amount: "-5",
        }),
      failsWithConstraint("transactions_amount_positive"),
    );
  });

  console.log("\nwebhooks");
  const secret = "test-secret-key";
  process.env.BLOCKRADAR_API_KEY_POLYGON = secret;

  const body = JSON.stringify({ event: "deposit.success", data: { id: "abc-123", amount: "10" } });
  const goodSig = createHmac("sha512", secret).update(body).digest("hex");

  await test("accepts a correct HMAC-SHA512 signature", () => {
    assert.equal(verifyBlockradarSignature(body, goodSig), true);
  });

  await test("rejects a tampered body", () => {
    const tampered = body.replace('"10"', '"10000"');
    assert.equal(verifyBlockradarSignature(tampered, goodSig), false);
  });

  await test("rejects a signature from a different key", () => {
    const other = createHmac("sha512", "not-our-key").update(body).digest("hex");
    assert.equal(verifyBlockradarSignature(body, other), false);
  });

  await test("rejects a missing signature", () => {
    assert.equal(verifyBlockradarSignature(body, null), false);
  });

  await test("dedupe key prefers the provider event id", () => {
    const payload = parseWebhook(body);
    assert.ok(payload);
    assert.equal(payload.dedupeKey, "evt:abc-123");
  });

  await test("dedupe key falls back to a body hash and is stable", () => {
    const noId = JSON.stringify({ event: "deposit.success", data: { amount: "1" } });
    const a = dedupeKeyFor({ event: "deposit.success", data: { amount: "1" } }, noId);
    const b = dedupeKeyFor({ event: "deposit.success", data: { amount: "1" } }, noId);
    assert.equal(a, b);
    assert.equal(a, `sha:${createHash("sha256").update(noId).digest("hex")}`);
  });

  await test("rejects a body with no event name", () => {
    assert.equal(parseWebhook(JSON.stringify({ data: {} })), null);
  });

  await test("rejects non-JSON", () => {
    assert.equal(parseWebhook("not json"), null);
  });

  // Clean up this run's fixtures so repeated runs stay tidy.
  await db.delete(journalEntries).where(sql`${journalEntries.sourceKey} like ${"test:%" + runId + "%"}`);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
