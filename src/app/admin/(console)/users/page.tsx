"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Toolbar } from "@/components/admin";
import { Avatar, Badge, Button, DataTable, EmptyState, PageHeader, Panel, SearchInput, Select, StatusBadge, useToast, type Column } from "@/components/ui";
import { USERS, type UserRow } from "@/lib/data";
import { ngn, relTime, usd } from "@/lib/format";

export default function AdminUsers() {
  const router = useRouter();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [kyc, setKyc] = useState("all");
  const [risk, setRisk] = useState("all");
  const rows = useMemo(() => USERS.filter((u) => (status === "all" || u.status === status) && (kyc === "all" || u.kyc === kyc) && (risk === "all" || u.risk === risk) && (u.name + u.email + u.phone + u.id).toLowerCase().includes(q.toLowerCase())), [q, status, kyc, risk]);
  const cols: Column<UserRow>[] = [
    { key: "u", header: "Customer", render: (u) => <div className="flex items-center gap-3"><Avatar name={u.name} size={34} tone="paper" /><div className="min-w-0"><p className="font-medium">{u.name}</p><p className="truncate text-[13px] text-muted">{u.email}</p></div></div> },
    { key: "t", header: "Tier", render: (u) => <Badge tone={u.tier >= 2 ? "success" : "neutral"}>Tier {u.tier}</Badge> },
    { key: "k", header: "KYC", render: (u) => <StatusBadge status={u.kyc} /> },
    { key: "s", header: "Status", render: (u) => <StatusBadge status={u.status} /> },
    { key: "r", header: "Risk", render: (u) => <StatusBadge status={u.risk} /> },
    { key: "v", header: "30 day volume", align: "right", render: (u) => <span className="num">{usd(u.volume30d, 0)}</span> },
    { key: "n", header: "Naira balance", align: "right", render: (u) => <span className="num">{ngn(u.ngn, 0)}</span> },
    { key: "j", header: "Joined", render: (u) => <span className="text-[13px] text-muted">{relTime(u.joined)}</span> },
  ];
  return (
    <>
      <PageHeader title="Customers" description={`${USERS.length} sandbox customers.`} actions={<Button onClick={() => toast({ title: "Export started", body: "Customer list will be emailed to you.", tone: "info" })}>Export list</Button>} />
      <Panel pad={false}>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Name, email, phone or ID" className="min-w-[240px] flex-1" />
          {[
            { v: status, s: setStatus, l: "Status", o: ["active", "suspended", "in review"] },
            { v: kyc, s: setKyc, l: "KYC", o: ["verified", "pending", "rejected"] },
            { v: risk, s: setRisk, l: "Risk", o: ["low", "medium", "high"] },
          ].map((f) => (
            <div key={f.l} className="w-36"><Select value={f.v} onChange={(e) => f.s(e.target.value)} aria-label={f.l} className="h-10"><option value="all">{f.l}: all</option>{f.o.map((o) => <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>)}</Select></div>
          ))}
        </Toolbar>
        <DataTable columns={cols} rows={rows} rowKey={(u) => u.id} onRowClick={(u) => router.push(`/admin/users/${u.id}`)} empty={<EmptyState title="No customers match" />} />
      </Panel>
    </>
  );
}
