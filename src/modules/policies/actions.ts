"use server";

/**
 * Policy acceptance for an existing customer.
 *
 * Used when a new active version is published, and to bring accounts created
 * before the registry existed into line. It records consent to the version that
 * is active *now*, resolved server-side; a stale form is refused.
 */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, customerPolicyAcceptances } from "@/db/schema";
import { getCurrentCustomer } from "@/lib/auth/session";
import { getActivePolicies } from "@/modules/policies/service";

export type AcceptResult = { ok: true } | { ok: false; message: string; errors?: Record<string, string> };

export async function acceptPoliciesAction(_prev: AcceptResult | null, formData: FormData): Promise<AcceptResult> {
  const customer = await getCurrentCustomer();
  if (!customer) return { ok: false, message: "Your session has expired. Sign in again." };

  const active = await getActivePolicies();
  if (!active.aml || !active.kyc) {
    return { ok: false, message: "The policies are not currently published. Please contact support." };
  }

  const acceptAml = formData.get("acceptAml") === "true";
  const acceptKyc = formData.get("acceptKyc") === "true";
  if (!acceptAml || !acceptKyc) {
    const errors: Record<string, string> = {};
    if (!acceptAml) errors.acceptAml = "Accept the AML/CFT/CPF Policy to continue.";
    if (!acceptKyc) errors.acceptKyc = "Accept the KYC/CDD Policy to continue.";
    return { ok: false, message: "Both policies must be accepted.", errors };
  }

  for (const [field, policy] of [
    ["policyAmlVersion", active.aml],
    ["policyKycVersion", active.kyc],
  ] as const) {
    const submitted = formData.get(field);
    if (submitted && submitted !== policy.version) {
      return {
        ok: false,
        message: "The policy changed while you were reading it. Reload and review the current version.",
      };
    }
  }

  const h = await headers();
  const meta = {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent") ?? null,
  };

  const now = new Date();
  await db.transaction(async (tx) => {
    for (const policy of [active.aml!, active.kyc!]) {
      // Existing acceptance of this exact version is left untouched; a new
      // version produces a new row rather than overwriting history.
      const existing = await tx
        .select({ id: customerPolicyAcceptances.id })
        .from(customerPolicyAcceptances)
        .where(
          and(
            eq(customerPolicyAcceptances.customerId, customer.id),
            eq(customerPolicyAcceptances.policyDocumentId, policy.id),
          ),
        )
        .limit(1);

      if (existing[0]) continue;

      await tx.insert(customerPolicyAcceptances).values({
        customerId: customer.id,
        policyDocumentId: policy.id,
        policyCode: policy.policyCode,
        policyVersion: policy.version,
        policyContentHash: policy.contentHash,
        acceptedAt: now,
        method: "reacceptance",
        ipAddress: meta.ip,
        userAgent: meta.userAgent,
      });
    }

    await tx.insert(auditLogs).values({
      actorType: "customer",
      actorId: customer.id,
      action: "customer.policies_accepted",
      targetType: "customer",
      targetId: customer.id,
      metadata: {
        aml: `${active.aml!.policyCode} v${active.aml!.version}`,
        kyc: `${active.kyc!.policyCode} v${active.kyc!.version}`,
      },
      ip: meta.ip,
    });
  });

  revalidatePath("/app");
  revalidatePath("/app/compliance");
  return { ok: true };
}
