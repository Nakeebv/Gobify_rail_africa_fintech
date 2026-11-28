import { Badge, EmptyState, PageHeader, Panel } from "@/components/ui";
import { StatStrip } from "@/components/admin";
import { db } from "@/db";
import { customerPolicyAcceptances, customers, policyDocuments } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { dateTime } from "@/lib/format";
import { getActivePolicies } from "@/modules/policies/service";

export const dynamic = "force-dynamic";

/**
 * Policy acceptance evidence, for authorised staff.
 *
 * Shows the policy code, version, hash and timestamp for each acceptance. IP
 * address and user agent are deliberately not rendered here: they are
 * evidential data restricted to compliance personnel, and this page is
 * available to any signed-in staff member.
 */
export default async function AdminPolicies() {
  const [acceptances, registry, active] = await Promise.all([
    db
      .select({
        id: customerPolicyAcceptances.id,
        policyCode: customerPolicyAcceptances.policyCode,
        policyVersion: customerPolicyAcceptances.policyVersion,
        contentHash: customerPolicyAcceptances.policyContentHash,
        acceptedAt: customerPolicyAcceptances.acceptedAt,
        method: customerPolicyAcceptances.method,
        customerId: customerPolicyAcceptances.customerId,
        email: customers.email,
      })
      .from(customerPolicyAcceptances)
      .leftJoin(customers, eq(customers.id, customerPolicyAcceptances.customerId))
      .orderBy(desc(customerPolicyAcceptances.acceptedAt))
      .limit(200),
    db.select().from(policyDocuments).orderBy(desc(policyDocuments.createdAt)),
    getActivePolicies(),
  ]);

  const [customerTotal] = await db.select({ n: sql<number>`count(*)` }).from(customers);
  const acceptedCustomers = new Set(acceptances.map((a) => a.customerId)).size;

  return (
    <>
      <PageHeader
        title="Policy acceptance"
        description="Evidence of which policy version each customer accepted, and when."
      />

      <StatStrip
        className="mb-6"
        items={[
          { label: "Acceptance records", value: acceptances.length },
          { label: "Customers with a record", value: acceptedCustomers },
          { label: "Customers total", value: Number(customerTotal?.n ?? 0) },
          {
            label: "Outstanding",
            value: Math.max(0, Number(customerTotal?.n ?? 0) - acceptedCustomers),
            hint: "not yet accepted the current version",
          },
        ]}
      />

      <Panel title="Active versions" description="Only a published, active version can be accepted" pad={false}>
        <ul className="divide-y divide-rule">
          {[active.aml, active.kyc].filter(Boolean).map((p) => (
            <li key={p!.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{p!.policyCode}</p>
                <p className="truncate text-[13px] text-muted">{p!.title}</p>
              </div>
              <Badge tone="info">v{p!.version}</Badge>
              <Badge tone={p!.legalReview === "approved" ? "success" : "warn"}>
                legal {p!.legalReview}
              </Badge>
              <span className="font-mono text-[11.5px] text-muted">{p!.contentHash.slice(0, 16)}…</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel className="mt-6" title="Acceptance evidence" pad={false}>
        {acceptances.length === 0 ? (
          <EmptyState
            title="No acceptances recorded"
            body="Records appear when a customer completes registration or accepts an updated policy."
          />
        ) : (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-rule">
                  {["Customer", "Policy", "Version", "Hash", "Method", "Accepted"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-5 py-2.5 text-[13px] font-medium text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {acceptances.map((a) => (
                  <tr key={a.id} className="border-b border-rule/70 last:border-0">
                    <td className="px-5 py-3.5">{a.email ?? "—"}</td>
                    <td className="px-5 py-3.5 font-mono text-[12.5px]">{a.policyCode}</td>
                    <td className="px-5 py-3.5">v{a.policyVersion}</td>
                    <td className="px-5 py-3.5 font-mono text-[11.5px] text-muted">{a.contentHash.slice(0, 16)}…</td>
                    <td className="px-5 py-3.5 capitalize text-ink-2">{a.method}</td>
                    <td className="num whitespace-nowrap px-5 py-3.5 text-[13px] text-muted">
                      {dateTime(a.acceptedAt.toISOString())}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="mt-4 text-[13px] text-muted">
        Acceptance rows are immutable: there is no control here that can mark a customer as having
        accepted a policy. IP address and user agent are not shown on this page because it is
        available to all staff; they remain in the record for compliance personnel.
      </p>

      <div className="mt-6">
        <Panel title="Published versions" pad={false}>
          <ul className="divide-y divide-rule text-sm">
            {registry.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className="min-w-[160px] font-mono text-[12.5px]">{p.policyCode}</span>
                <span>v{p.version}</span>
                <Badge tone={p.status === "published" ? "info" : "neutral"}>{p.status}</Badge>
                {p.isActive && <Badge tone="success">active</Badge>}
                <span className="ml-auto text-[13px] text-muted">
                  {p.publishedAt ? dateTime(p.publishedAt.toISOString()) : "not published"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
