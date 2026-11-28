/**
 * Exact decimal arithmetic for money.
 *
 * Every amount in this system is a decimal string. Converting to `number` at any
 * point introduces binary floating-point error: 0.1 + 0.2 !== 0.3, and a ledger
 * that is "almost balanced" is a broken ledger.
 *
 * This module keeps values as scaled BigInt. The internal scale is 18 decimal
 * places, matching the largest precision we store (numeric(38,18)); fiat values
 * simply carry zeros. Division truncates toward zero and states so explicitly —
 * there is no implicit rounding anywhere.
 *
 * No dependency: BigInt is exact by construction.
 */

/** Internal fixed-point scale: 18 decimal places. */
export const SCALE = 18;

const SCALE_FACTOR = 10n ** BigInt(SCALE);

export type Decimal = {
  /** Value × 10^18, exactly. */
  readonly units: bigint;
};

export class DecimalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DecimalError";
  }
}

/** Parses a decimal string (`-12.345`, `0`, `.5`) into scaled units. */
export function dec(value: string | number | bigint): Decimal {
  if (typeof value === "bigint") return { units: value * SCALE_FACTOR };
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new DecimalError(`Not a finite number: ${value}`);
    // Route through the string form so the binary value is not trusted.
    return dec(value.toString());
  }

  const raw = value.trim();
  if (raw === "") throw new DecimalError("Empty decimal string");

  const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(raw);
  if (!match) throw new DecimalError(`Invalid decimal: ${value}`);

  const [, sign, whole = "", fraction = ""] = match;
  if (whole === "" && fraction === "") throw new DecimalError(`Invalid decimal: ${value}`);
  if (fraction.length > SCALE) {
    throw new DecimalError(
      `Too many decimal places for ${value}: max ${SCALE}, got ${fraction.length}`,
    );
  }

  const digits = `${whole || "0"}${fraction.padEnd(SCALE, "0")}`;
  const magnitude = BigInt(digits);
  return { units: sign === "-" ? -magnitude : magnitude };
}

export const zero = (): Decimal => ({ units: 0n });

export const add = (a: Decimal, b: Decimal): Decimal => ({ units: a.units + b.units });
export const sub = (a: Decimal, b: Decimal): Decimal => ({ units: a.units - b.units });

/** Exact multiply, truncated to the internal scale. */
export function mul(a: Decimal, b: Decimal): Decimal {
  return { units: (a.units * b.units) / SCALE_FACTOR };
}

/**
 * Division, truncated toward zero.
 *
 * Truncation is deliberate and visible: the caller decides whether a remainder
 * matters instead of inheriting a silent rounding policy.
 */
export function div(a: Decimal, b: Decimal): Decimal {
  if (b.units === 0n) throw new DecimalError("Division by zero");
  return { units: (a.units * SCALE_FACTOR) / b.units };
}

export const neg = (a: Decimal): Decimal => ({ units: -a.units });
export const abs = (a: Decimal): Decimal => ({ units: a.units < 0n ? -a.units : a.units });

export function cmp(a: Decimal, b: Decimal): -1 | 0 | 1 {
  if (a.units === b.units) return 0;
  return a.units < b.units ? -1 : 1;
}

export const eq = (a: Decimal, b: Decimal): boolean => a.units === b.units;
export const gt = (a: Decimal, b: Decimal): boolean => a.units > b.units;
export const gte = (a: Decimal, b: Decimal): boolean => a.units >= b.units;
export const lt = (a: Decimal, b: Decimal): boolean => a.units < b.units;
export const lte = (a: Decimal, b: Decimal): boolean => a.units <= b.units;
export const isZero = (a: Decimal): boolean => a.units === 0n;
export const isNegative = (a: Decimal): boolean => a.units < 0n;
export const isPositive = (a: Decimal): boolean => a.units > 0n;

/** Sums a list exactly. */
export const sum = (values: Decimal[]): Decimal =>
  values.reduce<Decimal>((acc, v) => add(acc, v), zero());

/**
 * Formats to a fixed number of decimal places, rounding half away from zero.
 *
 * Used for display and for writing to a `numeric(p,s)` column; internal values
 * keep full precision.
 */
export function toFixed(value: Decimal, places: number): string {
  if (places < 0 || places > SCALE) throw new DecimalError(`Unsupported places: ${places}`);

  const negative = value.units < 0n;
  const magnitude = negative ? -value.units : value.units;

  const factor = 10n ** BigInt(SCALE - places);
  // Round half away from zero.
  const quotient = (magnitude + factor / 2n) / factor;

  const asString = quotient.toString().padStart(places + 1, "0");
  const whole = asString.slice(0, asString.length - places) || "0";
  const fraction = places > 0 ? `.${asString.slice(asString.length - places)}` : "";

  return `${negative && quotient !== 0n ? "-" : ""}${whole}${fraction}`;
}

/** Canonical string form at the internal scale, trailing zeros removed. */
export function toString(value: Decimal): string {
  const negative = value.units < 0n;
  const magnitude = (negative ? -value.units : value.units).toString().padStart(SCALE + 1, "0");
  const whole = magnitude.slice(0, magnitude.length - SCALE);
  const fraction = magnitude.slice(magnitude.length - SCALE).replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

/** True when the value has no precision beyond `places` decimals. */
export function fitsPlaces(value: Decimal, places: number): boolean {
  const factor = 10n ** BigInt(SCALE - places);
  return value.units % factor === 0n;
}

/** Converts to a JS number for display only. Never use the result in arithmetic. */
export function toNumberForDisplay(value: Decimal): number {
  return Number(toFixed(value, 8));
}
