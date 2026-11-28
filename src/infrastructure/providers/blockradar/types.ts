/**
 * Blockradar API types.
 *
 * Every field here is taken from the official documentation at
 * docs.blockradar.co (API reference pages and the embedded OpenAPI blocks).
 * Nothing is inferred from naming conventions.
 *
 * Where the documentation shows a partial response, the unseen fields are
 * omitted rather than invented, and the type is marked accordingly. A missing
 * field is a signal to check the docs again, not a licence to guess.
 */

export type BlockchainSlug = string;

/* --------------------------------------------------------------- common */

export type Envelope<T> = {
  status: boolean;
  message: string;
  data: T;
};

export type ProviderEnvironment = "mainnet" | "testnet";

/* ---------------------------------------------------------- blockchains */

/** GET /v1/blockchains — verified fields. */
export type BlockchainDto = {
  id: string;
  slug: BlockchainSlug;
  name: string;
  symbol: string;
  isEvmCompatible: boolean;
  isL2: boolean;
  tokenStandard: string | null;
  logoUrl: string;
  isActive: boolean;
};

/* --------------------------------------------------------------- assets */

/** GET /v1/assets — verified fields, including the nested blockchain. */
export type AssetDto = {
  id: string;
  name: string;
  symbol: string;
  decimals: number;
  standard: string | null;
  network: ProviderEnvironment;
  logoUrl: string;
  isActive: boolean;
  /** Contract address. Empty/native for a chain's own coin. */
  address: string;
  blockchain: {
    id: string;
    slug: BlockchainSlug;
    name: string;
    isEvmCompatible: boolean;
  };
};

/* ------------------------------------------------------------ addresses */

/** POST /v1/wallets/{walletId}/addresses — verified request fields. */
export type CreateAddressRequest = {
  label?: string;
  metadata?: Record<string, string>;
  /** Keep deposits at the child address instead of sweeping to master. */
  disableAutoSweep?: boolean;
  enableGaslessWithdraw?: boolean;
  enableIndexing?: boolean;
};

/** Shape documented for an address resource. */
export type AddressDto = {
  id: string;
  address: string;
  name: string | null;
  isActive: boolean;
  type: string;
  derivationPath?: string;
  metadata: Record<string, unknown> | null;
  configurations?: {
    aml?: { status: string; message: string };
    stellar?: {
      activated: boolean;
      trustlines: string[];
      activationTxHash: string;
    };
  };
};

/** GET /v1/addresses/validate — verified request/response. */
export type ValidateAddressResponse = {
  valid: boolean;
  blockchain?: BlockchainSlug;
};

/** GET /v1/wallets/{walletId}/addresses/{addressId}/balances */
export type BalanceDto = {
  asset: { symbol: string };
  available: string;
  pending: string;
};

/* --------------------------------------------------------- transactions */

/** Fields seen in documented webhook payloads and transaction responses. */
export type TransactionDto = {
  id: string;
  reference: string;
  senderAddress?: string;
  recipientAddress?: string;
  amount: string;
  amountPaid?: string;
  fee?: string | null;
  currency?: string;
  hash?: string;
  confirmations: number;
  confirmed: boolean;
  status: string;
  type: string;
  note?: string | null;
  network: ProviderEnvironment;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  amlScreening?: { provider: string; status: string; message: string };
  asset?: { id: string; name: string; symbol: string; decimals: number };
  address?: { id: string; address: string; metadata?: Record<string, unknown> | null };
};

/* ----------------------------------------------------------- withdrawals */

/** POST /v1/wallets/{walletId}/withdraw — verified request fields. */
export type WithdrawRequest = {
  assetId: string;
  address: string;
  amount: string;
  reference?: string;
  note?: string;
  metadata?: Record<string, unknown>;
  recipientRouting?: { type: "memo_id" | "memo_text" | "none"; value?: string };
};

export type WithdrawBatchRequest = {
  assets: Array<{
    id: string;
    amount: string;
    address: string;
    reference?: string;
    note?: string;
    metadata?: Record<string, unknown>;
  }>;
};

/** POST .../withdraw/network-fee — documented request; response shape not fully shown. */
export type NetworkFeeRequest = {
  assetId: string;
  address: string;
  amount: string;
};

export type NetworkFeeResponse = {
  /** Documented conceptually; exact property names are not shown in the docs. */
  [key: string]: unknown;
};

/* ---------------------------------------------------------- fiat payout */

/** GET /v2/wallets/{id}/withdraw/fiat/assets */
export type FiatWithdrawAssetDto = {
  id: string;
  symbol?: string;
  name?: string;
};

/** GET /v2/wallets/{id}/withdraw/fiat/rates — verified response fields. */
export type FiatRateResponse = {
  rate: string;
  amount: string;
  debitAmount: string;
  unlocked: boolean;
  sessionId: string;
  sessionExpiresAt: string;
  limits?: FiatLimit;
};

export type FiatLimit = {
  minAmount: string | null;
  maxAmount: string | null;
  currency: string;
  amountSide: "source" | "target";
};

/** GET /v2/wallets/{id}/withdraw/fiat/payment-methods — verified fields. */
export type PaymentMethodDto = {
  id: string;
  supportsPaymentMethodResolution: boolean;
  type: string;
  country: string;
  fiatCurrency: string;
  paymentMethodCategory: string;
  paymentMethodType: string;
  processingSeconds: number;
  fee: string;
  feeCurrency: string;
  requirementsRef: string;
  limits?: FiatLimit;
};

/** JSON Schema describing the beneficiary fields a corridor needs. */
export type PaymentMethodRequirement = {
  schema: Record<string, unknown>;
  metadata: unknown;
  resolution?: {
    trigger: string;
    method: string;
    url: string;
    body?: Record<string, unknown>;
  };
};

export type PaymentMethodsResponse = {
  paymentMethods: PaymentMethodDto[];
  requirements: Record<string, PaymentMethodRequirement>;
};

/** POST .../withdraw/fiat/payment-method/resolve */
export type ResolvePaymentMethodRequest = {
  sessionId: string;
  paymentMethod: string;
  paymentMethodData?: Record<string, unknown>;
};

/** POST .../withdraw/fiat/quote and /execute — shared envelope, partial shape. */
export type FiatQuoteResponse = {
  rate?: string;
  amount?: string;
  debitAmount?: string;
  fee?: string;
  feeCurrency?: string;
  expiresAt?: string;
  [key: string]: unknown;
};

export type FiatExecuteRequest = {
  sessionId: string;
  paymentMethod: string;
  paymentMethodData: Record<string, unknown>;
};

export type FiatExecuteResponse = {
  id: string;
  /** Observed as "PROCESSING" in the documented sample. */
  status: string;
  /** Observed as "SUCCESS" in the documented sample. */
  processingStatus?: string;
};

/* ------------------------------------------------------------------ AML */

/** GET /v1/aml/lookup — response fields are not fully enumerated in the docs. */
export type AmlLookupResponse = {
  [key: string]: unknown;
};

/* -------------------------------------------------------------- webhook */

/** Envelope documented for every delivery. */
export type WebhookEnvelope = {
  event: string;
  data: Record<string, unknown>;
};
