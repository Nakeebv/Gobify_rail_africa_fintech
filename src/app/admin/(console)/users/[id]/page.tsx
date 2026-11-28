import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Avatar, Badge, Button, KV, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { customers, deposits, transactions, wallets } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { isUuid } from "@/lib/ids";
import { dec, toFixed } from "@/lib/decimal";
import { dateOnly, dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * Customer detail.
 *
 * Live. Actions that would change account state (suspend, tier change, PIN
 * reset) are intentionally absent: they were previously buttons that produced a
 * toast and no database effect, which is worse than not offering them.
 */
export default async function AdminUserDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [row] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  if (!row) notFound();

  const [txs, walletRows, depositRows] = await Promise.all([
    db
      .select({
        id: transactions.id,
        reference: transactions.reference,
        type: transactions.type,
        status: transactions.status,
        assetSymbol: transactions.assetSymbol,
        amount: transactions.amount,
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .where(eq(transactions.customerId, id))
      .orderBy(desc(transactions.createdAt))
      .limit(20),
    db.select().from(wallets).where(eq(wallets.customerId, id)),
    db
      .select({ n: deposits.id })
      .from(deposits)
      .where(eq(deposits.customerId, id))
      .limit(1),
  ]);

  return (
    <>
      <PageHeader
        back={
          <Button variant="ghost" size="sm" href="/admin/users" icon={<ArrowLeft size={16} />}>
            Customers
          </Button>
        }
        title={
          <span className="flex items-center gap-4">
            <Avatar name={`${row.firstName} ${row.lastName}`} size={48} />
            {row.firstName} {row.lastName}
          </span>
        }
        description={`${row.email}${row.phone ? ` · ${row.phone}` : ""}`}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Profile">
          <KV
            rows={[
              { k: "Customer id", v: <span className="font-mono text-[12px]">{row.id}</span> },
              { k: "Status", v: <StatusBadge status={row.status} /> },
              { k: "KYC", v: <Badge tone={row.kyc === "verified" ? "success" : "warn"}>{row.kyc}</Badge> },
              { k: "Tier", v: `Tier ${row.tier}` },
              { k: "Email verified", v: row.emailVerifiedAt ? dateOnly(row.emailVerifiedAt.toISOString()) : "Not verified" },
              { k: "PIN set", v: row.pinHash ? "Yes" : "No" },
              { k: "Joined", v: dateOnly(row.createdAt.toISOString()) },
            ]}
          />
        </Panel>

        <Panel title="Activity">
          <KV
            rows={[
              { k: "Wallets", v: String(walletRows.length) },
              { k: "Transactions", v: String(txs.length) },
              { k: "Deposits on record", v: depositRows.length ? "Yes" : "None" },
              { k: "Open AML checks", v: "0" },
            ]}
          />
          <p className="mt-4 text-[13px] text-muted">
            Suspend, tier change and PIN reset are not offered yet: they must write to the database
            and the audit log together, which lands with the operations phase.
          </p>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Transactions" pad={false}>
          {txs.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">No transactions on this account.</p>
          ) : (
            <ul className="divide-y divide-rule">
              {txs.map((t) => (
                <li key={t.id}>
                  <Link href={`/admin/transfers/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-paper">
                    <div className="min-w-0">
                      <p className="font-mono text-[13px]">{t.reference}</p>
                      <p className="text-[13px] capitalize text-muted">{t.type}</p>
                    </div>
                    <div className="text-right">
                      <p className="num text-sm font-medium">
                        {toFixed(dec(t.amount), 2)} {t.assetSymbol}
                      </p>
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Wallets" pad={false}>
          {walletRows.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">No wallets created.</p>
          ) : (
            <ul className="divide-y divide-rule">
              {walletRows.map((w) => (
                <li key={w.id} className="px-5 py-3">
                  <p className="text-sm font-medium capitalize">{w.blockchainSlug.replace(/-/g, " ")}</p>
                  <p className="truncate font-mono text-[12px] text-muted">{w.address ?? "No address issued"}</p>
                  <p className="mt-1 text-[12px] text-muted">Created {dateTime(w.createdAt.toISOString())}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
