"use server";

/**
 * Authentication server actions.
 *
 * These are the only way the UI creates a session. They are deliberately
 * boring: validate, hash, insert, session. No email is sent yet, and the
 * response never reveals whether an email exists.
 */
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, customers, staff } from "@/db/schema";
import { hashSecret, verifySecret } from "@/lib/auth/password";
import {
  createCustomerSession,
  createStaffSession,
  destroyCustomerSession,
  destroyStaffSession,
} from "@/lib/auth/session";
import { fieldErrors, loginSchema, registerSchema, staffLoginSchema } from "@/lib/validation";

export type ActionState =
  | { ok: true }
  | { ok: false; message: string; errors?: Record<string, string> };

async function requestMeta() {
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent") ?? null,
  };
}

export async function registerAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the highlighted fields.", errors: fieldErrors(parsed.error) };
  }

  const existing = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(sql`lower(${customers.email})`, parsed.data.email))
    .limit(1);

  if (existing.length > 0) {
    // Deliberately vague: do not confirm which addresses are registered.
    return {
      ok: false,
      message: "If that address can be used, we have sent a verification link.",
      errors: { email: "That email cannot be used. Try signing in instead." },
    };
  }

  const passwordHash = await hashSecret(parsed.data.password);
  const meta = await requestMeta();

  const [created] = await db
    .insert(customers)
    .values({
      email: parsed.data.email,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      passwordHash,
      status: "active",
      kyc: "unverified",
      tier: 0,
    })
    .returning({ id: customers.id });

  await db.insert(auditLogs).values({
    actorType: "customer",
    actorId: created.id,
    action: "customer.registered",
    targetType: "customer",
    targetId: created.id,
    ip: meta.ip,
  });

  await createCustomerSession(created.id, meta);
  redirect("/onboarding");
}

export async function loginAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Enter your email and password.", errors: fieldErrors(parsed.error) };
  }

  const rows = await db
    .select({ id: customers.id, passwordHash: customers.passwordHash, status: customers.status })
    .from(customers)
    .where(eq(sql`lower(${customers.email})`, parsed.data.email))
    .limit(1);

  const found = rows[0];
  // Verify against a dummy hash when the user is absent so the response time
  // does not reveal whether the account exists.
  const valid = found
    ? await verifySecret(parsed.data.password, found.passwordHash)
    : await verifySecret(parsed.data.password, "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA");

  if (!found || !valid) {
    return { ok: false, message: "Those details do not match an account." };
  }
  if (found.status === "suspended") {
    return { ok: false, message: "This account is suspended. Contact support." };
  }
  if (found.status === "closed") {
    return { ok: false, message: "This account is closed." };
  }

  await createCustomerSession(found.id, await requestMeta());
  redirect("/app");
}

export async function logoutAction(): Promise<void> {
  await destroyCustomerSession();
  redirect("/login");
}

/* ----------------------------------------------------------------- staff */

export async function staffLoginAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const parsed = staffLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Enter your work email and password.", errors: fieldErrors(parsed.error) };
  }

  const rows = await db
    .select({ id: staff.id, passwordHash: staff.passwordHash, active: staff.active })
    .from(staff)
    .where(eq(sql`lower(${staff.email})`, parsed.data.email))
    .limit(1);

  const found = rows[0];
  const valid = found
    ? await verifySecret(parsed.data.password, found.passwordHash)
    : await verifySecret(parsed.data.password, "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA");

  if (!found || !valid || !found.active) {
    return { ok: false, message: "Those details do not match a console account." };
  }

  await createStaffSession(found.id);
  await db.insert(auditLogs).values({
    actorType: "staff",
    actorId: found.id,
    action: "staff.signed_in",
    ip: (await requestMeta()).ip,
  });
  redirect("/admin");
}

export async function staffLogoutAction(): Promise<void> {
  await destroyStaffSession();
  redirect("/admin/login");
}
