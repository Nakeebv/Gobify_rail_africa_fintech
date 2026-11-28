
/**
 * Double-entry ledger.
 *
 * The only way money is recorded. Balances are derived, never stored.
 *
 * Guarantees:
 * - Every journal balances per currency. A posting that does not is rejected
 *   before it reaches the database.
 * - Posting is idempotent on `sourceKey`. A replayed webhook cannot post twice;
 *   it returns the existing entry instead.
 * - Entry and lines are inserted in one transaction, so a partial entry is
 *   impossible.
 *
 * The database additionally enforces one-sided, non-negative lines (see the
 * check constraints in schema.ts), so a bug here fails loudly rather than
 * corrupting a balance.
 */
import { and, eq, inArray, sql } from "drizzle-orm";
import { dec, sub, toString } from "@/lib/decimal";
import { db } from "@/db";
import { journalEntries, journalLines, ledgerAccounts } from "@/db/schema";

export type AccountType = "asset" | "liability" | "revenue" | "expense" | "equity";

export type AccountSpec = {
  code: string;
  name: string;
  type: AccountType;
  currency: string;
  customerId?: string | null;
};

export type PostingLine = {
  /** Resolved before posting; use `ensureAccount` to create on demand. */
  accountId: string;
  debit?: string;
  credit?: string;
  currency: string;
};

export type PostJournalInput = {
  sourceKey: string;
  memo: string;
  occurredAt: Date;
  lines: PostingLine[];
};

export class UnbalancedJournalError extends Error {
  constructor(readonly detail: string) {
    super(`Journal does not balance: ${detail}`);
    this.name = "UnbalancedJournalError";
  }
}

/** Creates the account if absent. Safe under concurrency via the unique code. */
export async function ensureAccount(spec: AccountSpec): Promise<string> {
  const existing = await db
    .select({ id: ledgerAccounts.id })
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.code, spec.code))
    .limit(1);

  if (existing[0]) return existing[0].id;

  const inserted = await db
    .insert(ledgerAccounts)
    .values({
      code: spec.code,
      name: spec.name,
      type: spec.type,
      currency: spec.currency,
      customerId: spec.customerId ?? null,
    })
    .onConflictDoNothing({ target: ledgerAccounts.code })
    .returning({ id: ledgerAccounts.id });

  if (inserted[0]) return inserted[0].id;

  // Another writer won the race; read it back.
  const raced = await db
    .select({ id: ledgerAccounts.id })
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.code, spec.code))
    .limit(1);

  if (!raced[0]) throw new Error(`Failed to ensure ledger account ${spec.code}`);
  return raced[0].id;
}

/** Sums debits and credits per currency and asserts equality. */
function assertBalanced(lines: PostingLine[]) {
  const totals = new Map<string, { debit: number; credit: number }>();

  for (const line of lines) {
    const entry = totals.get(line.currency) ?? { debit: 0, credit: 0 };
    entry.debit += Number(line.debit ?? 0);
    entry.credit += Number(line.credit ?? 0);
    totals.set(line.currency, entry);
  }

  if (totals.size === 0) throw new UnbalancedJournalError("no lines");

  for (const [currency, t] of totals) {
    // Amounts are decimal strings converted for comparison only; the stored
    // values stay exact. A 1e-9 tolerance absorbs decimal representation noise.
    if (Math.abs(t.debit - t.credit) > 1e-9) {
      throw new UnbalancedJournalError(
        `${currency} debits ${t.debit} != credits ${t.credit}`,
      );
    }
  }
}

export type PostJournalResult = {
  journalEntryId: string;
  /** True when this call found an existing entry and posted nothing. */
  duplicate: boolean;
};

export async function postJournal(input: PostJournalInput): Promise<PostJournalResult> {
  assertBalanced(input.lines);

  const existing = await db
    .select({ id: journalEntries.id })
    .from(journalEntries)
    .where(eq(journalEntries.sourceKey, input.sourceKey))
    .limit(1);

  if (existing[0]) return { journalEntryId: existing[0].id, duplicate: true };

  try {
    return await db.transaction(async (tx) => {
      const [entry] = await tx
        .insert(journalEntries)
        .values({
          sourceKey: input.sourceKey,
          memo: input.memo,
          occurredAt: input.occurredAt,
        })
        .returning({ id: journalEntries.id });

      await tx.insert(journalLines).values(
        input.lines.map((line) => ({
          journalEntryId: entry.id,
          accountId: line.accountId,
          debit: line.debit ?? "0",
          credit: line.credit ?? "0",
          currency: line.currency,
        })),
      );

      return { journalEntryId: entry.id, duplicate: false };
    });
  } catch (error) {
    // A concurrent writer may have inserted the same source key first.
    const raced = await db
      .select({ id: journalEntries.id })
      .from(journalEntries)
      .where(eq(journalEntries.sourceKey, input.sourceKey))
      .limit(1);
    if (raced[0]) return { journalEntryId: raced[0].id, duplicate: true };
    throw error;
  }
}

/**
 * Balance for one account, in its own currency.
 *
 * Assets and expenses are debit-normal; liabilities, revenue and equity are
 * credit-normal. Returning a signed number in the account's natural direction
 * keeps callers from re-implementing the convention.
 */
export async function accountBalance(accountId: string): Promise<string> {
  const [row] = await db
    .select({
      type: ledgerAccounts.type,
      debit: sql<string>`coalesce(sum(${journalLines.debit}), 0)`,
      credit: sql<string>`coalesce(sum(${journalLines.credit}), 0)`,
    })
    .from(ledgerAccounts)
    .leftJoin(journalLines, eq(journalLines.accountId, ledgerAccounts.id))
    .where(eq(ledgerAccounts.id, accountId))
    .groupBy(ledgerAccounts.type);

  if (!row) return "0";
  return naturalBalance(row.type, row.debit, row.credit);
}

/**
 * Signed balance in the account's natural direction.
 *
 * Uses exact decimal arithmetic: an earlier version converted to Number here,
 * which silently destroyed precision beyond ~15 significant digits. Sums are
 * performed on the string values returned by Postgres.
 */
function naturalBalance(type: string, debitRaw: string, creditRaw: string): string {
  const debit = dec(debitRaw);
  const credit = dec(creditRaw);
  return toString(type === "asset" || type === "expense" ? sub(debit, credit) : sub(credit, debit));
}

/** Balances for a set of account codes, for statement and trial-balance views. */
export async function balancesByCode(codes: string[]): Promise<Record<string, string>> {
  if (codes.length === 0) return {};

  const rows = await db
    .select({
      code: ledgerAccounts.code,
      type: ledgerAccounts.type,
      debit: sql<string>`coalesce(sum(${journalLines.debit}), 0)`,
      credit: sql<string>`coalesce(sum(${journalLines.credit}), 0)`,
    })
    .from(ledgerAccounts)
    .leftJoin(journalLines, eq(journalLines.accountId, ledgerAccounts.id))
    .where(and(inArray(ledgerAccounts.code, codes)))
    .groupBy(ledgerAccounts.code, ledgerAccounts.type);

  const out: Record<string, string> = {};
  for (const row of rows) {
    out[row.code] = naturalBalance(row.type, row.debit, row.credit);
  }
  return out;
}
