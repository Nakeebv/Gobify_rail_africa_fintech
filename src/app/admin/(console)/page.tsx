import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StatStrip } from "@/components/admin";
import { Badge, Button, EmptyState, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { capabilityReport, readProviderConfig } from "@/infrastructure/providers/blockradar";
import {
  customerList,
  overviewMetrics,
  providerHealth,
  recentTransactions,
  webhookHealth,
} from "@/modules/administration/service";
import { dec, toFixed } from "@/lib/decimal";
import { dateTime, relTime } from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * Console overview.
 *
 * Every figure is a live query. The previous version showed invented volume,
 * revenue and provider latencies; those numbers would have driven real
 * decisions, so they were removed rather than labelled.
 */
export default async function AdminOverview() {
  const [metrics, recent, customers, provider, hooks] = await Promise.all([
    overviewMetrics(),
    recentTransactions(8),
    customerList(5),
    Promise.resolve(providerHealth()),
    webhookHealth(),
  ]);

  const config = readProviderConfig();
  const caps = capabilityReport(config);
  const ready = caps.filter((c) => c.status === "ready").length;
  const blocked = caps.filter((c) => c.status === "requires_approval").length;

  return (
    <>
      <PageHeader
        title="Overview"
        description={`${dateTime(new Date().toISOString())} · live database`}
        actions={
          <>
            <Button href="/admin/reconciliation">Reconciliation</Button>
            <Button variant="dark" href="/admin/transfers">All transfers</Button>
          </>
        }
      />

      <StatStrip
        items={[
          { label: "Customers", value: metrics.customersTotal, hint: `${metrics.customersVerified} verified` },
          { label: "Active wallets", value: metrics.walletsTotal, hint: "one per customer per chain" },
          { label: "Transactions", value: metrics.transactionsTotal, hint: `${metrics.transactionsPending} awaiting settlement` },
          { label: "Journal entries", value: metrics.journalEntriesTotal, hint: "double-entry postings" },
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Latest transactions" pad={false} action={<Button size="sm" href="/admin/transfers">View all</Button>}>
          {recent.length === 0 ? (
            <EmptyState
              title="No transactions yet"
              body="Nothing has moved through the platform. Rows appear here as soon as a deposit, withdrawal or conversion is recorded."
            />
          ) : (
            <ul className="divide-y divide-rule">
              {recent.map((tx) => (
                <li key={tx.id}>
                  <Link href={`/admin/transfers/${tx.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-paper">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[13px] font-medium">{tx.reference}</p>
                      <p className="truncate text-[13px] text-muted">
                        <span className="capitalize">{tx.type}</span> · {tx.customerEmail ?? "no customer"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num text-sm font-medium">
                        {toFixed(dec(tx.amount), 2)} {tx.assetSymbol}
                      </p>
                      <StatusBadge status={tx.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Provider" description="Blockradar">
            <dl className="space-y-2.5 text-sm">
              {[
                ["Mode", provider.mode],
                ["Environment", provider.environment],
                ["Chains with keys", String(provider.chains.length)],
                ["Capabilities ready", `${ready} of ${caps.length}`],
                ["Awaiting approval", String(blocked)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium capitalize">{v}</dd>
                </div>
              ))}
            </dl>
            <Button className="mt-4" size="sm" href="/admin/providers">Open provider status</Button>
          </Panel>

          <Panel title="Webhooks, last 24h" pad={false}>
            <ul className="divide-y divide-rule text-sm">
              {[
                ["Received", hooks.total],
                ["Unprocessed", hooks.unprocessed],
                ["Invalid signature", hooks.invalidSignature],
                ["Handler errors", hooks.errored],
              ].map(([k, v]) => (
                <li key={String(k)} className="flex items-center justify-between px-5 py-3">
                  <span className="text-muted">{k}</span>
                  <span className="num font-medium">{v}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Newest customers" pad={false}>
          {customers.length === 0 ? (
            <EmptyState title="No customers" />
          ) : (
            <ul className="divide-y divide-rule">
              {customers.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/users/${c.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-paper">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {c.firstName} {c.lastName}
                      </p>
                      <p className="truncate text-[13px] text-muted">{c.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={c.kyc === "verified" ? "success" : "warn"}>{c.kyc}</Badge>
                      <span className="text-[13px] text-muted">{relTime(c.createdAt.toISOString())}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Needs attention" pad={false}>
          <ul className="divide-y divide-rule">
            {[
              { label: "Unverified customers", n: metrics.customersUnverified, href: "/admin/kyc" },
              { label: "Pending transactions", n: metrics.transactionsPending, href: "/admin/transfers" },
              { label: "Failed transactions", n: metrics.transactionsFailed, href: "/admin/transfers" },
              { label: "Invalid webhook signatures", n: hooks.invalidSignature, href: "/admin/webhooks" },
              { label: "Unprocessed webhooks", n: hooks.unprocessed, href: "/admin/webhooks" },
            ].map((a) => (
              <li key={a.label}>
                <Link href={a.href} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm hover:bg-paper">
                  <span>{a.label}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone={a.n ? "warn" : "success"}>{a.n}</Badge>
                    <ArrowRight size={14} className="text-muted" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
