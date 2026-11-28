/**
 * End-to-end webhook test against the running server.
 *
 * Proves the three properties that matter for money safety:
 *   1. a correctly signed deposit credits the ledger exactly once
 *   2. replaying the identical delivery does not credit twice
 *   3. an unsigned or tampered delivery is refused and changes nothing
 *
 * Requires the server on BASE_URL and the POLYGON dev key in .env.local.
 */
import "../src/db/load-env";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db, pingDatabase } from "../src/db";
import { customers, deposits, depositAddresses, journalEntries, ledgerAccounts, masterWallets, transactionEvents, transactions, webhookEvents } from "../src/db/schema";
import { balancesByCode } from "../src/lib/ledger";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const KEY = process.env.BLOCKRADAR_API_KEY_POLYGON!;

function sign(body: string) {
  return createHmac("sha512", KEY).update(body).digest("hex");
}

async function post(body: string, signature?: string) {
  const res = await fetch(`${BASE}/api/webhooks/blockradar`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(signature ? { "x-blockradar-signature": signature } : {}) },
    body,
  });
  return { status: res.status, json: (await res.json()) as Record<string, unknown> };
}

async function liabilityBalance(customerId: string, symbol: string) {
  const code = `liabilities:customer:${customerId}:${symbol}`;
  const balances = await balancesByCode([code]);
  return Number(balances[code] ?? 0);
}

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => Promise<void>) {
  try { await fn(); passed++; console.log(`  ok    ${name}`); }
  catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e instanceof Error ? e.message.split("\n")[0] : e}`); }
}

async function main() {
  await pingDatabase();
  const postedTxIds: string[] = [];

  // Clear residue from an interrupted previous run: entries first (lines cascade),
  // then accounts (lines reference them).
  await db.delete(journalEntries).where(sql`${journalEntries.sourceKey} like 'deposit:tx-%'`);
  await db.delete(ledgerAccounts).where(sql`${ledgerAccounts.code} like 'liabilities:customer:%'`);
  await db.delete(depositAddresses).where(sql`${depositAddresses.blockradarAddressId} like 'test-addr-%'`);
  await db.delete(webhookEvents);

  // Fixtures: a master wallet row and a deposit address owned by the demo customer.
  const [customer] = await db.select({ id: customers.id }).from(customers).where(eq(customers.email, "demo@globify.app")).limit(1);
  assert.ok(customer, "run the seed first");

  const addressId = `test-addr-${randomUUID().slice(0, 8)}`;
  let [wallet] = await db.select({ id: masterWallets.id }).from(masterWallets).where(eq(masterWallets.blockchainSlug, "polygon")).limit(1);
  if (!wallet) {
    [wallet] = await db.insert(masterWallets).values({
      blockradarWalletId: "dev-wallet-polygon", blockchainSlug: "polygon", name: "Polygon (dev)", env: "test",
    }).returning({ id: masterWallets.id });
  }
  await db.insert(depositAddresses).values({
    customerId: customer.id, masterWalletId: wallet.id,
    blockradarAddressId: addressId, address: "0xTestAddressPolygon", blockchainSlug: "polygon",
  });

  const amount = "125.50";
  const payload = {
    event: "deposit.success",
    data: {
      id: `tx-${randomUUID()}`, reference: "TESTREF", recipientAddress: "0xTestAddressPolygon",
      amount, amountPaid: amount, hash: "0xdeadbeef", confirmations: 30, confirmed: true,
      status: "SUCCESS", type: "DEPOSIT", network: "testnet",
      asset: { symbol: "USDC", decimals: 6 },
      address: { id: addressId, metadata: {} },
      amlScreening: { status: "success", message: "not sanctioned" },
    },
  };
  const body = JSON.stringify(payload);
  postedTxIds.push(payload.data.id);

  console.log("\nwebhook http");
  await test("unsigned delivery is refused with 401", async () => {
    const res = await post(body);
    assert.equal(res.status, 401);
    assert.equal(await liabilityBalance(customer.id, "USDC"), 0, "balance must not move");
  });

  await test("correctly signed deposit is accepted and credits once", async () => {
    const res = await post(body, sign(body));
    assert.equal(res.status, 200);
    assert.equal(res.json.handled, true);
    const bal = await liabilityBalance(customer.id, "USDC");
    assert.equal(bal, Number(amount), `expected ${amount}, got ${bal}`);
  });

  await test("replaying the identical delivery does not credit twice", async () => {
    const res = await post(body, sign(body));
    assert.equal(res.status, 200);
    assert.equal(res.json.duplicate, true);
    const bal = await liabilityBalance(customer.id, "USDC");
    assert.equal(bal, Number(amount), "balance must be unchanged after replay");
  });

  await test("tampered body with a valid-looking signature is refused", async () => {
    const tampered = body.replace(amount, "9999.00");
    const res = await post(tampered, sign(body));
    assert.equal(res.status, 401);
    const bal = await liabilityBalance(customer.id, "USDC");
    assert.equal(bal, Number(amount), "balance must not move");
  });

  await test("unconfirmed deposit is stored but not credited", async () => {
    const pending = JSON.stringify({
      ...payload,
      data: { ...payload.data, id: `tx-${randomUUID()}`, confirmed: false, confirmations: 2 },
    });
    postedTxIds.push((JSON.parse(pending) as typeof payload).data.id);
    const res = await post(pending, sign(pending));
    assert.equal(res.status, 200);
    assert.equal(res.json.handled, false);
    const bal = await liabilityBalance(customer.id, "USDC");
    assert.equal(bal, Number(amount), "an unconfirmed deposit must not credit");
  });

  await test("sanctioned deposit is stored but not credited", async () => {
    const flagged = JSON.stringify({
      ...payload,
      data: { ...payload.data, id: `tx-${randomUUID()}`, amlScreening: { status: "blocked", message: "sanctioned" } },
    });
    postedTxIds.push((JSON.parse(flagged) as typeof payload).data.id);
    const res = await post(flagged, sign(flagged));
    assert.equal(res.status, 200);
    assert.equal(res.json.handled, false);
    const bal = await liabilityBalance(customer.id, "USDC");
    assert.equal(bal, Number(amount), "a sanctioned deposit must not credit");
  });

  // Cleanup in dependency order: lines cascade from entries, and accounts are
  // referenced by lines, so entries must go before accounts.
  await db.delete(webhookEvents).where(sql`${webhookEvents.payload}->'data'->>'address' = ${addressId}`);
  await db.delete(depositAddresses).where(eq(depositAddresses.blockradarAddressId, addressId));
  for (const id of postedTxIds) {
    await db.delete(journalEntries).where(eq(journalEntries.sourceKey, `deposit:${id}`));
    // The transaction and its deposit row must go with the journal entry.
    // Leaving them behind would show a confirmed deposit against a zero
    // balance — the exact drift reconciliation exists to catch.
    const [tx] = await db.select({ id: transactions.id }).from(transactions).where(eq(transactions.providerId, id)).limit(1);
    if (tx) {
      await db.delete(transactionEvents).where(eq(transactionEvents.transactionId, tx.id));
      await db.delete(deposits).where(eq(deposits.transactionId, tx.id));
      await db.delete(transactions).where(eq(transactions.id, tx.id));
    }
  }
  await db.delete(ledgerAccounts).where(sql`${ledgerAccounts.code} like ${"liabilities:customer:" + customer.id + ":USDC"}`);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
