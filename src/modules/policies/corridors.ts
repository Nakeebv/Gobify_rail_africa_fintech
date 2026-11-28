/**
 * Payout corridor registry.
 *
 * A corridor exists only where a local settlement rail is configured. The
 * country-to-currency mapping is authoritative: a payout is validated against
 * the destination country, its currency and the chosen bank together, so a
 * GHS payout cannot be booked to a Nigerian account.
 *
 * Enabled flags default to off. They flip only when the provider approves and
 * configures the corridor, so marketing can describe a market without the
 * product pretending it is live.
 */
export type CorridorCode = "NG" | "GH" | "KE" | "UG" | "TZ" | "ZA";

export type Corridor = {
  countryCode: CorridorCode;
  country: string;
  currency: "NGN" | "GHS" | "KES" | "UGX" | "TZS" | "ZAR";
  currencyName: string;
  /** Blockradar documents NGN, GHS, KES, UGX, TZS and ZAR as payout currencies. */
  providerCurrency: string;
};

export const CORRIDORS: readonly Corridor[] = [
  { countryCode: "NG", country: "Nigeria", currency: "NGN", currencyName: "Nigerian naira", providerCurrency: "NGN" },
  { countryCode: "GH", country: "Ghana", currency: "GHS", currencyName: "Ghanaian cedi", providerCurrency: "GHS" },
  { countryCode: "KE", country: "Kenya", currency: "KES", currencyName: "Kenyan shilling", providerCurrency: "KES" },
  { countryCode: "UG", country: "Uganda", currency: "UGX", currencyName: "Ugandan shilling", providerCurrency: "UGX" },
  { countryCode: "TZ", country: "Tanzania", currency: "TZS", currencyName: "Tanzanian shilling", providerCurrency: "TZS" },
  { countryCode: "ZA", country: "South Africa", currency: "ZAR", currencyName: "South African rand", providerCurrency: "ZAR" },
] as const;

/** Country code to the only permitted payout currency. */
export const CURRENCY_BY_COUNTRY: Record<CorridorCode, Corridor["currency"]> = {
  NG: "NGN",
  GH: "GHS",
  KE: "KES",
  UG: "UGX",
  TZ: "TZS",
  ZA: "ZAR",
};

export function corridorFor(countryCode: string): Corridor | null {
  return CORRIDORS.find((c) => c.countryCode === countryCode) ?? null;
}

/**
 * Whether a corridor is switched on for this deployment.
 *
 * Requires both an explicit enable flag and a provider that is at least in
 * sandbox mode. Marketing copy never depends on this; the payout form does.
 */
export function isCorridorEnabled(countryCode: CorridorCode): boolean {
  const flag = process.env[`CORRIDOR_${countryCode}_ENABLED`];
  if (flag !== "true") return false;
  const mode = (process.env.BLOCKRADAR_MODE ?? "disabled").toLowerCase();
  return mode === "sandbox" || mode === "live";
}

export type CorridorStatus = Corridor & { enabled: boolean };

export function corridorStatuses(): CorridorStatus[] {
  return CORRIDORS.map((c) => ({ ...c, enabled: isCorridorEnabled(c.countryCode) }));
}

export type ValidationResult =
  | { ok: true; corridor: Corridor }
  | { ok: false; reason: string };

/**
 * Server-side validation of a payout destination.
 *
 * Everything the form submits is re-checked here: an unknown country, a
 * currency that does not belong to the country, or a disabled corridor is
 * refused regardless of what the browser sent.
 */
export function validatePayoutDestination(input: {
  countryCode: string;
  currency: string;
  bankCountry?: string;
}): ValidationResult {
  const corridor = corridorFor(input.countryCode);
  if (!corridor) return { ok: false, reason: `No payout corridor is configured for ${input.countryCode}.` };

  if (input.currency !== corridor.currency) {
    return {
      ok: false,
      reason: `${corridor.country} payouts must be in ${corridor.currency}, not ${input.currency}.`,
    };
  }

  if (input.bankCountry && input.bankCountry !== corridor.countryCode) {
    return {
      ok: false,
      reason: `A ${corridor.country} payout cannot be sent to a bank in ${input.bankCountry}.`,
    };
  }

  if (!isCorridorEnabled(corridor.countryCode)) {
    return { ok: false, reason: `The ${corridor.country} corridor is not enabled yet.` };
  }

  return { ok: true, corridor };
}
