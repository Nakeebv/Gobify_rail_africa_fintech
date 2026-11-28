"use client";

import { useState } from "react";
import { StatStrip } from "@/components/admin";
import { Badge, Button, DataTable, Drawer, Field, Input, KV, Notice, PageHeader, Panel, StatusBadge, Tabs, Textarea, Toggle, useToast, type Column } from "@/components/ui";
import { AML_ALERTS } from "@/lib/data";
import { relTime } from "@/lib/format";

type Alert = (typeof AML_ALERTS)[number];

const RULES = [
  { id: "r1", name: "Single trade above tier limit", detail: "Hold and review trades larger than this many USD.", value: "10000", on: true },
  { id: "r2", name: "Structuring window", detail: "Flag 5 or more deposits under the limit within this many hours.", value: "2", on: true },
  { id: "r3", name: "High risk counterparty address", detail: "Screen every deposit and withdrawal address with the blockchain analytics provider.", value: "70", on: true },
  { id: "r4", name: "Sanctions and PEP name match", detail: "Fuzzy match threshold on sign up and each new beneficiary.", value: "85", on: true },
  { id: "r5", name: "New device then large withdrawal", detail: "Hold withdrawals over this many USD within 24 hours of a new device.", value: "1000", on: false },
];

export default function CompliancePage() {
  const toast = useToast();
  const [tab, setTab] = useState("alerts");
  const [alerts, setAlerts] = useState<Alert[]>(AML_ALERTS);
  const [open, setOpen] = useState<string | null>(null);
  const [rules, setRules] = useState(RULES);
  const [note, setNote] = useState("");
  const a = alerts.find((x) => x.id === open);
  const set = (id: string, status: string, title: string) => { setAlerts((p) => p.map((x) => (x.id === id ? { ...x, status } : x))); toast({ title }); setOpen(null); setNote(""); };
  const cols: Column<Alert>[] = [
    { key: "u", header: "Customer", render: (x) => <span className="font-medium">{x.user}</span> },
    { key: "r", header: "Rule", render: (x) => <span className="text-ink-2">{x.rule}</span> },
    { key: "sv", header: "Severity", render: (x) => <StatusBadge status={x.severity} /> },
    { key: "sc", header: "Score", align: "right", render: (x) => <span className="num">{x.score}</span> },
    { key: "am", header: "Amount", render: (x) => <span className="num">{x.amount}</span> },
    { key: "st", header: "Status", render: (x) => <StatusBadge status={x.status} /> },
    { key: "at", header: "Raised", render: (x) => <span className="text-[13px] text-muted">{relTime(x.at)}</span> },
  ];
  return (
    <>
      <PageHeader title="Compliance" description="Transaction monitoring, screening and case handling." actions={<Button onClick={() => toast({ title: "Report drafted", body: "Monthly compliance report is ready to review.", tone: "info" })}>Generate monthly report</Button>} />
      <StatStrip className="mb-6" items={[{ label: "Open alerts", value: alerts.filter((x) => x.status !== "resolved").length }, { label: "High severity", value: alerts.filter((x) => x.severity === "high" && x.status !== "resolved").length }, { label: "Held transfers", value: 2, hint: "waiting for a decision" }, { label: "Rules active", value: rules.filter((r) => r.on).length, hint: `of ${rules.length}` }]} />
      <Panel pad={false}>
        <Tabs value={tab} onChange={setTab} className="px-3" tabs={[{ id: "alerts", label: "Alerts", count: alerts.length }, { id: "rules", label: "Rules" }, { id: "lists", label: "Screening lists" }]} />
        {tab === "alerts" && <DataTable columns={cols} rows={alerts} rowKey={(x) => x.id} onRowClick={(x) => setOpen(x.id)} />}
        {tab === "rules" && (
          <ul className="divide-y divide-rule">
            {rules.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="min-w-[220px] flex-1"><p className="font-medium">{r.name}</p><p className="text-[13px] text-muted">{r.detail}</p></div>
                <div className="w-24"><Input aria-label={`${r.name} threshold`} value={r.value} onChange={(e) => setRules((p) => p.map((x) => (x.id === r.id ? { ...x, value: e.target.value.replace(/\D/g, "") } : x)))} className="num h-9 text-center" /></div>
                <Toggle checked={r.on} label={r.name} onChange={(v) => { setRules((p) => p.map((x) => (x.id === r.id ? { ...x, on: v } : x))); toast({ title: `${r.name} ${v ? "on" : "off"}`, tone: "info" }); }} />
              </li>
            ))}
            <li className="px-5 py-4"><Button variant="dark" onClick={() => toast({ title: "Rules saved", body: "Takes effect on the next transfer." })}>Save rules</Button></li>
          </ul>
        )}
        {tab === "lists" && (
          <div className="p-5">
            <KV rows={[{ k: "Sanctions lists", v: "UN, OFAC, EU, UK, Nigeria" }, { k: "PEP screening", v: "On, at sign up and yearly" }, { k: "Adverse media", v: "On for Tier 3" }, { k: "Blockchain analytics", v: "Every address, both directions" }, { k: "List refresh", v: "Daily at 02:00" }]} />
            <Button className="mt-4" onClick={() => toast({ title: "Lists refreshed", tone: "info" })}>Refresh now</Button>
          </div>
        )}
      </Panel>
      <Drawer
        open={!!a}
        onClose={() => setOpen(null)}
        title={a?.rule ?? ""}
        description={a ? `${a.user}, ${a.id}` : ""}
        footer={a ? <><Button onClick={() => set(a.id, "resolved", "Alert dismissed as a false positive")}>Dismiss</Button><Button onClick={() => set(a.id, "investigating", "Case opened")}>Open case</Button><Button variant="danger" onClick={() => { set(a.id, "escalated", "User frozen and escalated to the MLRO"); }}>Freeze and escalate</Button></> : null}
      >
        {a && (
          <div className="space-y-5">
            <KV rows={[{ k: "Severity", v: <StatusBadge status={a.severity} /> }, { k: "Risk score", v: String(a.score) }, { k: "Amount", v: a.amount }, { k: "Status", v: <StatusBadge status={a.status} /> }, { k: "Raised", v: relTime(a.at) }]} />
            {a.severity === "high" && <Notice tone="error" title="High risk">The funds come from an address that has touched a mixing service. The transfer is held.</Notice>}
            <Field label="Case note"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What you checked and why you decided" /></Field>
            <div className="flex flex-wrap gap-2"><Button size="sm" href={`/admin/users/${a.userId}`}>Open customer</Button><Badge>Suspicious transaction report draft not started</Badge></div>
          </div>
        )}
      </Drawer>
    </>
  );
}
