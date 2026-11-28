/**
 * Blockradar provider adapter.
 *
 * This is the only surface application services may call. Nothing above this
 * layer knows an HTTP path, a header name or a provider field name.
 *
 * API integration is deferred to a separate phase, so the adapter currently
 * resolves to `DisabledProvider`, which refuses every operation with a typed
 * error. That is deliberate: a service that calls the adapter gets a clear
 * "provider not connected" result it can render, rather than a fabricated
 * success or a crash.
 *
 * When the integration phase begins, `HttpProvider` (implemented against
 * `client.ts`) is selected automatically once BLOCKRADAR_MODE is set and
 * credentials exist. No caller changes.
 */
import { capabilityStatus, readProviderConfig, type CapabilityId, type ProviderConfig } from "./capabilities";
import type {
  AddressDto,
  AmlLookupResponse,
  AssetDto,
  BalanceDto,
  BlockchainDto,
  CreateAddressRequest,
  FiatExecuteRequest,
  FiatExecuteResponse,
  FiatQuoteResponse,
  FiatRateResponse,
  FiatWithdrawAssetDto,
  NetworkFeeRequest,
  NetworkFeeResponse,
  PaymentMethodsResponse,
  ResolvePaymentMethodRequest,
  TransactionDto,
  ValidateAddressResponse,
  WithdrawRequest,
} from "./types";

/** Raised when an operation cannot be attempted. Always carries the reason. */
export class ProviderUnavailableError extends Error {
  constructor(
    readonly operation: CapabilityId,
    readonly status: string,
    readonly detail: string,
  ) {
    super(`Blockradar ${operation} is ${status}: ${detail}`);
    this.name = "ProviderUnavailableError";
  }
}

export type ProviderResult<T> = { ok: true; data: T } | { ok: false; error: ProviderUnavailableError };

/**
 * Operations Globify needs. Each maps to a documented endpoint recorded in
 * `capabilities.ts`.
 */
export interface BlockradarProvider {
  readonly name: "blockradar";
  readonly config: ProviderConfig;

  /** Whether a capability may be attempted right now. */
  can(id: CapabilityId): boolean;

  /* catalogue */
  listBlockchains(): Promise<BlockchainDto[]>;
  listAssets(network: "mainnet" | "testnet"): Promise<AssetDto[]>;

  /* addresses */
  createAddress(chain: string, input: CreateAddressRequest): Promise<AddressDto>;
  listAddresses(chain: string): Promise<AddressDto[]>;
  validateAddress(chain: string, address: string): Promise<ValidateAddressResponse>;
  addressBalances(chain: string, addressId: string): Promise<BalanceDto[]>;

  /* transactions */
  listTransactions(chain: string): Promise<TransactionDto[]>;
  getTransaction(chain: string, id: string): Promise<TransactionDto>;

  /* withdrawals */
  networkFee(chain: string, input: NetworkFeeRequest): Promise<NetworkFeeResponse>;
  withdraw(chain: string, input: WithdrawRequest): Promise<TransactionDto>;

  /* fiat payout corridor */
  fiatAssets(chain: string): Promise<FiatWithdrawAssetDto[]>;
  fiatRate(chain: string, query: { assetId: string; currency: string; amount: string; amountSide?: "source" | "target" }): Promise<FiatRateResponse>;
  fiatPaymentMethods(chain: string, sessionId: string): Promise<PaymentMethodsResponse>;
  fiatResolve(chain: string, input: ResolvePaymentMethodRequest): Promise<Record<string, unknown>>;
  fiatQuote(chain: string, input: { sessionId: string; paymentMethod: string }): Promise<FiatQuoteResponse>;
  fiatExecute(chain: string, input: FiatExecuteRequest): Promise<FiatExecuteResponse>;

  /* compliance */
  amlLookup(chain: string, address: string): Promise<AmlLookupResponse>;
}

/**
 * The adapter used until the integration phase.
 *
 * It refuses everything, but it refuses *informatively*: the error names the
 * capability and the exact reason, so a page can say "awaiting provider
 * approval" instead of "something went wrong".
 */
export class DisabledProvider implements BlockradarProvider {
  readonly name = "blockradar" as const;

  constructor(readonly config: ProviderConfig) {}

  can(id: CapabilityId): boolean {
    return capabilityStatus(id, this.config) === "ready";
  }

  private refuse<T>(id: CapabilityId): Promise<T> {
    const status = capabilityStatus(id, this.config);
    const detail =
      status === "disabled"
        ? "the provider integration is switched off (BLOCKRADAR_MODE)"
        : status === "requires_approval"
          ? "this corridor needs provider approval on the Blockradar dashboard"
          : status === "not_configured"
            ? "no provider credentials are present for any chain"
            : "the provider does not support this capability";
    return Promise.reject(new ProviderUnavailableError(id, status, detail));
  }

  listBlockchains(): Promise<BlockchainDto[]> { return this.refuse("blockchains.list"); }
  listAssets(): Promise<AssetDto[]> { return this.refuse("assets.list"); }

  createAddress(): Promise<AddressDto> { return this.refuse("address.create"); }
  listAddresses(): Promise<AddressDto[]> { return this.refuse("address.list"); }
  validateAddress(): Promise<ValidateAddressResponse> { return this.refuse("address.validate"); }
  addressBalances(): Promise<BalanceDto[]> { return this.refuse("address.balances"); }

  listTransactions(): Promise<TransactionDto[]> { return this.refuse("transaction.list"); }
  getTransaction(): Promise<TransactionDto> { return this.refuse("transaction.read"); }

  networkFee(): Promise<NetworkFeeResponse> { return this.refuse("withdrawal.network_fee"); }
  withdraw(): Promise<TransactionDto> { return this.refuse("withdrawal.create"); }

  fiatAssets(): Promise<FiatWithdrawAssetDto[]> { return this.refuse("fiat.assets"); }
  fiatRate(): Promise<FiatRateResponse> { return this.refuse("fiat.rates"); }
  fiatPaymentMethods(): Promise<PaymentMethodsResponse> { return this.refuse("fiat.payment_methods"); }
  fiatResolve(): Promise<Record<string, unknown>> { return this.refuse("fiat.resolve"); }
  fiatQuote(): Promise<FiatQuoteResponse> { return this.refuse("fiat.quote"); }
  fiatExecute(): Promise<FiatExecuteResponse> { return this.refuse("fiat.execute"); }

  amlLookup(): Promise<AmlLookupResponse> { return this.refuse("aml.lookup"); }
}

let cached: BlockradarProvider | null = null;

/**
 * Returns the active provider.
 *
 * Until the integration phase ships `HttpProvider`, this always resolves to
 * `DisabledProvider` — even with credentials present — because making real
 * calls is explicitly out of scope here. The guard is the single line to change
 * when that phase starts.
 */
export function getProvider(): BlockradarProvider {
  if (cached) return cached;
  const config = readProviderConfig();
  cached = new DisabledProvider(config);
  return cached;
}

/** Test seam: forget the memoised provider. */
export function resetProvider(): void {
  cached = null;
}

/** Maps a provider failure to an operator-facing sentence. */
export function describeProviderError(error: unknown): string {
  if (error instanceof ProviderUnavailableError) {
    const status = error.status.replace(/_/g, " ");
    return `Blockradar ${status}: ${error.detail}.`;
  }
  if (error instanceof Error) return error.message;
  return "The provider request could not be completed.";
}
