import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Badge, Notice } from "@/components/ui";
import { PolicyDocument } from "@/modules/policies/markdown";
import { getActivePolicy, readPolicyContent, type PolicyType } from "@/modules/policies/service";
import { PrintButton } from "@/components/policy/PrintButton";

const META: Record<PolicyType, { otherHref: string; otherLabel: string }> = {
  aml: { otherHref: "/legal/kyc-policy", otherLabel: "KYC and Customer Due Diligence Policy" },
  kyc: { otherHref: "/legal/aml-policy", otherLabel: "AML, CFT and CPF Policy" },
};

function fmt(date: Date | null): string {
  if (!date) return "Not assigned";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/**
 * Renders a canonical policy document from the registry.
 *
 * The page reads the active registered version and never hardcodes a version
 * number, so what a customer reads and accepts is always the published file.
 * The draft status is stated plainly: this is required, not optional.
 */
export async function PolicyPage({ type }: { type: PolicyType }) {
  const policy = await getActivePolicy(type);
  if (!policy) notFound();

  const content = await readPolicyContent(policy.contentPath);
  if (content === null) notFound();

  const meta = META[type];

  const rows: Array<[string, ReactNode]> = [
    ["Document reference", <span key="ref" className="font-mono">{policy.policyCode}</span>],
    ["Version", policy.version],
    ["Status", <Badge key="status" tone={policy.status === "published" ? "info" : "warn"}>{policy.status}</Badge>],
    [
      "Legal review",
      <Badge key="legal" tone={policy.legalReview === "approved" ? "success" : "warn"}>
        {policy.legalReview === "approved" ? "Approved" : "Pending"}
      </Badge>,
    ],
    ["Effective date", policy.effectiveAt ? fmt(policy.effectiveAt) : "Not yet assigned"],
    ["Published", fmt(policy.publishedAt)],
    ["Last reviewed", policy.lastReviewedAt ? fmt(policy.lastReviewedAt) : "Initial draft — not yet reviewed"],
    ["Document hash", <span key="hash" className="break-all font-mono text-[12px]">{policy.contentHash}</span>],
  ];

  return (
    <div className="wrap max-w-4xl py-14 sm:py-20">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-6">
        <div className="min-w-0">
          <p className="text-[13px] font-medium uppercase tracking-wide text-muted">Globify · Legal</p>
          <h1 className="mt-2 text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold leading-tight">{policy.title}</h1>
          <p className="mt-2 text-[15px] text-muted">A policy of Damco Space Inc., operating the Globify platform.</p>
        </div>
        <PrintButton />
      </div>

      <dl className="mt-6 grid gap-x-10 gap-y-3 border-b border-rule pb-6 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4">
            <dt className="shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      {policy.legalReview !== "approved" && (
        <div className="mt-6">
          <Notice tone="warn" title="Draft — pending legal, regulatory and governance approval">
            This policy has not been approved by the board and has not been reviewed by external
            counsel. Accepting it does not confer any licence, registration or regulatory approval,
            and does not guarantee that any service will be made available to you.
          </Notice>
        </div>
      )}

      <article className="mt-10">
        <PolicyDocument source={content} />
      </article>

      <div className="mt-14 rounded-panel border border-rule bg-surface p-6">
        <p className="font-display text-lg font-semibold">Related document</p>
        <p className="mt-1 text-sm text-muted">{meta.otherLabel}</p>
        <Link href={meta.otherHref} className="mt-3 inline-flex text-sm font-medium text-ink underline underline-offset-4">
          Read the {meta.otherLabel}
        </Link>
      </div>

      <p className="mt-8 text-[13px] leading-relaxed text-muted">
        Globify is the customer-facing brand. Damco Space Inc. is the legal entity responsible for
        this policy. Document {policy.policyCode} version {policy.version}, content hash{" "}
        <span className="font-mono">{policy.contentHash.slice(0, 16)}…</span>. Published versions are
        immutable; a material change is issued as a new version and affected customers are asked to
        accept it.
      </p>
    </div>
  );
}
