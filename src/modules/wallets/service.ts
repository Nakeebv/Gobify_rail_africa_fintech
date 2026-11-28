/**
 * Wallet and balance services.
 *
 * Balances are read from the ledger, never from a column and never from the
 * client. A customer cannot alter a balance through a request because no write
 * path exposes the ledger.
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { customers, ledgerAccounts, ledgerHolds, wallets, walletAssetAccounts } from "@/db/schema";
import { dec, add, sub, toString, zero, type Decimal } from "@/lib/decimal";
import { balancesByCode, ensureAccount } from "@/lib/ledger";

export type AssetBalance = {
  assetSymbol: string;
  available: string;
  pending: string;
  ledgerCode: string;
};

export type WalletView = {
  walletId: string;
  blockchainSlug: string;
  address: string | null;
  status: string;
  balances: AssetBalance[];
};

/**
 * The account code for a customer's holding of one asset on one chain.
 *
 * Chain is part of the code because USDT on Tron and USDT on Polygon are
 * different assets with different risk; collapsing them would make the ledger
 * unable to attribute a balance to an address.
 */
export function customerAssetCode(customerId: string, assetSymbol: string, blockchainSlug: string): string {
  return `liabilities:customer:${customerId}:${assetSymbol}:${blockchainSlug}`;
}

/** Creates the wallet, its asset account rows and the ledger account if absent. */
export async function ensureWallet(
  customerId: string,
  blockchainSlug: string,
): Promise<{ walletId: string }> {
  const existing = await db
    .select({ id: wallets.id })
    .from(wallets)
    .where(and(eq(wallets.customerId, customerId), eq(wallets.blockchainSlug, blockchainSlug)))
    .limit(1);

  if (existing[0]) return { walletId: existing[0].id };

  const inserted = await db
    .insert(wallets)
    .values({ customerId, blockchainSlug, status: "active" })
    .onConflictDoNothing({ target: [wallets.customerId, wallets.blockchainSlug] })
    .returning({ id: wallets.id });

  if (inserted[0]) return { walletId: inserted[0].id };

  const raced = await db
    .select({ id: wallets.id })
    .from(wallets)
    .where(and(eq(wallets.customerId, customerId), eq(wallets.blockchainSlug, blockchainSlug)))
    .limit(1);

  if (!raced[0]) throw new Error(`Could not create wallet for ${customerId}/${blockchainSlug}`);
  return { walletId: raced[0].id };
}

/** Ensures the (wallet, asset) account exists and returns its ledger account id. */
export async function ensureWalletAsset(
  walletId: string,
  assetSymbol: string,
  blockchainSlug: string,
  customerId: string,
): Promise<{ ledgerAccountId: string; code: string }> {
  const code = customerAssetCode(customerId, assetSymbol, blockchainSlug);

  const existing = await db
    .select({ ledgerAccountId: walletAssetAccounts.ledgerAccountId })
    .from(walletAssetAccounts)
    .where(and(eq(walletAssetAccounts.walletId, walletId), eq(walletAssetAccounts.assetSymbol, assetSymbol)))
    .limit(1);

  if (existing[0]) return { ledgerAccountId: existing[0].ledgerAccountId, code };

  const ledgerAccountId = await ensureAccount({
    code,
    name: `Customer ${assetSymbol} on ${blockchainSlug}`,
    type: "liability",
    currency: assetSymbol,
    customerId,
  });

  await db
    .insert(walletAssetAccounts)
    .values({ walletId, assetSymbol, ledgerAccountId })
    .onConflictDoNothing({ target: [walletAssetAccounts.walletId, walletAssetAccounts.assetSymbol] });

  return { ledgerAccountId, code };
}

/**
 * All wallets for a customer with balances derived from the ledger.
 *
 * Two queries rather than N: one for the wallet/asset rows, one grouped ledger
 * read for every account involved.
 */
export async function listWallets(customerId: string): Promise<WalletView[]> {
  const rows = await db
    .select({
      walletId: wallets.id,
      blockchainSlug: wallets.blockchainSlug,
      address: wallets.address,
      status: wallets.status,
      assetSymbol: walletAssetAccounts.assetSymbol,
      ledgerAccountId: walletAssetAccounts.ledgerAccountId,
    })
    .from(wallets)
    .leftJoin(walletAssetAccounts, eq(walletAssetAccounts.walletId, wallets.id))
    .where(eq(wallets.customerId, customerId))
    .orderBy(wallets.blockchainSlug);

  const accountIds = rows.map((r) => r.ledgerAccountId).filter((id): id is string => Boolean(id));
  const balances = accountIds.length > 0 ? await balancesByAccountId(accountIds) : {};

  const byWallet = new Map<string, WalletView>();
  for (const row of rows) {
    let wallet = byWallet.get(row.walletId);
    if (!wallet) {
      wallet = {
        walletId: row.walletId,
        blockchainSlug: row.blockchainSlug,
        address: row.address,
        status: row.status,
        balances: [],
      };
      byWallet.set(row.walletId, wallet);
    }
    if (row.assetSymbol && row.ledgerAccountId) {
      wallet.balances.push({
        assetSymbol: row.assetSymbol,
        available: balances[row.ledgerAccountId] ?? "0",
        pending: "0",
        ledgerCode: customerAssetCode(customerId, row.assetSymbol, row.blockchainSlug),
      });
    }
  }

  return [...byWallet.values()];
}

/** Ledger balances for a set of account ids, in each account's natural direction. */
export async function balancesByAccountId(accountIds: string[]): Promise<Record<string, string>> {
  if (accountIds.length === 0) return {};

  const rows = await db
    .select({ id: ledgerAccounts.id, type: ledgerAccounts.type })
    .from(ledgerAccounts)
    .where(inArray(ledgerAccounts.id, accountIds));

  const codes = rows.map((r) => r.id);
  if (codes.length === 0) return {};

  const codeRows = await db
    .select({ id: ledgerAccounts.id, code: ledgerAccounts.code })
    .from(ledgerAccounts)
    .where(inArray(ledgerAccounts.id, codes));

  const byCode = await balancesByCode(codeRows.map((r) => r.code));

  const out: Record<string, string> = {};
  for (const row of codeRows) {
    out[row.id] = byCode[row.code] ?? "0";
  }
  return out;
}

/** Total customer-owed value per asset, across every chain. */
export function aggregateByAsset(walletViews: WalletView[]): Record<string, string> {
  const totals = new Map<string, Decimal>();
  for (const wallet of walletViews) {
    for (const balance of wallet.balances) {
      const current = totals.get(balance.assetSymbol) ?? zero();
      totals.set(balance.assetSymbol, add(current, dec(balance.available)));
    }
  }
  const out: Record<string, string> = {};
  for (const [asset, value] of totals) out[asset] = toString(value);
  return out;
}

/** Whether a customer has at least `amount` of an asset on a chain. */
export async function hasSufficientBalance(
  customerId: string,
  assetSymbol: string,
  blockchainSlug: string,
  amount: string,
): Promise<boolean> {
  const code = customerAssetCode(customerId, assetSymbol, blockchainSlug);
  const balances = await balancesByCode([code]);
  const available = dec(balances[code] ?? "0");
  return available.units >= dec(amount).units;
}

/**
 * Balance available to spend: ledger balance minus unreleased holds.
 *
 * Holds are reservations, not postings, so they are deliberately absent from
 * the ledger balance and must be subtracted here.
 */
export async function availableAfterHolds(
  customerId: string,
  assetSymbol: string,
  blockchainSlug: string,
): Promise<string> {
  const code = customerAssetCode(customerId, assetSymbol, blockchainSlug);
  const balances = await balancesByCode([code]);
  const ledger = dec(balances[code] ?? "0");

  const holdRows = await db
    .select({ amount: ledgerHolds.amount })
    .from(ledgerHolds)
    .where(
      and(
        eq(ledgerHolds.customerId, customerId),
        eq(ledgerHolds.currency, assetSymbol),
        isNull(ledgerHolds.releasedAt),
      ),
    );

  const held = holdRows.reduce<Decimal>((acc, row) => add(acc, dec(row.amount)), zero());
  const net = sub(ledger, held);

  return net.units < 0n ? "0" : toString(net);
}

/** Resolves the customer row for a session id, or null. */
export async function findCustomer(customerId: string) {
  const rows = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
  return rows[0] ?? null;
}
