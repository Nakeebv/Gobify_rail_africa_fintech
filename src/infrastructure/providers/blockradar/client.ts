/**
 * Blockradar API client.
 *
 * Server-only. The API key is read from the environment at request time and is
 * never serialised into a response, a bundle or a log line.
 *
 * Design notes:
 * - Keys are per master wallet, so every call resolves a key by chain slug
 *   rather than holding one global key.
 * - Only endpoints documented at docs.blockradar.co are implemented. Nothing
 *   here is guessed from a naming convention.
 * - A missing key is a configuration state, not a crash: `isConfigured`
 *   lets callers show "provider not connected" instead of a stack trace.
 * - 429 and 5xx are retried with jitter; 4xx are not, because they are our bug.
 */
import "server-only";

const BASE_URL = process.env.BLOCKRADAR_BASE_URL ?? "https://api.blockradar.co";
const TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 3;

export type ChainSlug = "ethereum" | "polygon" | "base" | "tron" | "bsc";

/** Chains this product actually uses. Extending this list requires a key too. */
export const ACTIVE_CHAINS: readonly ChainSlug[] = ["ethereum", "polygon", "base", "tron", "bsc"] as const;

export class BlockradarError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown,
    readonly endpoint: string,
  ) {
    super(message);
    this.name = "BlockradarError";
  }
}

export class BlockradarNotConfiguredError extends Error {
  constructor(readonly chain: string) {
    super(`Blockradar is not configured for ${chain}. Set BLOCKRADAR_API_KEY_${chain.toUpperCase()}.`);
    this.name = "BlockradarNotConfiguredError";
  }
}

function apiKeyFor(chain: ChainSlug): string {
  const key = process.env[`BLOCKRADAR_API_KEY_${chain.toUpperCase()}`];
  if (!key) throw new BlockradarNotConfiguredError(chain);
  return key;
}

export function isChainConfigured(chain: ChainSlug): boolean {
  return Boolean(process.env[`BLOCKRADAR_API_KEY_${chain.toUpperCase()}`]);
}

export function configuredChains(): ChainSlug[] {
  return ACTIVE_CHAINS.filter(isChainConfigured);
}

export function walletIdFor(chain: ChainSlug): string {
  const id = process.env[`BLOCKRADAR_WALLET_ID_${chain.toUpperCase()}`];
  if (!id) throw new BlockradarNotConfiguredError(chain);
  return id;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Low-level request. `chain` selects the key; `path` must start with /v1 or /v2
 * and is never built from user input without encoding.
 */
export async function blockradarRequest<T>(
  chain: ChainSlug,
  path: string,
  init: RequestInit & { query?: Record<string, string | number | undefined> } = {},
): Promise<T> {
  if (!path.startsWith("/v1/") && !path.startsWith("/v2/")) {
    throw new Error(`Refusing to call a non-versioned Blockradar path: ${path}`);
  }

  const key = apiKeyFor(chain);
  const url = new URL(path, BASE_URL);
  for (const [k, v] of Object.entries(init.query ?? {})) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        ...init,
        method: init.method ?? "GET",
        headers: {
          "x-api-key": key,
          "content-type": "application/json",
          accept: "application/json",
          ...(init.headers ?? {}),
        },
        signal: controller.signal,
        cache: "no-store",
      });

      const text = await response.text();
      const body: unknown = text ? safeJson(text) : null;

      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500;
        if (retryable && attempt < MAX_ATTEMPTS) {
          // Exponential backoff with jitter, so a retry storm cannot form.
          await sleep(300 * 2 ** (attempt - 1) + Math.random() * 200);
          continue;
        }
        throw new BlockradarError(
          `Blockradar ${response.status} on ${init.method ?? "GET"} ${url.pathname}`,
          response.status,
          body,
          url.pathname,
        );
      }

      return body as T;
    } catch (error) {
      lastError = error;
      if (error instanceof BlockradarError) throw error;
      if (attempt < MAX_ATTEMPTS) {
        await sleep(300 * 2 ** (attempt - 1) + Math.random() * 200);
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw new BlockradarError(
    `Blockradar request failed after ${MAX_ATTEMPTS} attempts: ${url.pathname}`,
    0,
    lastError instanceof Error ? lastError.message : String(lastError),
    url.pathname,
  );
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text.slice(0, 500);
  }
}

/* ------------------------------------------------------------ operations */

export type BlockradarEnvelope<T> = {
  status: boolean;
  message: string;
  data: T;
};

export type BlockchainDto = {
  id: string;
  slug: string;
  name: string;
  symbol: string;
  isEvmCompatible: boolean;
  isL2: boolean;
  tokenStandard: string | null;
  logoUrl: string;
  isActive: boolean;
};

export type AssetDto = {
  id: string;
  name: string;
  symbol: string;
  decimals: number;
  standard: string | null;
  network: "mainnet" | "testnet";
  logoUrl: string;
  isActive: boolean;
  address: string;
  blockchain: { id: string; slug: string; name: string; isEvmCompatible: boolean };
};

/** GET /v1/blockchains — no key needed per wallet, but the SDK requires one. */
export async function getBlockchains(chain: ChainSlug): Promise<BlockchainDto[]> {
  const res = await blockradarRequest<BlockradarEnvelope<BlockchainDto[]>>(chain, "/v1/blockchains");
  return res.data ?? [];
}

/** GET /v1/assets — filter by network so test mode cannot surface mainnet assets. */
export async function getAssets(
  chain: ChainSlug,
  network: "mainnet" | "testnet",
): Promise<AssetDto[]> {
  const res = await blockradarRequest<BlockradarEnvelope<AssetDto[]>>(chain, "/v1/assets", {
    query: { network },
  });
  return res.data ?? [];
}

/** GET /v1/wallets/{walletId}/assets — which assets this wallet actually holds. */
export async function getWalletAssets(chain: ChainSlug): Promise<AssetDto[]> {
  const res = await blockradarRequest<BlockradarEnvelope<AssetDto[]>>(
    chain,
    `/v1/wallets/${walletIdFor(chain)}/assets`,
  );
  return res.data ?? [];
}

/**
 * GET /v1/addresses/validate — the authoritative destination check.
 *
 * Replaces the regex table in the old `data.ts`, which accepted a wrong EVM
 * network because every EVM chain shared one pattern.
 */
export async function validateAddress(
  chain: ChainSlug,
  address: string,
): Promise<{ valid: boolean; blockchain: string | null }> {
  try {
    const res = await blockradarRequest<BlockradarEnvelope<{ valid: boolean; blockchain?: string }>>(
      chain,
      "/v1/addresses/validate",
      { query: { address } },
    );
    return { valid: Boolean(res.data?.valid), blockchain: res.data?.blockchain ?? null };
  } catch (error) {
    if (error instanceof BlockradarError && error.status === 400) {
      return { valid: false, blockchain: null };
    }
    throw error;
  }
}

export type CreateAddressDto = {
  id: string;
  address: string;
  blockchain: { slug: string };
};

/** POST /v1/wallets/{walletId}/addresses — a customer's dedicated address. */
export async function createDepositAddress(
  chain: ChainSlug,
  input: { label?: string; metadata?: Record<string, string>; disableAutoSweep?: boolean },
): Promise<CreateAddressDto> {
  const res = await blockradarRequest<BlockradarEnvelope<CreateAddressDto>>(
    chain,
    `/v1/wallets/${walletIdFor(chain)}/addresses`,
    { method: "POST", body: JSON.stringify({ ...input, enableIndexing: true }) },
  );
  return res.data;
}

export type BalanceDto = { asset: { symbol: string }; available: string; pending: string };

/** GET /v1/wallets/{walletId}/addresses/{addressId}/balances */
export async function getAddressBalances(chain: ChainSlug, addressId: string): Promise<BalanceDto[]> {
  const res = await blockradarRequest<BlockradarEnvelope<BalanceDto[]>>(
    chain,
    `/v1/wallets/${walletIdFor(chain)}/addresses/${addressId}/balances`,
  );
  return res.data ?? [];
}

/** GET /v1/aml/lookup — OFAC/FBI/Tether/Circle screening for one address. */
export async function amlLookup(
  chain: ChainSlug,
  address: string,
): Promise<{ flagged: boolean; raw: unknown }> {
  const res = await blockradarRequest<BlockradarEnvelope<Record<string, unknown>>>(
    chain,
    "/v1/aml/lookup",
    { query: { address } },
  );
  const raw = res.data ?? {};
  const flagged =
    raw.isFlagged === true ||
    raw.flagged === true ||
    (Array.isArray(raw.hits) && raw.hits.length > 0);
  return { flagged, raw };
}
