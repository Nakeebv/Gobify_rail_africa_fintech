"use server";

/**
 * Wallet actions.
 *
 * Address creation is the one operation that genuinely needs the provider, so
 * it is written as the real integration seam: validate, ensure local records,
 * call the adapter, and store only an address the provider actually returned.
 *
 * While the provider is disabled the action returns a typed, explainable
 * failure. It never invents an address — the previous build generated one from
 * `Date.now()`, which is the most dangerous thing a wallet UI can do.
 */
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, depositAddresses, masterWallets, wallets } from "@/db/schema";
import { getCurrentCustomer } from "@/lib/auth/session";
import { describeProviderError, getProvider, ProviderUnavailableError } from "@/infrastructure/providers/blockradar";
import { ensureWallet } from "@/modules/wallets/service";
import { isEnabledChain } from "@/modules/wallets/chains";

export type WalletActionResult =
  | { ok: true; address: string; chain: string }
  | { ok: false; reason: string; status?: string };

export async function createWalletAddressAction(chain: string): Promise<WalletActionResult> {
  const customer = await getCurrentCustomer();
  if (!customer) return { ok: false, reason: "Your session has expired. Sign in again." };
  if (!isEnabledChain(chain)) return { ok: false, reason: "That network is not enabled." };

  const { walletId } = await ensureWallet(customer.id, chain);

  // One address per customer per chain: return the existing one rather than
  // issuing a second, which would split deposits across two accounts.
  const [existing] = await db
    .select({ address: depositAddresses.address })
    .from(depositAddresses)
    .where(and(eq(depositAddresses.customerId, customer.id), eq(depositAddresses.blockchainSlug, chain)))
    .limit(1);

  if (existing?.address) return { ok: true, address: existing.address, chain };

  const provider = getProvider();

  try {
    const created = await provider.createAddress(chain, {
      label: `${customer.firstName} ${customer.lastName}`.trim().slice(0, 60),
      metadata: { customerId: customer.id },
      enableIndexing: true,
    });

    const [master] = await db
      .select({ id: masterWallets.id })
      .from(masterWallets)
      .where(eq(masterWallets.blockchainSlug, chain))
      .limit(1);

    if (!master) {
      return {
        ok: false,
        reason: `No master wallet is registered for ${chain}, so an address cannot be attached.`,
      };
    }

    await db.insert(depositAddresses).values({
      customerId: customer.id,
      masterWalletId: master.id,
      blockradarAddressId: created.id,
      address: created.address,
      blockchainSlug: chain,
    });

    await db.update(wallets).set({ address: created.address }).where(eq(wallets.id, walletId));

    await db.insert(auditLogs).values({
      actorType: "customer",
      actorId: customer.id,
      action: "wallet.address_created",
      targetType: "wallet",
      targetId: walletId,
      metadata: { chain },
    });

    revalidatePath("/app/wallets");
    return { ok: true, address: created.address, chain };
  } catch (error) {
    if (error instanceof ProviderUnavailableError) {
      return { ok: false, reason: describeProviderError(error), status: error.status };
    }
    return { ok: false, reason: describeProviderError(error) };
  }
}
