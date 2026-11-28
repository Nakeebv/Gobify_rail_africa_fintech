import Link from "next/link";
import { StatStrip } from "@/components/admin";
import { Button, EmptyState, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { customers, transactions } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { dec, toFixed } from "@/lib/decimal";
import { dateTime } from "@/lib/format";
import { overviewMetrics } from "@/modules/administration/service";

export const dynamic = "force-dynamic";

/**
 * All transactions, across customers.
 *
 * Live query. The previous version filtered a fixture array and offered a
 * "retry selected" action that only mutated component state; that action is
 * gone until the provider is connected, because pretending to retry a payment
 * is worse than not offering the button.
 */
export default async function AdminTransfers() {
  const [rows, metrics] = await Promise.all([
    db
      .select({
        id: transactions.id,
        reference: transactions.reference,
        type: transactions.type,
        status: transactions.status,
        assetSymbol: transactions.assetSymbol,
        blockchainSlug: transactions.blockchainSlug,
        amount: transactions.amount,
        fee: transactions.fee,
        createdAt: transactions.createdAt,
        email: customers.email,
      })
      .from(transactions)
      .leftJoin(customers, eq(customers.id, transactions.customerId))
      .orderBy(desc(transactions.createdAt))
      .limit(200),
    overviewMetrics(),
  ]);

  return (
    <>
      <PageHeader title="Transfers" description="Every transaction recorded in the ledger, across all customers." />

      <StatStrip
        className="mb-6"
        items={[
          { label: "Total", value: metrics.transactionsTotal },
          { label: "Awaiting settlement", value: metrics.transactionsPending },
          { label: "Failed", value: metrics.transactionsFailed },
          { label: "Deposits, 24h", value: metrics.depositsToday },
        ]}
      />

      <Panel pad={false}>
        {rows.length === 0 ? (
          <EmptyState
            title="No transactions"
            body="Nothing has been recorded yet. Rows appear as deposits, withdrawals and conversions are processed."
          />
        ) : (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-rule">
                  {["Reference", "Customer", "Type", "Network", "Status", "Created", "Amount"].map((h, i) => (
                    <th
                      key={h}
                      className={`whitespace-nowrap px-5 py-2.5 text-[13px] font-medium text-muted ${i === 6 ? "text-right" : ""}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((tx) => (
                  <tr key={tx.id} className="border-b border-rule/70 last:border-0 hover:bg-paper">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/transfers/${tx.id}`} className="font-mono text-[13px] font-medium hover:underline">
                        {tx.reference}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-ink-2">{tx.email ?? "—"}</td>
                    <td className="px-5 py-3.5 capitalize">{tx.type}</td>
                    <td className="px-5 py-3.5 capitalize text-ink-2">
                      {tx.blockchainSlug ? tx.blockchainSlug.replace(/-/g, " ") : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="num whitespace-nowrap px-5 py-3.5 text-[13px] text-muted">
                      {dateTime(tx.createdAt.toISOString())}
                    </td>
                    <td className="num whitespace-nowrap px-5 py-3.5 text-right font-medium">
                      {toFixed(dec(tx.amount), 2)} {tx.assetSymbol}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="mt-4 text-[13px] text-muted">
        Retry and reversal controls appear once the provider connection is live. They are not shown
        as disabled placeholders because an operator must never believe an action was attempted.
      </p>
    </>
  );
}
