"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { StatStrip } from "@/components/admin";
import { Button, ConfirmModal, DataTable, EmptyState, PageHeader, Panel, StatusBadge, Tabs, useToast, type Column } from "@/components/ui";
import { TXS, USERS, type Tx } from "@/lib/data";
import { dateTime, ngn, relTime } from "@/lib/format";

export default function AdminPayouts() {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [state, setState] = useState<Record<string, Tx["status"]>>({});
  const [confirm, setConfirm] = useState<null | { id: string; kind: "paid" | "reverse" }>(null);
  const all = TXS.filter((t) => t.type === "ngn_payout").map((t) => ({ ...t, status: state[t.id] ?? t.status }));
  const rows = all.filter((t) => tab === "all" || t.status === tab);
  const set = (id: string, s: Tx["status"], title: string) => { setState((p) => ({ ...p, [id]: s })); toast({ title }); };
  const cols: Column<Tx>[] = [
    { key: "ref", header: "Reference", render: (t) => <span className="font-mono text-[13px] font-medium">{t.ref}</span> },
    { key: "c", header: "Customer", render: (t) => USERS.find((u) => u.id === t.userId)?.name },
    { key: "to", header: "Destination", render: (t) => <span className="text-ink-2">{t.counterparty}</span> },
    { key: "s", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
    { key: "p", header: "Partner reference", render: (t) => <span className="font-mono text-[13px] text-muted">{t.status === "failed" ? "none" : `FNC-${t.ref.slice(-5)}`}</span> },
    { key: "a", header: "Age", render: (t) => <span title={dateTime(t.createdAt)} className="text-[13px] text-muted">{relTime(t.createdAt)}</span> },
    { key: "amt", header: "Amount", align: "right", render: (t) => <span className="num font-medium">{ngn(t.amount)}</span> },
    {
      key: "act",
      header: "",
      align: "right",
      render: (t) => (
        <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          {(t.status === "failed" || t.status === "processing") && <Button size="sm" onClick={() => set(t.id, "processing", `Retry queued for ${t.ref}`)}>Retry</Button>}
          {t.status === "processing" && <Button size="sm" onClick={() => setConfirm({ id: t.id, kind: "paid" })}>Mark paid</Button>}
          {t.status === "failed" && <Button size="sm" variant="ghost" onClick={() => setConfirm({ id: t.id, kind: "reverse" })}>Reverse</Button>}
        </div>
      ),
    },
  ];
  return (
    <>
      <PageHeader title="Naira payouts" description="Payouts from the business account to customers' banks." actions={<Button variant="dark" onClick={() => toast({ title: "Float top up requested", body: "Finance will move funds to Fincra.", tone: "info" })}>Top up float</Button>} />
      <StatStrip className="mb-6" items={[{ label: "Payout float", value: ngn(96372500, 0), hint: "at Fincra, test" }, { label: "In flight", value: ngn(all.filter((t) => t.status === "processing").reduce((s, t) => s + t.amount, 0), 0) }, { label: "Failed today", value: all.filter((t) => t.status === "failed").length }, { label: "Success rate", value: `${Math.round((all.filter((t) => t.status === "completed").length / all.length) * 100)}%` }]} />
      <Panel pad={false}>
        <Tabs value={tab} onChange={setTab} className="px-3" tabs={[{ id: "all", label: "All", count: all.length }, { id: "processing", label: "Processing" }, { id: "failed", label: "Failed" }, { id: "completed", label: "Completed" }, { id: "reversed", label: "Reversed" }]} />
        <DataTable columns={cols} rows={rows} rowKey={(t) => t.id} onRowClick={(t) => router.push(`/admin/transfers/${t.id}`)} empty={<EmptyState title="No payouts here" />} />
      </Panel>
      <ConfirmModal open={confirm?.kind === "paid"} onClose={() => setConfirm(null)} title="Mark as paid manually?" body="Only do this after you have seen the credit on the partner statement. The ledger will close the payout." confirmLabel="Mark paid" onConfirm={() => confirm && set(confirm.id, "completed", "Marked as paid")} />
      <ConfirmModal open={confirm?.kind === "reverse"} onClose={() => setConfirm(null)} title="Reverse to the customer?" body="The naira returns to the customer's balance and a reversing journal is booked." danger confirmLabel="Reverse" onConfirm={() => confirm && set(confirm.id, "reversed", "Payout reversed")} />
    </>
  );
}
