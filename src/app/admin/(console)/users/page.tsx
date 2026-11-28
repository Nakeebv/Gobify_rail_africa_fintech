import Link from "next/link";
import { Badge, EmptyState, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { StatStrip } from "@/components/admin";
import { customerList, overviewMetrics } from "@/modules/administration/service";
import { relTime } from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * Customer list.
 *
 * Live query. The previous version filtered a 16-row fixture array, so every
 * figure here was invented and no row corresponded to a real account.
 */
export default async function AdminUsers() {
  const [rows, metrics] = await Promise.all([customerList(100), overviewMetrics()]);

  return (
    <>
      <PageHeader title="Customers" description="Every account registered on the platform." />

      <StatStrip
        className="mb-6"
        items={[
          { label: "Total", value: metrics.customersTotal },
          { label: "Verified", value: metrics.customersVerified },
          { label: "Unverified", value: metrics.customersUnverified },
          { label: "Wallets", value: metrics.walletsTotal },
        ]}
      />

      <Panel pad={false}>
        {rows.length === 0 ? (
          <EmptyState title="No customers" body="Accounts appear here as people sign up." />
        ) : (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-rule">
                  {["Customer", "Status", "KYC", "Tier", "Joined"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-5 py-2.5 text-[13px] font-medium text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b border-rule/70 last:border-0 hover:bg-paper">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/users/${c.id}`} className="block">
                        <p className="font-medium hover:underline">
                          {c.firstName} {c.lastName}
                        </p>
                        <p className="text-[13px] text-muted">{c.email}</p>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={c.kyc === "verified" ? "success" : c.kyc === "rejected" ? "error" : "warn"}>
                        {c.kyc}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-ink-2">Tier {c.tier}</td>
                    <td className="px-5 py-3.5 text-[13px] text-muted">{relTime(c.createdAt.toISOString())}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
