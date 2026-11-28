import { notFound } from "next/navigation";
import { isUuid } from "@/lib/ids";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button, KV, PageHeader, Panel, StatusBadge, Timeline } from "@/components/ui";
import { db } from "@/db";
import { customers, transactions, transactionEvents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { dec, toFixed } from "@/lib/decimal";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Operator view of one transaction: state history and identifiers, read-only. */
export default async function AdminTransferDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A non-UUID id would make Postgres raise a cast error and surface as 500.
  if (!isUuid(id)) notFound();

  const [row] = await db
    .select({
      tx: transactions,
      customerEmail: customers.email,
      customerId: customers.id,
    })
    .from(transactions)
    .leftJoin(customers, eq(customers.id, transactions.customerId))
    .where(eq(transactions.id, id))
    .limit(1);

  if (!row) notFound();

  const events = await db
    .select()
    .from(transactionEvents)
    .where(eq(transactionEvents.transactionId, id))
    .orderBy(transactionEvents.createdAt);

  const tx = row.tx;

  return (
    <>
      <PageHeader
        back={
          <Button variant="ghost" size="sm" href="/admin/transfers" icon={<ArrowLeft size={16} />}>
            Transfers
          </Button>
        }
        title={tx.reference}
        description="Read-only. Money-moving actions are unavailable until the provider is connected."
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Panel pad={false}>
            <div className="flex flex-wrap items-center gap-5 p-6">
              <div className="min-w-0 flex-1">
                <p className="text-sm capitalize text-muted">{tx.type}</p>
                <p className="num font-display text-[32px] font-semibold leading-tight">
                  {toFixed(dec(tx.amount), 2)} {tx.assetSymbol}
                </p>
              </div>
              <StatusBadge status={tx.status} />
            </div>
            <div className="border-t border-rule px-6">
              <KV
                rows={[
                  { k: "Reference", v: <span className="font-mono text-[13px]">{tx.reference}</span> },
                  {
                    k: "Customer",
                    v: row.customerId ? (
                      <Link href={`/admin/users/${row.customerId}`} className="underline underline-offset-4">
                        {row.customerEmail}
                      </Link>
                    ) : (
                      "—"
                    ),
                  },
                  { k: "Type", v: <span className="capitalize">{tx.type}</span> },
                  { k: "Network", v: tx.blockchainSlug ? tx.blockchainSlug.replace(/-/g, " ") : "—" },
                  { k: "Fee", v: `${toFixed(dec(tx.fee), 8)} ${tx.assetSymbol}` },
                  ...(tx.providerId ? [{ k: "Provider id", v: <span className="font-mono text-[13px]">{tx.providerId}</span> }] : []),
                  ...(tx.txHash ? [{ k: "Tx hash", v: <span className="break-all font-mono text-[12px]">{tx.txHash}</span> }] : []),
                  { k: "Created", v: dateTime(tx.createdAt.toISOString()) },
                  ...(tx.completedAt ? [{ k: "Completed", v: dateTime(tx.completedAt.toISOString()) }] : []),
                ]}
              />
            </div>
          </Panel>
        </div>
        <Panel title="State history">
          {events.length === 0 ? (
            <p className="text-sm text-muted">No state changes recorded.</p>
          ) : (
            <Timeline
              items={events.map((e) => ({
                title: e.status.replace(/_/g, " "),
                time: dateTime(e.createdAt.toISOString()),
                note: e.note ?? undefined,
                state: e.status === "failed" || e.status === "reversed" ? "failed" : "done",
              }))}
            />
          )}
        </Panel>
      </div>
    </>
  );
}
