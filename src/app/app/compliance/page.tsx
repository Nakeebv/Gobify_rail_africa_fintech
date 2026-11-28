import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, Notice, PageHeader, Panel } from "@/components/ui";
import { getCurrentCustomer } from "@/lib/auth/session";
import { acceptanceStatus, listAcceptances } from "@/modules/policies/service";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const POLICY_LABEL = { aml: "AML/CFT/CPF Policy", kyc: "KYC/CDD Policy" } as const;

/**
 * Customer-facing compliance record.
 *
 * Shows what was accepted, when, and against which version and hash, plus
 * whether a newer version is outstanding. This is the customer's own audit view
 * of their consent.
 */
export default async function CompliancePage() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

  const [status, history] = await Promise.all([
    acceptanceStatus(customer.id),
    listAcceptances(customer.id),
  ]);

  return (
    <>
      <PageHeader
        title="Compliance"
        description="The policies you have accepted, and any outstanding requirement."
      />

      {!status.satisfied && (
        <div className="mb-6">
          <Notice tone="warn" title="Action required">
            A newer policy version needs your acceptance before you can move funds.{" "}
            <Link href="/accept-policies" className="font-medium text-ink underline underline-offset-4">
              Review and accept
            </Link>
          </Notice>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {(["aml", "kyc"] as const).map((type) => {
          const entry = status[type];
          const policy = entry.policy;
          return (
            <Panel key={type} title={POLICY_LABEL[type]} description={policy?.policyCode}>
              {!policy ? (
                <p className="text-sm text-muted">No published version is currently in force.</p>
              ) : (
                <dl className="divide-y divide-rule text-sm">
                  {[
                    ["Status", entry.accepted ? <Badge key="b" tone="success">Accepted</Badge> : <Badge key="b" tone="warn">Not accepted</Badge>],
                    ["Current version", `${policy.version}`],
                    ["Your accepted version", entry.acceptedVersion ?? "—"],
                    ["Accepted on", entry.acceptedAt ? dateTime(entry.acceptedAt.toISOString()) : "—"],
                    ["Document hash", <span key="h" className="break-all font-mono text-[11.5px]">{policy.contentHash.slice(0, 24)}…</span>],
                    ["Legal review", policy.legalReview === "approved" ? "Approved" : "Pending"],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="flex items-start justify-between gap-4 py-2.5">
                      <dt className="text-muted">{k as string}</dt>
                      <dd className="min-w-0 text-right font-medium">{v as React.ReactNode}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <Link
                href={type === "aml" ? "/legal/aml-policy" : "/legal/kyc-policy"}
                className="mt-4 inline-flex text-sm font-medium text-ink underline underline-offset-4"
              >
                Read the current policy
              </Link>
            </Panel>
          );
        })}
      </div>

      <Panel className="mt-6" title="Acceptance history" description="Immutable record" pad={false}>
        {history.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted">No acceptances recorded on this account yet.</p>
        ) : (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-rule">
                  {["Policy", "Version", "Accepted", "Method", "Content hash"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-5 py-2.5 text-[13px] font-medium text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.id} className="border-b border-rule/70 last:border-0">
                    <td className="px-5 py-3.5">{row.policyCode}</td>
                    <td className="px-5 py-3.5">v{row.policyVersion}</td>
                    <td className="num whitespace-nowrap px-5 py-3.5 text-[13px] text-muted">
                      {dateTime(row.acceptedAt.toISOString())}
                    </td>
                    <td className="px-5 py-3.5 capitalize text-ink-2">{row.method}</td>
                    <td className="px-5 py-3.5 font-mono text-[11.5px] text-muted">
                      {row.contentHash.slice(0, 20)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="mt-4 text-[13px] text-muted">
        Acceptance records cannot be edited or deleted. If a policy changes materially a new version
        is published and you will be asked to accept it; your earlier acceptance is preserved.
      </p>
    </>
  );
}
