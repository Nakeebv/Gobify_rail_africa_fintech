/**
 * Database-backed sessions.
 *
 * The cookie carries a random 32-byte token. Only its SHA-256 is stored, so a
 * database leak does not yield usable sessions. Revocation is a row update,
 * which gives us "log out other devices" for free.
 *
 * Server-only: importing this from a client component fails the build.
 */
import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt, isNull, ne } from "drizzle-orm";
import { db } from "@/db";
import { customers, sessions, staff, staffSessions } from "@/db/schema";

export const CUSTOMER_COOKIE = "globify_session";
export const STAFF_COOKIE = "globify_staff";
const CUSTOMER_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const STAFF_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours — shorter for console access

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");

function cookieOptions(maxAgeMs: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(maxAgeMs / 1000),
  };
}

/* -------------------------------------------------------------- customer */

export async function createCustomerSession(
  customerId: string,
  meta: { ip?: string | null; userAgent?: string | null } = {},
): Promise<void> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + CUSTOMER_TTL_MS);

  await db.insert(sessions).values({
    customerId,
    tokenHash: sha256(token),
    ip: meta.ip ?? null,
    userAgent: meta.userAgent ?? null,
    expiresAt,
  });

  const jar = await cookies();
  jar.set(CUSTOMER_COOKIE, token, cookieOptions(CUSTOMER_TTL_MS));
}

export type CurrentCustomer = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: "active" | "suspended" | "closed";
  kyc: "unverified" | "pending" | "verified" | "rejected";
  tier: number;
  hasPin: boolean;
  sessionToken: string;
};

export async function getCurrentCustomer(): Promise<CurrentCustomer | null> {
  const jar = await cookies();
  const token = jar.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;

  // One query: session row joined to its customer, with the checks that make
  // the session valid expressed in SQL rather than in scattered ifs.
  const rows = await db
    .select({
      id: customers.id,
      email: customers.email,
      firstName: customers.firstName,
      lastName: customers.lastName,
      status: customers.status,
      kyc: customers.kyc,
      tier: customers.tier,
      pinHash: customers.pinHash,
    })
    .from(sessions)
    .innerJoin(customers, eq(customers.id, sessions.customerId))
    .where(
      and(
        eq(sessions.tokenHash, sha256(token)),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date()),
        ne(customers.status, "closed"),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    status: row.status,
    kyc: row.kyc,
    tier: row.tier,
    hasPin: Boolean(row.pinHash),
    sessionToken: token,
  };
}

export async function destroyCustomerSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(CUSTOMER_COOKIE)?.value;
  if (token) {
    await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.tokenHash, sha256(token)));
  }
  jar.delete(CUSTOMER_COOKIE);
}

/** Ends every session for a customer except the one making the request. */
export async function revokeOtherCustomerSessions(customerId: string, keepToken?: string): Promise<number> {
  const base = and(eq(sessions.customerId, customerId), isNull(sessions.revokedAt));
  const where = keepToken ? and(base, ne(sessions.tokenHash, sha256(keepToken))) : base;
  const result = await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(where)
    .returning({ id: sessions.id });
  return result.length;
}

/* ----------------------------------------------------------------- staff */

export async function createStaffSession(staffId: string): Promise<void> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + STAFF_TTL_MS);
  await db.insert(staffSessions).values({ staffId, tokenHash: sha256(token), expiresAt });
  const jar = await cookies();
  jar.set(STAFF_COOKIE, token, cookieOptions(STAFF_TTL_MS));
}

export type CurrentStaff = {
  id: string;
  email: string;
  name: string;
  role: "owner" | "operations" | "compliance" | "support";
};

export async function getCurrentStaff(): Promise<CurrentStaff | null> {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE)?.value;
  if (!token) return null;

  const rows = await db
    .select({
      id: staff.id,
      email: staff.email,
      name: staff.name,
      role: staff.role,
    })
    .from(staffSessions)
    .innerJoin(staff, eq(staff.id, staffSessions.staffId))
    .where(
      and(
        eq(staffSessions.tokenHash, sha256(token)),
        isNull(staffSessions.revokedAt),
        gt(staffSessions.expiresAt, new Date()),
        eq(staff.active, true),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

export async function destroyStaffSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE)?.value;
  if (token) {
    await db.update(staffSessions).set({ revokedAt: new Date() }).where(eq(staffSessions.tokenHash, sha256(token)));
  }
  jar.delete(STAFF_COOKIE);
}
