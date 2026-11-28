/**
 * Administration metrics.
 *
 * Every figure the console shows is a database query. Nothing here reads the
 * fixture file — an operator making a decision on invented numbers is worse
 * than an operator seeing an empty screen.
 */
import { and, count, desc, eq, gte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  customers,
  deposits,
  fiatPayouts,
  journalEntries,
  transactions,
  wallets,
  webhookEvents,
} from "@/db/schema";

export type OverviewMetrics = {
  customersTotal: number;
  customersVerified: number;
  customersUnverified: number;
  walletsTotal: number;
  transactionsTotal: number;
  transactionsPending: number;
  transactionsFailed: number;
  depositsToday: number;
  payoutsTotal: number;
  webhooksLast24h: number;
  webhooksFailed: number;
  journalEntriesTotal: number;
};

const oneDayAgo = () => new Date(Date.now() - 24 * 60 * 60 * 1000);

export async function overviewMetrics(): Promise<OverviewMetrics> {
  const [
    customersTotal,
    customersVerified,
    walletsTotal,
    transactionsTotal,
    transactionsPending,
    transactionsFailed,
    depositsToday,
    payoutsTotal,
    webhooksLast24h,
    webhooksFailed,
    journalEntriesTotal,
  ] = await Promise.all([
    db.select({ n: count() }).from(customers),
    db.select({ n: count() }).from(customers).where(eq(customers.kyc, "verified")),
    db.select({ n: count() }).from(wallets),
    db.select({ n: count() }).from(transactions),
    db.select({ n: count() }).from(transactions).where(
      sql`${transactions.status} in ('draft','awaiting_confirmation','processing','submitted','under_review')`,
    ),
    db.select({ n: count() }).from(transactions).where(eq(transactions.status, "failed")),
    db.select({ n: count() }).from(deposits).where(gte(deposits.createdAt, oneDayAgo())),
    db.select({ n: count() }).from(fiatPayouts),
    db.select({ n: count() }).from(webhookEvents).where(gte(webhookEvents.receivedAt, oneDayAgo())),
    db
      .select({ n: count() })
      .from(webhookEvents)
      .where(and(gte(webhookEvents.receivedAt, oneDayAgo()), eq(webhookEvents.signatureValid, false))),
    db.select({ n: count() }).from(journalEntries),
  ]);

  const total = Number(customersTotal[0]?.n ?? 0);
  const verified = Number(customersVerified[0]?.n ?? 0);

  return {
    customersTotal: total,
    customersVerified: verified,
    customersUnverified: total - verified,
    walletsTotal: Number(walletsTotal[0]?.n ?? 0),
    transactionsTotal: Number(transactionsTotal[0]?.n ?? 0),
    transactionsPending: Number(transactionsPending[0]?.n ?? 0),
    transactionsFailed: Number(transactionsFailed[0]?.n ?? 0),
    depositsToday: Number(depositsToday[0]?.n ?? 0),
    payoutsTotal: Number(payoutsTotal[0]?.n ?? 0),
    webhooksLast24h: Number(webhooksLast24h[0]?.n ?? 0),
    webhooksFailed: Number(webhooksFailed[0]?.n ?? 0),
    journalEntriesTotal: Number(journalEntriesTotal[0]?.n ?? 0),
  };
}

/** Recent transactions across all customers, for the console table. */
export async function recentTransactions(limit = 8) {
  return db
    .select({
      id: transactions.id,
      reference: transactions.reference,
      type: transactions.type,
      status: transactions.status,
      assetSymbol: transactions.assetSymbol,
      amount: transactions.amount,
      createdAt: transactions.createdAt,
      customerEmail: customers.email,
    })
    .from(transactions)
    .leftJoin(customers, eq(customers.id, transactions.customerId))
    .orderBy(desc(transactions.createdAt))
    .limit(limit);
}

/** Customer list for the console, newest first. */
export async function customerList(limit = 50) {
  return db
    .select({
      id: customers.id,
      email: customers.email,
      firstName: customers.firstName,
      lastName: customers.lastName,
      status: customers.status,
      kyc: customers.kyc,
      tier: customers.tier,
      createdAt: customers.createdAt,
    })
    .from(customers)
    .orderBy(desc(customers.createdAt))
    .limit(limit);
}

/** Health of the provider link, from the capability registry rather than a ping. */
export function providerHealth() {
  return {
    mode: (process.env.BLOCKRADAR_MODE ?? "disabled").toLowerCase(),
    chains: ["ethereum", "polygon", "base", "tron", "bsc"].filter((c) =>
      Boolean(process.env[`BLOCKRADAR_API_KEY_${c.toUpperCase()}`]),
    ),
    environment: process.env.BLOCKRADAR_TEST_MODE === "false" ? "mainnet" : "testnet",
  };
}

/** Webhook delivery health for the last day. */
export async function webhookHealth() {
  const [rows] = await db
    .select({
      total: count(),
      unprocessed: sql<number>`count(*) filter (where ${webhookEvents.processedAt} is null)`,
      invalidSignature: sql<number>`count(*) filter (where ${webhookEvents.signatureValid} = false)`,
      errored: sql<number>`count(*) filter (where ${webhookEvents.error} is not null)`,
    })
    .from(webhookEvents)
    .where(gte(webhookEvents.receivedAt, oneDayAgo()));

  return {
    total: Number(rows?.total ?? 0),
    unprocessed: Number(rows?.unprocessed ?? 0),
    invalidSignature: Number(rows?.invalidSignature ?? 0),
    errored: Number(rows?.errored ?? 0),
  };
}

export async function activeCustomerCount() {
  const [row] = await db
    .select({ n: count() })
    .from(customers)
    .where(and(eq(customers.status, "active"), ne(customers.kyc, "unverified")));
  return Number(row?.n ?? 0);
}
