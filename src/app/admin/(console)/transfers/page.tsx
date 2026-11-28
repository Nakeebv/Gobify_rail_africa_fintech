"use client";

import { useRouter } from "next/navigation";
import { Download, RotateCw } from "lucide-react";
import { useMemo, useState } from "react";
import { StatStrip, Toolbar } from "@/components/admin";
import { amountOf, TxIcon } from "@/components/txui";
import { Button, Checkbox, DataTable, EmptyState, PageHeader, Panel, SearchInput, Select, StatusBadge, Tabs, cn, useToast, type Column } from "@/components/ui";
import { downloadCsv } from "@/lib/csv";
import { CHAINS, TXS, TX_LABEL, USERS, type Tx } from "@/lib/data";
import { dateTime, ngn } from "@/lib/format";

export default function AdminTransfers() {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [overrides, setOverrides] = useState<Record<string, Tx["status"]>>({});
  const all = useMemo(() => TXS.map((t) => ({ ...t, status: overrides[t.id] ?? t.status })), [overrides]);
  const rows = all.filter((t) => (tab === "all" || (tab === "attention" ? ["failed", "review", "pending"].includes(t.status) : t.status === tab)) && (type === "all" || t.type === type) && (t.ref + t.counterparty + (USERS.find((u) => u.id === t.userId)?.name ?? "")).toLowerCase().includes(q.toLowerCase()));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOn = rows.length > 0 && rows.every((r) => sel.has(r.id));
  const cols: Column<Tx>[] = [
    { key: "sel", header: "", className: "w-10", render: (t) => <span onClick={(e) => e.stopPropagation()}><Checkbox checked={sel.has(t.id)} onChange={() => toggle(t.id)}><span className="sr-only">Select {t.ref}</span></Checkbox></span> },
    { key: "ref", header: "Reference", render: (t) => <div className="flex items-center gap-3"><TxIcon type={t.type} size={32} /><div><p className="font-mono text-[13px] font-medium">{t.ref}</p><p className="text-[13px] text-muted">{TX_LABEL[t.type]}</p></div></div> },
    { key: "cust", header: "Customer", render: (t) => USERS.find((u) => u.id === t.userId)?.name ?? t.userId },
    { key: "net", header: "Network", render: (t) => <span className="text-ink-2">{t.chain ? CHAINS[t.chain].name : "Bank rail"}</span> },
    { key: "st", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
    { key: "at", header: "Created", render: (t) => <span className="num whitespace-nowrap text-[13px] text-muted">{dateTime(t.createdAt)}</span> },
    { key: "val", header: "Naira value", align: "right", render: (t) => <span className="num text-[13px] text-muted">{ngn(t.ngnValue, 0)}</span> },
    { key: "amt", header: "Amount", align: "right", render: (t) => <span className={cn("num whitespace-nowrap font-medium", amountOf(t).dir === "in" && "text-success")}>{amountOf(t).text}</span> },
  ];
  const counts = (s: string) => all.filter((t) => (s === "attention" ? ["failed", "review", "pending"].includes(t.status) : t.status === s)).length;
  const retry = () => {
    const ids = [...sel].filter((id) => all.find((t) => t.id === id)?.status === "failed");
    if (!ids.length) return toast({ title: "Nothing to retry", body: "Select failed transfers first.", tone: "info" });
    setOverrides((o) => ({ ...o, ...Object.fromEntries(ids.map((i) => [i, "processing" as const])) }));
    setSel(new Set());
    toast({ title: `${ids.length} retries queued`, body: "Idempotency keys are reused." });
  };
  return (
    <>
      <PageHeader title="Transfers" description="Every deposit, conversion, payout and withdrawal across all customers." actions={<Button icon={<Download size={16} />} onClick={() => { const r = sel.size ? all.filter((t) => sel.has(t.id)) : rows; downloadCsv(r, "transfers.csv"); toast({ title: "Export ready", body: `${r.length} rows.` }); }}>Export {sel.size ? "selected" : "CSV"}</Button>} />
      <StatStrip className="mb-6" items={[{ label: "Total transfers", value: all.length }, { label: "Completed", value: all.filter((t) => t.status === "completed").length }, { label: "Need attention", value: counts("attention"), hint: "failed, held or pending" }, { label: "Naira value of all", value: ngn(all.reduce((s, t) => s + t.ngnValue, 0), 0) }]} />
      <Panel pad={false}>
        <Tabs value={tab} onChange={setTab} className="px-3" tabs={[{ id: "all", label: "All", count: all.length }, { id: "attention", label: "Needs attention", count: counts("attention") }, { id: "processing", label: "Processing", count: counts("processing") }, { id: "completed", label: "Completed" }, { id: "failed", label: "Failed", count: counts("failed") }]} />
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Reference, customer or counterparty" className="min-w-[240px] flex-1" />
          <div className="w-48"><Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type" className="h-10"><option value="all">All types</option>{Object.entries(TX_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
          <Checkbox checked={allOn} onChange={(v) => setSel(v ? new Set(rows.map((r) => r.id)) : new Set())}>Select all</Checkbox>
          {sel.size > 0 && <Button size="sm" variant="dark" icon={<RotateCw size={14} />} onClick={retry}>Retry failed ({sel.size})</Button>}
        </Toolbar>
        <DataTable columns={cols} rows={rows} rowKey={(t) => t.id} onRowClick={(t) => router.push(`/admin/transfers/${t.id}`)} dense empty={<EmptyState title="No transfers match" body="Change the filters." />} />
      </Panel>
    </>
  );
}
