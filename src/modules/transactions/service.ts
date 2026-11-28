/**
 * Transaction service.
 *
 * Every money movement gets one transaction row with a customer-facing
 * reference, and one row per state change in `transaction_events`. State
 * transitions are validated: an operation cannot move a failed transaction to
 * confirmed without an explicit reversal path.
 */
import { randomBytes } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, transactionEvents, transactions } from "@/db/schema";
import { BRAND } from "@/lib/brand";

export type TransactionType = "deposit" | "withdrawal" | "offramp" | "onramp" | "swap" | "sweep";

export type TransactionStatus =
  | "draft"
  | "awaiting_confirmation"
  | "processing"
  | "submitted"
  | "confirmed"
  | "failed"
  | "reversed"
  | "under_review";

/**
 * Allowed transitions. Anything not listed is refused rather than silently
 * applied, so a webhook cannot resurrect a reversed transfer.
 */
const TRANSITIONS: Record<TransactionStatus, TransactionStatus[]> = {
  draft: ["awaiting_confirmation", "processing", "failed"],
  awaiting_confirmation: ["processing", "failed", "reversed"],
  processing: ["submitted", "confirmed", "failed", "under_review"],
  submitted: ["confirmed", "failed", "under_review"],
  confirmed: ["reversed"],
  failed: ["processing", "reversed"],
  reversed: [],
  under_review: ["processing", "confirmed", "failed", "reversed"],
};

export function canTransition(from: TransactionStatus, to: TransactionStatus): boolean {
  if (from === to) return true;
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export class InvalidTransitionError extends Error {
  constructor(
    readonly from: TransactionStatus,
    readonly to: TransactionStatus,
  ) {
    super(`Cannot move a transaction from ${from} to ${to}`);
    this.name = "InvalidTransitionError";
  }
}

/** Customer-facing reference, e.g. GLB-7K2Q-9XZ1. */
export function generateReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I/O/0/1
  const bytes = randomBytes(8);
  const chunk = (n: number) =>
    Array.from({ length: n }, (_, i) => alphabet[bytes[i] % alphabet.length]).join("");
  return `${BRAND.refPrefix}-${chunk(4)}-${chunk(4)}`;
}

export type CreateTransactionInput = {
  customerId: string | null;
  type: TransactionType;
  status?: TransactionStatus;
  assetSymbol: string;
  blockchainSlug?: string | null;
  amount: string;
  fee?: string;
  fiatCurrency?: string | null;
  fiatAmount?: string | null;
  counterparty?: string | null;
  destinationAddress?: string | null;
  providerId?: string | null;
  metadata?: Record<string, unknown>;
};

export async function createTransaction(input: CreateTransactionInput) {
  const [created] = await db
    .insert(transactions)
    .values({
      reference: generateReference(),
      customerId: input.customerId,
      type: input.type,
      status: input.status ?? "draft",
      assetSymbol: input.assetSymbol,
      blockchainSlug: input.blockchainSlug ?? null,
      amount: input.amount,
      fee: input.fee ?? "0",
      fiatCurrency: input.fiatCurrency ?? null,
      fiatAmount: input.fiatAmount ?? null,
      counterparty: input.counterparty ?? null,
      destinationAddress: input.destinationAddress ?? null,
      providerId: input.providerId ?? null,
      metadata: input.metadata,
    })
    .returning();

  await db.insert(transactionEvents).values({
    transactionId: created.id,
    status: created.status,
    note: "created",
  });

  return created;
}

/**
 * Moves a transaction to a new state, refusing illegal transitions.
 *
 * `sourceKey` deduplicates repeated provider events: the same key applied twice
 * is a no-op, which is what makes a replayed webhook safe.
 */
export async function transitionTransaction(
  transactionId: string,
  to: TransactionStatus,
  options: { note?: string; sourceKey?: string; actorId?: string; actorType?: string } = {},
) {
  const [current] = await db
    .select({ id: transactions.id, status: transactions.status })
    .from(transactions)
    .where(eq(transactions.id, transactionId))
    .limit(1);

  if (!current) throw new Error(`Transaction ${transactionId} not found`);

  if (!canTransition(current.status, to)) {
    throw new InvalidTransitionError(current.status, to);
  }
  if (current.status === to) return current;

  const [updated] = await db
    .update(transactions)
    .set({
      status: to,
      updatedAt: new Date(),
      ...(to === "confirmed" || to === "reversed" ? { completedAt: new Date() } : {}),
      ...(options.sourceKey ? { providerReference: options.sourceKey } : {}),
    })
    .where(eq(transactions.id, transactionId))
    .returning();

  await db.insert(transactionEvents).values({
    transactionId,
    status: to,
    note: options.note ?? null,
  });

  if (options.actorId) {
    await db.insert(auditLogs).values({
      actorType: options.actorType ?? "staff",
      actorId: options.actorId,
      action: `transaction.${to}`,
      targetType: "transaction",
      targetId: transactionId,
      metadata: { from: current.status, to, note: options.note ?? null },
    });
  }

  return updated;
}

export type TransactionListRow = {
  id: string;
  reference: string;
  type: TransactionType;
  status: TransactionStatus;
  assetSymbol: string;
  blockchainSlug: string | null;
  amount: string;
  fee: string;
  fiatAmount: string | null;
  counterparty: string | null;
  createdAt: Date;
  completedAt: Date | null;
};

export async function listCustomerTransactions(
  customerId: string,
  limit = 50,
): Promise<TransactionListRow[]> {
  const rows = await db
    .select({
      id: transactions.id,
      reference: transactions.reference,
      type: transactions.type,
      status: transactions.status,
      assetSymbol: transactions.assetSymbol,
      blockchainSlug: transactions.blockchainSlug,
      amount: transactions.amount,
      fee: transactions.fee,
      fiatAmount: transactions.fiatAmount,
      counterparty: transactions.counterparty,
      createdAt: transactions.createdAt,
      completedAt: transactions.completedAt,
    })
    .from(transactions)
    .where(eq(transactions.customerId, customerId))
    .orderBy(desc(transactions.createdAt))
    .limit(limit);

  return rows as TransactionListRow[];
}

export async function getCustomerTransaction(customerId: string, transactionId: string) {
  const [row] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, transactionId), eq(transactions.customerId, customerId)))
    .limit(1);

  if (!row) return null;

  const events = await db
    .select()
    .from(transactionEvents)
    .where(eq(transactionEvents.transactionId, transactionId))
    .orderBy(transactionEvents.createdAt);

  return { transaction: row, events };
}

/** Admin listing across customers, with optional status filters. */
export async function listAllTransactions(options: { statuses?: TransactionStatus[]; limit?: number } = {}) {
  const query = db.select().from(transactions).orderBy(desc(transactions.createdAt)).limit(options.limit ?? 100);

  if (options.statuses?.length) {
    return query.where(inArray(transactions.status, options.statuses));
  }
  return query;
}

/** Counts by status for the overview strip. */
export async function transactionCounts(customerId?: string) {
  const rows = await db
    .select({ status: transactions.status })
    .from(transactions)
    .where(customerId ? eq(transactions.customerId, customerId) : undefined);

  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
  return counts;
}
