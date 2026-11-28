import Link from "next/link";
import { EmptyState, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { StatStrip } from "@/components/admin";
import { db } from "@/db";
import { customers, fiatPayouts } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { dec, toFixed } from "@/lib/decimal";
import { dateTime } from "@/lib/format";
import { readProviderConfig, capabilityStatus } from "@/infrastructure/providers/blockradar";

export const dynamic = "force-dynamic";

/**
 * Naira payouts.
 *
 * Live query against `fiat_payouts`, which is empty until the fiat corridor is
 * approved and enabled. The previous version listed twelve invented payouts and
 * offered retry/mark-paid/reverse buttons that only mutated component state.
 */
export default async function AdminPayouts() {
  const rows = await db
    .select({
      id: fiatPayouts.id,
      transactionId: fiatPayouts.transactionId,
      fiatAmount: fiatPayouts.fiatAmount,
      fiatCurrency: fiatPayouts.fiatCurrency,
      sourceAsset: fiatPayouts.sourceAsset,
      sourceAmount: fiatPayouts.sourceAmount,
      providerReference: fiatPayouts.providerReference,
      createdAt: fiatPayouts.createdAt,
      email: customers.email,
    })
    .from(fiatPayouts)
    .leftJoin(customers, eq(customers.id, fiatPayouts.customerId))
    .orderBy(desc(fiatPayouts.createdAt))
    .limit(100);

  const config = readProviderConfig();
  const corridor = capabilityStatus("fiat.execute", config);
  const total = rows.reduce((acc, r) => {
    const value = dec(r.fiatAmount ?? "0");
    return { units: acc.units + value.units };
  }, { units: 0n });

  return (
    <>
      <PageHeader
        title="Naira payouts"
        description="Off-ramp payouts from stablecoin to a Nigerian bank account."
      />

      {corridor !== "ready" && (
        <div className="mb-6 rounded-panel border border-rule bg-surface p-5">
          <p className="text-sm font-medium">The NGN payout corridor is {corridor.replace(/_/g, " ")}</p>
          <p className="mt-1 text-[13px] text-muted">
            {corridor === "requires_approval"
              ? "Blockradar must approve this business for the Nigerian corridor before any payout can be created. Approval cannot be granted from inside Globify."
              : "The provider connection is disabled in this environment, so no payout can be created."}
          </p>
        </div>
      )}

      <StatStrip
        className="mb-6"
        items={[
          { label: "Payouts", value: rows.length },
          { label: "Total paid out", value: `₦${toFixed(total, 2)}` },
          { label: "Corridor", value: corridor.replace(/_/g, " ") },
          { label: "Environment", value: config.environment },
        ]}
      />

      <Panel pad={false}>
        {rows.length === 0 ? (
          <EmptyState
            title="No payouts yet"
            body="Once the corridor is approved and a customer cashes out, each payout appears here with its provider reference and status."
          />
        ) : (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-rule">
                  {["Created", "Customer", "Amount", "Source", "Provider ref", "Transaction"].map((h, i) => (
                    <th
                      key={h}
                      className={`whitespace-nowrap px-5 py-2.5 text-[13px] font-medium text-muted ${i === 2 ? "text-right" : ""}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-rule/70 last:border-0">
                    <td className="num whitespace-nowrap px-5 py-3.5 text-[13px] text-muted">
                      {dateTime(r.createdAt.toISOString())}
                    </td>
                    <td className="px-5 py-3.5">{r.email ?? "—"}</td>
                    <td className="num whitespace-nowrap px-5 py-3.5 text-right font-medium">
                      ₦{toFixed(dec(r.fiatAmount ?? "0"), 2)}
                    </td>
                    <td className="num px-5 py-3.5 text-[13px] text-muted">
                      {toFixed(dec(r.sourceAmount), 2)} {r.sourceAsset}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px]">{r.providerReference ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      {r.transactionId ? (
                        <Link href={`/admin/transfers/${r.transactionId}`} className="underline underline-offset-4">
                          Open
                        </Link>
                      ) : (
                        <StatusBadge status="pending" />
                      )}
                    </td>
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
