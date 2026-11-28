/**
 * Blockradar capability registry.
 *
 * The single place that answers "can Globify do X through Blockradar, and is it
 * enabled for this deployment right now?". Services read this instead of
 * assuming, and the admin console renders it directly, so the UI can never
 * promise something the provider cannot do.
 *
 * Three independent things determine whether an operation is usable:
 *
 *   1. `documented` — the provider API reference describes it.
 *   2. `requiresApproval` — the provider gates the corridor behind KYB or a
 *      feature request that we cannot grant ourselves.
 *   3. `configured` — this deployment has credentials and the enable flag.
 *
 * An operation is only `ready` when all three hold. Anything else resolves to
 * a specific, reportable status rather than a generic failure.
 */
import type { ProviderEnvironment } from "./types";

export type CapabilityStatus =
  /** Documented, approved, configured and switched on. */
  | "ready"
  /** Documented and configured, but the enable flag is off. */
  | "disabled"
  /** Documented, but the provider must approve this account first. */
  | "requires_approval"
  /** Documented, but this deployment has no credentials. */
  | "not_configured"
  /** The provider does not support this at all. */
  | "unsupported";

export type CapabilityId =
  | "master_wallet.read"
  | "assets.list"
  | "blockchains.list"
  | "address.create"
  | "address.list"
  | "address.validate"
  | "address.balances"
  | "address.whitelist"
  | "deposit.webhook"
  | "transaction.list"
  | "transaction.read"
  | "withdrawal.create"
  | "withdrawal.network_fee"
  | "withdrawal.retry"
  | "swap.quote"
  | "swap.execute"
  | "fiat.assets"
  | "fiat.rates"
  | "fiat.payment_methods"
  | "fiat.resolve"
  | "fiat.quote"
  | "fiat.execute"
  | "virtual_account.create"
  | "aml.lookup"
  | "asset_recovery.salvage"
  | "bitcoin.deposit"
  | "cards.issue";

export type Capability = {
  id: CapabilityId;
  label: string;
  /** Documented endpoint, or null when the provider has no such capability. */
  endpoint: string | null;
  documented: boolean;
  requiresApproval: boolean;
  /** Reason to show an operator when it is not ready. */
  note?: string;
};

export const CAPABILITIES: readonly Capability[] = [
  {
    id: "master_wallet.read",
    label: "Read master wallet",
    endpoint: "GET /v1/wallets/{walletId}",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "assets.list",
    label: "List supported assets",
    endpoint: "GET /v1/assets",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "blockchains.list",
    label: "List supported blockchains",
    endpoint: "GET /v1/blockchains",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "address.create",
    label: "Create customer deposit address",
    endpoint: "POST /v1/wallets/{walletId}/addresses",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "address.list",
    label: "List deposit addresses",
    endpoint: "GET /v1/wallets/{walletId}/addresses",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "address.validate",
    label: "Validate a destination address",
    endpoint: "GET /v1/addresses/validate",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "address.balances",
    label: "Read address balances",
    endpoint: "GET /v1/wallets/{walletId}/addresses/{addressId}/balances",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "address.whitelist",
    label: "Whitelist a destination address",
    endpoint: "POST /v1/wallets/{walletId}/addresses/whitelist",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "deposit.webhook",
    label: "Receive deposit webhooks",
    endpoint: "POST (webhook) deposit.success",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "transaction.list",
    label: "List wallet transactions",
    endpoint: "GET /v1/wallets/{walletId}/transactions",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "transaction.read",
    label: "Read one transaction",
    endpoint: "GET /v1/wallets/{walletId}/transactions/{id}",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "withdrawal.create",
    label: "Withdraw stablecoins",
    endpoint: "POST /v1/wallets/{walletId}/withdraw",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "withdrawal.network_fee",
    label: "Quote network fee",
    endpoint: "POST /v1/wallets/{walletId}/withdraw/network-fee",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "withdrawal.retry",
    label: "Retry a failed withdrawal",
    endpoint: "POST /v1/wallets/{walletId}/transactions/retry",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "swap.quote",
    label: "Quote a swap or bridge",
    endpoint: "POST /v1/wallets/{walletId}/swaps/quote",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "swap.execute",
    label: "Execute a swap or bridge",
    endpoint: "POST /v1/wallets/{walletId}/swaps/execute",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "fiat.assets",
    label: "List fiat-withdrawable assets",
    endpoint: "GET /v2/wallets/{id}/withdraw/fiat/assets",
    documented: true,
    requiresApproval: true,
    note: "Fiat corridors require KYB approval on the Blockradar dashboard.",
  },
  {
    id: "fiat.rates",
    label: "Get fiat rate and open a routing session",
    endpoint: "GET /v2/wallets/{id}/withdraw/fiat/rates",
    documented: true,
    requiresApproval: true,
    note: "Fiat corridors require KYB approval on the Blockradar dashboard.",
  },
  {
    id: "fiat.payment_methods",
    label: "List payout payment methods",
    endpoint: "GET /v2/wallets/{id}/withdraw/fiat/payment-methods",
    documented: true,
    requiresApproval: true,
  },
  {
    id: "fiat.resolve",
    label: "Resolve beneficiary account name",
    endpoint: "POST /v2/wallets/{id}/withdraw/fiat/payment-method/resolve",
    documented: true,
    requiresApproval: true,
  },
  {
    id: "fiat.quote",
    label: "Quote a fiat payout",
    endpoint: "POST /v2/wallets/{id}/withdraw/fiat/quote",
    documented: true,
    requiresApproval: true,
  },
  {
    id: "fiat.execute",
    label: "Execute a fiat payout",
    endpoint: "POST /v2/wallets/{id}/withdraw/fiat/execute",
    documented: true,
    requiresApproval: true,
  },
  {
    id: "virtual_account.create",
    label: "Issue a virtual account for NGN deposits",
    endpoint: "POST /v2/virtual-accounts (see API reference)",
    documented: true,
    requiresApproval: true,
    note: "Requires KYB approval AND a separate feature activation requested from Blockradar support.",
  },
  {
    id: "aml.lookup",
    label: "Screen an address",
    endpoint: "GET /v1/aml/lookup",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "asset_recovery.salvage",
    label: "Recover mis-sent assets",
    endpoint: "POST /v1/wallets/{walletId}/salvage",
    documented: true,
    requiresApproval: false,
  },
  {
    id: "bitcoin.deposit",
    label: "Bitcoin deposit address",
    endpoint: null,
    documented: false,
    requiresApproval: false,
    note: "Blockradar holds no Bitcoin and issues no BTC deposit addresses. Only a BTC payout via swap exists.",
  },
  {
    id: "cards.issue",
    label: "Card issuing",
    endpoint: null,
    documented: false,
    requiresApproval: false,
    note: "Blockradar has no card-issuing product. Card pages are parked and marked unavailable.",
  },
] as const;

/**
 * Deployment configuration, read from the environment.
 *
 * `providerMode` is the master switch. It defaults to `disabled`, so a fresh
 * deployment cannot accidentally move money before the integration phase.
 */
export type ProviderConfig = {
  mode: "disabled" | "sandbox" | "live";
  environment: ProviderEnvironment;
  baseUrl: string;
  chainsWithCredentials: string[];
  fiatCorridorApproved: boolean;
  virtualAccountsApproved: boolean;
};

export function readProviderConfig(): ProviderConfig {
  const rawMode = (process.env.BLOCKRADAR_MODE ?? "disabled").toLowerCase();
  const mode: ProviderConfig["mode"] =
    rawMode === "sandbox" || rawMode === "live" ? rawMode : "disabled";

  const chains = ["ethereum", "polygon", "base", "tron", "bsc"].filter((chain) =>
    Boolean(process.env[`BLOCKRADAR_API_KEY_${chain.toUpperCase()}`]),
  );

  return {
    mode,
    environment: process.env.BLOCKRADAR_TEST_MODE === "false" ? "mainnet" : "testnet",
    baseUrl: process.env.BLOCKRADAR_BASE_URL ?? "https://api.blockradar.co",
    chainsWithCredentials: chains,
    fiatCorridorApproved: process.env.BLOCKRADAR_FIAT_CORRIDOR_APPROVED === "true",
    virtualAccountsApproved: process.env.BLOCKRADAR_VIRTUAL_ACCOUNTS_APPROVED === "true",
  };
}

/** Resolves one capability against the current deployment. */
export function capabilityStatus(id: CapabilityId, config = readProviderConfig()): CapabilityStatus {
  const cap = CAPABILITIES.find((c) => c.id === id);
  if (!cap) return "unsupported";
  if (!cap.documented || !cap.endpoint) return "unsupported";

  if (config.mode === "disabled") return "disabled";

  // Fiat rails need both provider approval and deployment sign-off.
  if (cap.requiresApproval) {
    const approved =
      cap.id === "virtual_account.create"
        ? config.virtualAccountsApproved
        : config.fiatCorridorApproved;
    if (!approved) return "requires_approval";
  }

  if (config.chainsWithCredentials.length === 0) return "not_configured";

  return "ready";
}

export type CapabilityReport = {
  id: CapabilityId;
  label: string;
  endpoint: string | null;
  status: CapabilityStatus;
  note?: string;
};

/** What the admin console renders: every capability with its live status. */
export function capabilityReport(config = readProviderConfig()): CapabilityReport[] {
  return CAPABILITIES.map((cap) => ({
    id: cap.id,
    label: cap.label,
    endpoint: cap.endpoint,
    status: capabilityStatus(cap.id, config),
    note: cap.note,
  }));
}

/** True when an operation may be attempted at all. */
export function isCapabilityReady(id: CapabilityId, config = readProviderConfig()): boolean {
  return capabilityStatus(id, config) === "ready";
}
