/**
 * Password and PIN hashing.
 *
 * Uses Node's built-in scrypt — no native module, no external dependency, and
 * a memory-hard KDF rather than a bare SHA. Parameters are stored with the
 * digest so they can be raised later without invalidating existing hashes.
 *
 * Format: scrypt$<N>$<r>$<p>$<saltBase64>$<hashBase64>
 */
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
) => Promise<Buffer>;

const PARAMS = { N: 16384, r: 8, p: 1 } as const;
const KEY_LEN = 64;

export async function hashSecret(plain: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(plain.normalize("NFKC"), salt, KEY_LEN);
  return [
    "scrypt",
    PARAMS.N,
    PARAMS.r,
    PARAMS.p,
    salt.toString("base64"),
    hash.toString("base64"),
  ].join("$");
}

export async function verifySecret(plain: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");
  if (expected.length === 0) return false;

  const actual = await scrypt(plain.normalize("NFKC"), salt, expected.length);
  // Lengths are equal by construction, but timingSafeEqual throws if they differ.
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

/**
 * A transaction PIN is low-entropy by nature (4 digits). Hashing is still
 * correct, but it must never be the only control — pair it with a rate limit
 * and an authenticated session.
 */
export function isWellFormedPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}
