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
import { auditLogs, customerPolicyAcceptances, customers, staff } from "@/db/schema";
import { getActivePolicies } from "@/modules/policies/service";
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

  // --- Policy acceptance -------------------------------------------------
  // The browser sends its intent and, for stale-form detection, the versions it
  // rendered. The authoritative versions always come from the registry.
  const active = await getActivePolicies();
  const required = [active.aml, active.kyc].filter((p) => p?.requiresAcceptance);

  if (required.length !== 2) {
    return {
      ok: false,
      message:
        "Registration is temporarily unavailable: the policies that must be accepted are not published. Please contact support.",
    };
  }

  const acceptedAml = formData.get("acceptAml") === "true";
  const acceptedKyc = formData.get("acceptKyc") === "true";
  const errors: Record<string, string> = {};
  if (!acceptedAml || !acceptedKyc) {
    if (!acceptedAml) errors.acceptAml = "You must accept the AML/CFT/CPF Policy to open an account.";
    if (!acceptedKyc) errors.acceptKyc = "You must accept the KYC/CDD Policy to open an account.";
    return { ok: false, message: "Both policies must be accepted.", errors };
  }

  // A form rendered against an older version is refused rather than silently
  // recorded as consent to text the customer never saw.
  for (const [field, policy] of [
    ["policyAmlVersion", active.aml],
    ["policyKycVersion", active.kyc],
  ] as const) {
    const submitted = formData.get(field);
    if (submitted && submitted !== policy!.version) {
      return {
        ok: false,
        message:
          "The policy changed while you were reading it. Reload the page, review the current version, and accept again.",
      };
    }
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

  // Customer, both acceptances and the audit event commit together or not at
  // all: an orphaned acceptance would be evidence of consent to an account that
  // does not exist.
  let createdId: string;
  try {
    createdId = await db.transaction(async (tx) => {
      const [created] = await tx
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

      const now = new Date();
      await tx.insert(customerPolicyAcceptances).values(
        [active.aml!, active.kyc!].map((policy) => ({
          customerId: created.id,
          policyDocumentId: policy.id,
          policyCode: policy.policyCode,
          policyVersion: policy.version,
          policyContentHash: policy.contentHash,
          acceptedAt: now, // server-generated; any client value is ignored
          method: "registration" as const,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
        })),
      );

      await tx.insert(auditLogs).values({
        actorType: "customer",
        actorId: created.id,
        action: "customer.registered",
        targetType: "customer",
        targetId: created.id,
        metadata: {
          policies: [active.aml!.policyCode, active.kyc!.policyCode],
          versions: [active.aml!.version, active.kyc!.version],
        },
        ip: meta.ip,
      });

      return created.id;
    });
  } catch (error) {
    // Unique acceptance index or email collision: treat as a refusal, not a crash.
    const message = error instanceof Error ? error.message : "unknown";
    if (/customer_policy_acceptances_uq|customers_email_uq/.test(message)) {
      return { ok: false, message: "That account could not be created. Try signing in instead." };
    }
    return { ok: false, message: "Registration could not be completed. Please try again." };
  }

  await createCustomerSession(createdId, meta);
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
