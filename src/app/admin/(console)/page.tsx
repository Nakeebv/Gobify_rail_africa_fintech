"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StatStrip } from "@/components/admin";
import { AreaChart, BarChart } from "@/components/charts";
import { TxTable } from "@/components/txui";
import { Badge, Button, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { AML_ALERTS, BALANCE_CHECKS, BREAKS, KYC_CASES, MASTER_WALLETS, PROVIDERS, REVENUE_LABELS, REVENUE_MONTHS, TXS, VOLUME_14D, VOLUME_LABELS } from "@/lib/data";
import { compact, crypto, ngn, relTime, usd } from "@/lib/format";

export default function AdminOverview() {
  const failedPayouts = TXS.filter((t) => t.type === "ngn_payout" && t.status === "failed").length;
  const lowGas = MASTER_WALLETS.filter((m) => m.gas.amount < m.gas.low);
  const attention = [
    { label: "KYC cases waiting", n: KYC_CASES.filter((k) => k.status === "pending" || k.status === "review").length, href: "/admin/kyc" },
    { label: "Open reconciliation breaks", n: BREAKS.filter((b) => b.status === "open" || b.status === "escalated" || b.status === "investigating").length, href: "/admin/reconciliation" },
    { label: "Failed naira payouts", n: failedPayouts, href: "/admin/payouts" },
    { label: "AML alerts to review", n: AML_ALERTS.filter((a) => a.status !== "resolved").length, href: "/admin/compliance" },
    { label: "Master wallets low on gas", n: lowGas.length, href: "/admin/wallets" },
  ];
  return (
    <>
      <PageHeader title="Overview" description="Tuesday 14 July, 11:32 Lagos time. Sample data." actions={<><Button href="/admin/reconciliation">Open reconciliation</Button><Button variant="dark" href="/admin/transfers">All transfers</Button></>} />
      <StatStrip
        items={[
          { label: "Volume today", value: usd(196000, 0), delta: "+10.7%", hint: "against yesterday" },
          { label: "Revenue this month", value: usd(51000, 0), delta: "+21%", hint: "spread and fees" },
          { label: "Naira payout float", value: ngn(96372500, 0), hint: "at Fincra" },
          { label: "Active customers", value: "14", hint: "of 16 sandbox users" },
        ]}
      />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Volume, last 14 days" description="Thousands of US dollars converted">
          <AreaChart values={VOLUME_14D} labels={VOLUME_LABELS} format={(n) => `$${n}k`} />
        </Panel>
        <Panel title="Needs attention" pad={false}>
          <ul className="divide-y divide-rule">
            {attention.map((a) => (
              <li key={a.label}>
                <Link href={a.href} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm transition-colors hover:bg-paper">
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
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Panel title="Revenue by month" description="Thousands of US dollars">
          <BarChart values={REVENUE_MONTHS} labels={REVENUE_LABELS} highlight={REVENUE_MONTHS.length - 1} />
        </Panel>
        <Panel title="Provider health" action={<Button size="sm" href="/admin/providers">Manage</Button>} pad={false}>
          <ul className="divide-y divide-rule">
            {PROVIDERS.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{p.name}</p>
                  <p className="truncate text-[13px] text-muted">{p.role}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num text-[13px] text-muted">{p.latency}</span>
                  <StatusBadge status={p.status} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Latest transfers" action={<Button size="sm" href="/admin/transfers">View all</Button>} pad={false}>
          <TxTable rows={TXS.slice(0, 7)} base="/admin/transfers" admin />
        </Panel>
        <Panel title="Balance checks" description="Ledger against provider" action={<Button size="sm" href="/admin/reconciliation">Details</Button>} pad={false}>
          <ul className="divide-y divide-rule">
            {BALANCE_CHECKS.slice(0, 6).map((b) => {
              const diff = b.provider_balance - b.ledger;
              return (
                <li key={b.account} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{b.account.replace("Master wallet ", "")}</p>
                    <p className="num text-[13px] text-muted">{b.currency === "NGN" ? `₦${compact(b.ledger)}` : `${compact(b.ledger)} ${b.currency}`}</p>
                  </div>
                  {diff === 0 ? <Badge tone="success">Matched</Badge> : <Badge tone="error">{b.currency === "NGN" ? ngn(diff, 0) : crypto(diff, b.currency)}</Badge>}
                </li>
              );
            })}
          </ul>
          <p className="border-t border-rule px-5 py-3 text-[13px] text-muted">Last run finished at 01:12 today. Two accounts differ.</p>
        </Panel>
      </div>
    </>
  );
}
