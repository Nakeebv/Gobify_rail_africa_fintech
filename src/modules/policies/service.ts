/**
 * Policy registry and acceptance service.
 *
 * The registry is the source of truth for what a customer must accept. The
 * browser may express consent, but it never dictates which version is current:
 * that is always resolved here, from the database.
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { customerPolicyAcceptances, policyDocuments } from "@/db/schema";

export type PolicyType = "aml" | "kyc";

export type ActivePolicy = {
  id: string;
  policyCode: string;
  type: PolicyType;
  title: string;
  version: string;
  contentPath: string;
  contentHash: string;
  status: "draft" | "published" | "retired";
  legalReview: "pending" | "approved";
  requiresAcceptance: boolean;
  effectiveAt: Date | null;
  publishedAt: Date | null;
  lastReviewedAt: Date | null;
};

const SELECT = {
  id: policyDocuments.id,
  policyCode: policyDocuments.policyCode,
  type: policyDocuments.type,
  title: policyDocuments.title,
  version: policyDocuments.version,
  contentPath: policyDocuments.contentPath,
  contentHash: policyDocuments.contentHash,
  status: policyDocuments.status,
  legalReview: policyDocuments.legalReview,
  requiresAcceptance: policyDocuments.requiresAcceptance,
  effectiveAt: policyDocuments.effectiveAt,
  publishedAt: policyDocuments.publishedAt,
  lastReviewedAt: policyDocuments.lastReviewedAt,
};

/**
 * The version currently required for acceptance.
 *
 * Only a published, active, acceptance-requiring row qualifies. A draft can
 * never be required, which is what stops a half-approved text being presented
 * as if it were in force.
 */
export async function getActivePolicy(type: PolicyType): Promise<ActivePolicy | null> {
  const rows = await db
    .select(SELECT)
    .from(policyDocuments)
    .where(
      and(
        eq(policyDocuments.type, type),
        eq(policyDocuments.isActive, true),
        eq(policyDocuments.status, "published"),
        eq(policyDocuments.requiresAcceptance, true),
      ),
    )
    .limit(1);

  return (rows[0] as ActivePolicy | undefined) ?? null;
}

export async function getActivePolicies(): Promise<{ aml: ActivePolicy | null; kyc: ActivePolicy | null }> {
  const [aml, kyc] = await Promise.all([getActivePolicy("aml"), getActivePolicy("kyc")]);
  return { aml, kyc };
}

/** Every version of a policy code, newest first, for history and admin views. */
export async function listPolicyVersions(type: PolicyType) {
  return db
    .select(SELECT)
    .from(policyDocuments)
    .where(eq(policyDocuments.type, type))
    .orderBy(policyDocuments.publishedAt);
}

export type AcceptanceStatus = {
  policy: ActivePolicy | null;
  accepted: boolean;
  acceptedVersion: string | null;
  acceptedAt: Date | null;
  acceptedHash: string | null;
};

/** Whether a customer has accepted the currently active version of one policy. */
export async function acceptanceFor(customerId: string, type: PolicyType): Promise<AcceptanceStatus> {
  const policy = await getActivePolicy(type);
  if (!policy) return { policy: null, accepted: false, acceptedVersion: null, acceptedAt: null, acceptedHash: null };

  const rows = await db
    .select({
      version: customerPolicyAcceptances.policyVersion,
      hash: customerPolicyAcceptances.policyContentHash,
      at: customerPolicyAcceptances.acceptedAt,
    })
    .from(customerPolicyAcceptances)
    .where(
      and(
        eq(customerPolicyAcceptances.customerId, customerId),
        eq(customerPolicyAcceptances.policyDocumentId, policy.id),
      ),
    )
    .limit(1);

  const row = rows[0];
  return {
    policy,
    accepted: Boolean(row),
    acceptedVersion: row?.version ?? null,
    acceptedAt: row?.at ?? null,
    acceptedHash: row?.hash ?? null,
  };
}

export async function acceptanceStatus(customerId: string) {
  const [aml, kyc] = await Promise.all([
    acceptanceFor(customerId, "aml"),
    acceptanceFor(customerId, "kyc"),
  ]);
  const required = [aml, kyc].filter((s) => s.policy?.requiresAcceptance);
  const satisfied = required.every((s) => s.accepted);
  return { aml, kyc, satisfied, missing: required.filter((s) => !s.accepted).map((s) => s.policy!.type) };
}

/**
 * Every acceptance a customer has on record, with the policy it bound to.
 * Used by the customer compliance page and the admin view.
 */
export async function listAcceptances(customerId: string) {
  return db
    .select({
      id: customerPolicyAcceptances.id,
      policyCode: customerPolicyAcceptances.policyCode,
      policyVersion: customerPolicyAcceptances.policyVersion,
      contentHash: customerPolicyAcceptances.policyContentHash,
      acceptedAt: customerPolicyAcceptances.acceptedAt,
      method: customerPolicyAcceptances.method,
      title: policyDocuments.title,
      type: policyDocuments.type,
      contentPath: policyDocuments.contentPath,
    })
    .from(customerPolicyAcceptances)
    .innerJoin(policyDocuments, eq(policyDocuments.id, customerPolicyAcceptances.policyDocumentId))
    .where(eq(customerPolicyAcceptances.customerId, customerId))
    .orderBy(customerPolicyAcceptances.acceptedAt);
}

/** Reads a canonical policy document from disk, for rendering. */
export async function readPolicyContent(contentPath: string): Promise<string | null> {
  const { readFile } = await import("node:fs/promises");
  const { join, normalize } = await import("node:path");

  // Refuse any path that escapes the repository's compliance directory.
  const root = join(process.cwd(), "docs", "compliance");
  const resolved = normalize(join(process.cwd(), contentPath));
  if (!resolved.startsWith(root)) return null;

  try {
    return await readFile(resolved, "utf8");
  } catch {
    return null;
  }
}
