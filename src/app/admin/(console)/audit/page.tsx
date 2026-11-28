"use client";

import { useState } from "react";
import { Toolbar } from "@/components/admin";
import { Avatar, Button, DataTable, EmptyState, PageHeader, Panel, SearchInput, Select, useToast, type Column } from "@/components/ui";
import { AUDIT } from "@/lib/data";
import { dateTime } from "@/lib/format";

type Row = (typeof AUDIT)[number];

export default function AuditPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("all");
  const rows = AUDIT.filter((a) => (actor === "all" || a.actor === actor) && (a.action + a.target).toLowerCase().includes(q.toLowerCase()));
  const cols: Column<Row>[] = [
    { key: "a", header: "Who", render: (a) => <div className="flex items-center gap-2.5"><Avatar name={a.actor} size={28} /><span className="font-medium">{a.actor}</span></div> },
    { key: "w", header: "What", render: (a) => a.action },
    { key: "t", header: "On", render: (a) => <span className="text-ink-2">{a.target}</span> },
    { key: "i", header: "IP address", render: (a) => <span className="font-mono text-[13px] text-muted">{a.ip}</span> },
    { key: "d", header: "When", render: (a) => <span className="num whitespace-nowrap text-[13px] text-muted">{dateTime(a.at)}</span> },
  ];
  return (
    <>
      <PageHeader title="Audit log" description="Every staff action is recorded and cannot be edited." actions={<Button onClick={() => toast({ title: "Audit export started", body: "A signed CSV will be emailed to you.", tone: "info" })}>Export log</Button>} />
      <Panel pad={false}>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search actions" className="min-w-[240px] flex-1" />
          <div className="w-48"><Select value={actor} onChange={(e) => setActor(e.target.value)} aria-label="Team member" className="h-10"><option value="all">Everyone</option>{[...new Set(AUDIT.map((a) => a.actor))].map((a) => <option key={a}>{a}</option>)}</Select></div>
        </Toolbar>
        <DataTable columns={cols} rows={rows} rowKey={(a) => a.id} empty={<EmptyState title="No entries match" />} />
      </Panel>
    </>
  );
}
