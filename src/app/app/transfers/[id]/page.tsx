import { notFound, redirect } from "next/navigation";
import { isUuid } from "@/lib/ids";
import { ArrowLeft } from "lucide-react";
import { Badge, Button, KV, Panel, PageHeader, StatusBadge, Timeline } from "@/components/ui";
import { getCurrentCustomer } from "@/lib/auth/session";
import { dec, toFixed } from "@/lib/decimal";
import { getCustomerTransaction } from "@/modules/transactions/service";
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
 * Transaction detail.
 *
 * Scoped to the signed-in customer: the query filters on both the id and the
 * customer id, so guessing a URL returns 404 rather than another user's data.
 */
export default async function TransferDetail({ params }: { params: Promise<{ id: string }> }) {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await getCustomerTransaction(customer.id, id);
  if (!result) notFound();

  const { transaction: tx, events } = result;

  const timeline = events.map((e) => ({
    title: e.status.replace(/_/g, " "),
    time: dateTime(e.createdAt.toISOString()),
    note: e.note ?? undefined,
    state:
      e.status === "failed" || e.status === "reversed"
        ? ("failed" as const)
        : e.status === "confirmed"
          ? ("done" as const)
          : ("done" as const),
  }));

  return (
    <>
      <PageHeader
        back={
          <Button variant="ghost" size="sm" href="/app/transfers" icon={<ArrowLeft size={16} />}>
            Transfers
          </Button>
        }
        title="Transfer details"
        description={tx.reference}
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Panel pad={false}>
            <div className="flex flex-wrap items-center gap-5 p-6">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-muted">{TYPE_LABEL[tx.type] ?? tx.type}</p>
                <p className="num font-display text-[34px] font-semibold leading-tight">
                  {toFixed(dec(tx.amount), 2)} {tx.assetSymbol}
                </p>
              </div>
              <StatusBadge status={tx.status} />
            </div>
            <div className="border-t border-rule px-6">
              <KV
                rows={[
                  { k: "Reference", v: <span className="font-mono text-[13px]">{tx.reference}</span> },
                  { k: "Type", v: TYPE_LABEL[tx.type] ?? tx.type },
                  { k: "Network", v: tx.blockchainSlug ? tx.blockchainSlug.replace(/-/g, " ") : "—" },
                  { k: "Fee", v: `${toFixed(dec(tx.fee), 8)} ${tx.assetSymbol}` },
                  ...(tx.fiatAmount ? [{ k: "Fiat amount", v: `${tx.fiatAmount} NGN` }] : []),
                  ...(tx.counterparty ? [{ k: "Counterparty", v: tx.counterparty }] : []),
                  ...(tx.destinationAddress
                    ? [{ k: "Destination", v: <span className="break-all font-mono text-[13px]">{tx.destinationAddress}</span> }]
                    : []),
                  { k: "Created", v: dateTime(tx.createdAt.toISOString()) },
                  ...(tx.completedAt ? [{ k: "Completed", v: dateTime(tx.completedAt.toISOString()) }] : []),
                ]}
              />
            </div>
          </Panel>
        </div>
        <Panel title="Status history">
          {timeline.length === 0 ? (
            <p className="text-sm text-muted">No status changes recorded yet.</p>
          ) : (
            <Timeline items={timeline} />
          )}
        </Panel>
      </div>
    </>
  );
}
