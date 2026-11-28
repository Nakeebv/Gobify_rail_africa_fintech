import Link from "next/link";
import { redirect } from "next/navigation";
import { Button, EmptyState, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { getCurrentCustomer } from "@/lib/auth/session";
import { dec, toFixed } from "@/lib/decimal";
import { listCustomerTransactions } from "@/modules/transactions/service";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const TYPE_LABEL: Record<string, string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  offramp: "Naira payout",
  onramp: "Naira deposit",
  swap: "Conversion",
  sweep: "Internal sweep",
};

/**
 * Transaction history.
 *
 * Reads the transactions table directly. There is no seeded history: an empty
 * list is the truthful state for a new account.
 */
export default async function TransfersPage() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

  const rows = await listCustomerTransactions(customer.id, 100);

  return (
    <>
      <PageHeader
        title="Transfers"
        description="Every deposit, withdrawal, conversion and payout on your account."
      />

      <Panel pad={false}>
        {rows.length === 0 ? (
          <EmptyState
            title="No transfers yet"
            body="Once funds move — in or out — each transfer appears here with its reference and status history."
            action={<Button href="/app/receive">How to receive</Button>}
          />
        ) : (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-rule">
                  {["Reference", "Type", "Network", "Status", "Date", "Amount"].map((h, i) => (
                    <th
                      key={h}
                      className={`whitespace-nowrap px-5 py-2.5 text-[13px] font-medium text-muted ${
                        i === 5 ? "text-right" : ""
                      }`}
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
                      <Link href={`/app/transfers/${tx.id}`} className="font-mono text-[13px] font-medium hover:underline">
                        {tx.reference}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">{TYPE_LABEL[tx.type] ?? tx.type}</td>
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
    </>
  );
}
