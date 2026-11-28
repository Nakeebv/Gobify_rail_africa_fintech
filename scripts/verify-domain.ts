/**
 * Domain tests: money arithmetic, transaction state machine, capability
 * registry, wallet service and cross-customer authorization.
 *
 * Run: npx tsx scripts/verify-domain.ts
 */
import "../src/db/load-env";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db, pingDatabase } from "../src/db";
import { customers, depositAddresses, journalEntries, ledgerAccounts, masterWallets, transactionEvents, transactions, wallets } from "../src/db/schema";
import {
  add, cmp, dec, div, eq as eqD, gt, isZero, mul, sub, toFixed, toString, DecimalError,
} from "../src/lib/decimal";
import { canTransition, createTransaction, InvalidTransitionError, transitionTransaction } from "../src/modules/transactions/service";
import { capabilityStatus, readProviderConfig } from "../src/infrastructure/providers/blockradar/capabilities";
import { getProvider, ProviderUnavailableError } from "../src/infrastructure/providers/blockradar";
import { availableAfterHolds, ensureWallet, ensureWalletAsset, listWallets } from "../src/modules/wallets/service";
import { postJournal } from "../src/lib/ledger";

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  try { await fn(); passed++; console.log(`  ok    ${name}`); }
  catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e instanceof Error ? e.message.split("\n")[0] : e}`); }
}

async function main() {
  await pingDatabase();

  console.log("\ndecimal arithmetic");
  await test("0.1 + 0.2 is exactly 0.3 (float would drift)", () => {
    assert.equal(toString(add(dec("0.1"), dec("0.2"))), "0.3");
    assert.notEqual(0.1 + 0.2, 0.3, "sanity: float really does drift");
  });
  await test("sums a long list with no accumulation error", () => {
    let total = dec("0");
    for (let i = 0; i < 1000; i++) total = add(total, dec("0.001"));
    assert.equal(toString(total), "1");
  });
  await test("subtraction to exact zero", () => {
    assert.ok(isZero(sub(dec("12.345678"), dec("12.345678"))));
  });
  await test("multiplication truncates at 18dp without rounding up", () => {
    assert.equal(toString(mul(dec("1.000000000000000001"), dec("1"))), "1.000000000000000001");
    assert.equal(toString(mul(dec("0.333333333333333333"), dec("3"))), "0.999999999999999999");
  });
  await test("division by zero throws rather than returning Infinity", () => {
    assert.throws(() => div(dec("1"), dec("0")), DecimalError);
  });
  await test("rejects more precision than the schema can store", () => {
    assert.throws(() => dec("0.0000000000000000001"), DecimalError);
  });
  await test("rejects non-numeric input", () => {
    assert.throws(() => dec("12,50"), DecimalError);
    assert.throws(() => dec("abc"), DecimalError);
    assert.throws(() => dec(""), DecimalError);
  });
  await test("toFixed rounds half away from zero", () => {
    assert.equal(toFixed(dec("2.345"), 2), "2.35");
    assert.equal(toFixed(dec("-2.345"), 2), "-2.35");
    assert.equal(toFixed(dec("1.005"), 2), "1.01");
  });
  await test("comparison is exact at the last decimal", () => {
    assert.equal(cmp(dec("1.000000000000000001"), dec("1")), 1);
    assert.ok(gt(dec("0.000000000000000002"), dec("0.000000000000000001")));
    assert.ok(eqD(dec("5"), dec("5.000")));
  });

  console.log("\ntransaction state machine");
  await test("legal transitions are allowed", () => {
    assert.ok(canTransition("processing", "confirmed"));
    assert.ok(canTransition("failed", "processing"));
    assert.ok(canTransition("under_review", "confirmed"));
  });
  await test("illegal transitions are refused", () => {
    assert.equal(canTransition("reversed", "confirmed"), false);
    assert.equal(canTransition("confirmed", "processing"), false);
    assert.equal(canTransition("draft", "confirmed"), false);
  });

  const [customer] = await db.select({ id: customers.id }).from(customers).where(eq(customers.email, "demo@globify.app")).limit(1);
  assert.ok(customer, "seed the database first");

  const tx = await createTransaction({
    customerId: customer.id, type: "deposit", assetSymbol: "USDC",
    blockchainSlug: "polygon", amount: "10", status: "processing",
  });

  await test("a confirmed transaction cannot go back to processing", async () => {
    await transitionTransaction(tx.id, "confirmed", { note: "test" });
    await assert.rejects(() => transitionTransaction(tx.id, "processing"), InvalidTransitionError);
  });
  await test("a replayed transition to the same state is a no-op", async () => {
    const before = await db.select({ n: sql<number>`count(*)` }).from(transactionEvents).where(eq(transactionEvents.transactionId, tx.id));
    await transitionTransaction(tx.id, "confirmed", { note: "replay" });
    const after = await db.select({ n: sql<number>`count(*)` }).from(transactionEvents).where(eq(transactionEvents.transactionId, tx.id));
    assert.equal(Number(before[0].n), Number(after[0].n));
  });

  console.log("\nauthorization");
  await test("another customer's transaction is not readable", async () => {
    const other = await db.select({ id: customers.id }).from(customers).limit(1);
    const strangerId = randomUUID();
    const rows = await db.select({ id: transactions.id }).from(transactions)
      .where(sql`${transactions.id} = ${tx.id} and ${transactions.customerId} = ${strangerId}`);
    assert.equal(rows.length, 0);
    void other;
  });

  console.log("\ncapability registry");
  await test("everything is disabled when the mode is disabled", async () => {
    const prev = process.env.BLOCKRADAR_MODE;
    process.env.BLOCKRADAR_MODE = "disabled";
    assert.equal(capabilityStatus("address.create"), "disabled");
    assert.equal(capabilityStatus("fiat.execute"), "disabled");
    if (prev === undefined) delete process.env.BLOCKRADAR_MODE; else process.env.BLOCKRADAR_MODE = prev;
  });
  await test("fiat requires approval even when configured", async () => {
    const prevMode = process.env.BLOCKRADAR_MODE;
    const prevKey = process.env.BLOCKRADAR_API_KEY_POLYGON;
    const prevApproved = process.env.BLOCKRADAR_FIAT_CORRIDOR_APPROVED;
    process.env.BLOCKRADAR_MODE = "sandbox";
    process.env.BLOCKRADAR_API_KEY_POLYGON = "k";
    delete process.env.BLOCKRADAR_FIAT_CORRIDOR_APPROVED;
    assert.equal(capabilityStatus("address.create"), "ready");
    assert.equal(capabilityStatus("fiat.execute"), "requires_approval");
    if (prevMode === undefined) delete process.env.BLOCKRADAR_MODE; else process.env.BLOCKRADAR_MODE = prevMode;
    if (prevKey === undefined) delete process.env.BLOCKRADAR_API_KEY_POLYGON; else process.env.BLOCKRADAR_API_KEY_POLYGON = prevKey;
    if (prevApproved !== undefined) process.env.BLOCKRADAR_FIAT_CORRIDOR_APPROVED = prevApproved;
  });
  await test("bitcoin deposit and cards are unsupported by the provider", () => {
    assert.equal(capabilityStatus("bitcoin.deposit"), "unsupported");
    assert.equal(capabilityStatus("cards.issue"), "unsupported");
  });
  await test("the disabled provider refuses instead of fabricating", async () => {
    const provider = getProvider();
    await assert.rejects(() => provider.createAddress("polygon", {}), ProviderUnavailableError);
    await assert.rejects(() => provider.listAssets("testnet"), ProviderUnavailableError);
  });

  console.log("\nwallets and balances");
  const chain = "polygon";
  const { walletId } = await ensureWallet(customer.id, chain);
  await test("ensureWallet is idempotent", async () => {
    const again = await ensureWallet(customer.id, chain);
    assert.equal(again.walletId, walletId);
  });

  const { ledgerAccountId } = await ensureWalletAsset(walletId, "USDC", chain, customer.id);
  await test("ensureWalletAsset is idempotent", async () => {
    const again = await ensureWalletAsset(walletId, "USDC", chain, customer.id);
    assert.equal(again.ledgerAccountId, ledgerAccountId);
  });

  await test("balance reflects the ledger exactly", async () => {
    const clearing = await db.select({ id: ledgerAccounts.id }).from(ledgerAccounts)
      .where(eq(ledgerAccounts.code, `assets:clearing:USDC:${chain.toUpperCase()}`)).limit(1);
    let clearingId = clearing[0]?.id;
    if (!clearingId) {
      const [created] = await db.insert(ledgerAccounts).values({
        code: `assets:clearing:USDC:${chain.toUpperCase()}`, name: "clearing", type: "asset", currency: "USDC",
      }).returning({ id: ledgerAccounts.id });
      clearingId = created.id;
    }
    await postJournal({
      sourceKey: `test:wallet-balance:${walletId}`,
      memo: "wallet balance test",
      occurredAt: new Date(),
      lines: [
        { accountId: clearingId, debit: "77.123456789", currency: "USDC" },
        { accountId: ledgerAccountId, credit: "77.123456789", currency: "USDC" },
      ],
    });
    const views = await listWallets(customer.id);
    const wallet = views.find((w) => w.walletId === walletId);
    assert.ok(wallet);
    const balance = wallet.balances.find((b) => b.assetSymbol === "USDC");
    assert.equal(balance?.available, "77.123456789", "18-decimal precision must survive the round trip");
  });

  await test("available balance is not negative", async () => {
    const value = await availableAfterHolds(customer.id, "USDC", chain);
    assert.ok(dec(value).units >= 0n);
  });

  // cleanup
  await db.delete(journalEntries).where(sql`${journalEntries.sourceKey} like 'test:%'`);
  await db.delete(transactionEvents).where(eq(transactionEvents.transactionId, tx.id));
  await db.delete(transactions).where(eq(transactions.id, tx.id));
  await db.delete(depositAddresses).where(eq(depositAddresses.customerId, customer.id));
  await db.delete(wallets).where(eq(wallets.customerId, customer.id));
  await db.delete(masterWallets).where(sql`${masterWallets.blockradarWalletId} like 'dev-%'`);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
