
/**
 * Webhook business handlers.
 *
 * A handler must be idempotent: the same delivery may arrive more than once and
 * the retry window is ~2h35m. Every handler is keyed on the provider transaction
 * id so a replay is a no-op rather than a second credit.
 */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { depositAddresses, transactionEvents, transactions } from "@/db/schema";
import { ensureAccount, postJournal } from "@/lib/ledger";
import type { ParsedWebhook } from "@/infrastructure/providers/blockradar/webhook-verification";

type DepositData = {
  id?: string;
  reference?: string;
  recipientAddress?: string;
  amount?: string;
  amountPaid?: string;
  hash?: string;
  confirmations?: number;
  confirmed?: boolean;
  status?: string;
  type?: string;
  network?: string;
  asset?: { symbol?: string; decimals?: number };
  address?: { id?: string; metadata?: Record<string, unknown> };
  amlScreening?: { status?: string; message?: string };
  metadata?: Record<string, unknown>;
};

const dataOf = (payload: Record<string, unknown>) => (payload.data ?? {}) as DepositData;

/** Only a confirmed, successful, unsanctioned deposit may move money. */
function depositIsCreditable(d: DepositData): { ok: boolean; reason?: string } {
  if (d.confirmed !== true) return { ok: false, reason: "not confirmed" };
  if (d.status && d.status.toUpperCase() !== "SUCCESS") {
    return { ok: false, reason: `status ${d.status}` };
  }
  const aml = d.amlScreening?.status?.toLowerCase();
  if (aml && aml !== "success") return { ok: false, reason: `aml ${aml}` };
  if (!d.id) return { ok: false, reason: "missing transaction id" };
  if (!d.asset?.symbol) return { ok: false, reason: "missing asset symbol" };
  if (!d.amount || Number(d.amount) <= 0) return { ok: false, reason: "non-positive amount" };
  return { ok: true };
}

export type HandleResult = { handled: boolean; note: string };

export async function handleWebhook(event: ParsedWebhook): Promise<HandleResult> {
  switch (event.event) {
    case "deposit.success":
      return handleDepositSuccess(event);
    case "deposit.processing":
    case "deposit.swept.success":
    case "deposit.swept.failed":
    case "offramp.processing":
    case "offramp.success":
    case "offramp.failed":
    case "withdraw.success":
    case "withdraw.failed":
      // Recorded, but no ledger effect. Status tracking is added with the
      // transaction module so these cannot silently credit anything.
      return { handled: false, note: `recorded; no ledger effect for ${event.event}` };
    default:
      return { handled: false, note: `no handler for ${event.event}` };
  }
}

async function handleDepositSuccess(event: ParsedWebhook): Promise<HandleResult> {
  const d = dataOf(event.payload);

  const check = depositIsCreditable(d);
  if (!check.ok) return { handled: false, note: `ignored: ${check.reason}` };

  const symbol = d.asset!.symbol!.toUpperCase();
  const amount = d.amount!;
  const providerTxId = d.id!;

  // Which customer owns the receiving address? The address id is supplied by
  // Blockradar; metadata.user_id is ours but is not authoritative.
  const addressId = d.address?.id;
  if (!addressId) return { handled: false, note: "ignored: no address id" };

  const owner = await db
    .select({ customerId: depositAddresses.customerId, chain: depositAddresses.blockchainSlug })
    .from(depositAddresses)
    .where(eq(depositAddresses.blockradarAddressId, addressId))
    .limit(1);

  const customerId = owner[0]?.customerId;
  if (!customerId) return { handled: false, note: `ignored: unknown address ${addressId}` };

  const chain = (owner[0]?.chain ?? "unknown").toUpperCase();

  // Record the transaction (idempotent on reference).
  const reference = `GLB-D${providerTxId.slice(0, 8).toUpperCase()}`;
  const existing = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.providerId, providerTxId))
    .limit(1);

  let transactionId = existing[0]?.id;
  if (!transactionId) {
    const [created] = await db
      .insert(transactions)
      .values({
        reference,
        customerId,
        type: "deposit",
        status: "confirmed",
        assetSymbol: symbol,
        blockchainSlug: owner[0]?.chain,
        amount,
        fee: "0",
        destinationAddress: d.recipientAddress ?? null,
        txHash: d.hash ?? null,
        confirmations: d.confirmations ?? 0,
        providerId: providerTxId,
        providerReference: d.reference ?? null,
        metadata: { network: d.network, aml: d.amlScreening?.status },
        completedAt: new Date(),
      })
      .returning({ id: transactions.id });
    transactionId = created.id;

    await db.insert(transactionEvents).values({
      transactionId,
      status: "confirmed",
      note: `${d.confirmations ?? 0} confirmations`,
    });
  }

  // Ledger: funds arrive in clearing, owed to the customer.
  const clearingId = await ensureAccount({
    code: `assets:clearing:${symbol}:${chain}`,
    name: `Clearing ${symbol} on ${chain}`,
    type: "asset",
    currency: symbol,
  });

  const liabilityId = await ensureAccount({
    code: `liabilities:customer:${customerId}:${symbol}`,
    name: `Customer ${symbol} balance`,
    type: "liability",
    currency: symbol,
    customerId,
  });

  const posted = await postJournal({
    sourceKey: `deposit:${providerTxId}`,
    memo: `Deposit ${amount} ${symbol} on ${chain}`,
    occurredAt: new Date(),
    lines: [
      { accountId: clearingId, debit: amount, currency: symbol },
      { accountId: liabilityId, credit: amount, currency: symbol },
    ],
  });

  return {
    handled: true,
    note: posted.duplicate ? "already posted" : `credited ${amount} ${symbol}`,
  };
}
