"use client";

import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { TxTable } from "@/components/txui";
import { Button, EmptyState, PageHeader, Panel, SearchInput, Select, Stat, useToast } from "@/components/ui";
import { downloadCsv } from "@/lib/csv";
import { BRAND } from "@/lib/brand";
import { MY_TXS, TX_LABEL } from "@/lib/data";
import { ngn } from "@/lib/format";

export default function TransfersPage() {
  const toast = useToast();
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(10);
  const rows = useMemo(() => MY_TXS.filter((t) => (type === "all" || t.type === type) && (status === "all" || t.status === status) && (t.ref + t.counterparty + TX_LABEL[t.type]).toLowerCase().includes(q.toLowerCase())), [type, status, q]);
  const done = rows.filter((t) => t.status === "completed");
  return (
    <>
      <PageHeader
        title="Transfers"
        description="Every deposit, conversion, payout and card top up."
        actions={
          <Button icon={<Download size={16} />} onClick={() => { downloadCsv(rows, `${BRAND.name.toLowerCase()}-transfers.csv`); toast({ title: "Export ready", body: `${rows.length} rows saved as CSV.` }); }}>
            Export CSV
          </Button>
        }
      />
      <div className="mb-6 grid gap-6 rounded-panel border border-rule bg-surface p-5 sm:grid-cols-3">
        <Stat label="Transfers shown" value={rows.length} />
        <Stat label="Completed" value={done.length} />
        <Stat label="Naira value of completed" value={ngn(done.reduce((s, t) => s + t.ngnValue, 0), 0)} />
      </div>
      <Panel pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-rule p-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); setShown(10); }} placeholder="Search reference or name" className="min-w-[220px] flex-1" />
          <div className="w-44">
            <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type" className="h-10">
              <option value="all">All types</option>
              {Object.entries(TX_LABEL).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </Select>
          </div>
          <div className="w-40">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="h-10">
              <option value="all">All statuses</option>
              {["completed", "pending", "confirming", "processing", "failed", "reversed", "review"].map((s) => (
                <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
              ))}
            </Select>
          </div>
          {(type !== "all" || status !== "all" || q) && (
            <Button variant="ghost" size="sm" onClick={() => { setType("all"); setStatus("all"); setQ(""); }}>Clear filters</Button>
          )}
        </div>
        <TxTable rows={rows.slice(0, shown)} base="/app/transfers" empty={<EmptyState title="No transfers match" body="Try a different filter or search." action={<Button onClick={() => { setType("all"); setStatus("all"); setQ(""); }}>Clear filters</Button>} />} />
        {rows.length > shown && (
          <div className="border-t border-rule p-4 text-center">
            <Button onClick={() => setShown((s) => s + 10)}>Show more</Button>
          </div>
        )}
      </Panel>
    </>
  );
}
