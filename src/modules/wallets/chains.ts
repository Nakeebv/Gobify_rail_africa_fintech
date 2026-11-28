/**
 * Chains this build offers.
 *
 * Kept out of the server-action module because a `"use server"` file may only
 * export async functions. The list mirrors the capability registry rather than
 * a hand-maintained UI array; enabling a chain is one edit here plus a key.
 */
export const ENABLED_CHAINS = ["ethereum", "polygon", "base", "tron", "bsc"] as const;
export type EnabledChain = (typeof ENABLED_CHAINS)[number];

export function isEnabledChain(value: string): value is EnabledChain {
  return (ENABLED_CHAINS as readonly string[]).includes(value);
}

export const CHAIN_LABELS: Record<EnabledChain, string> = {
  ethereum: "Ethereum",
  polygon: "Polygon",
  base: "Base",
  tron: "Tron",
  bsc: "BNB Smart Chain",
};
