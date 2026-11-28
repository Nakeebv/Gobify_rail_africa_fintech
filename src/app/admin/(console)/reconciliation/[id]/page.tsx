"use client";

import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { StatStrip } from "@/components/admin";
import { Badge, Button, DataTable, Drawer, EmptyState, Field, KV, Notice, PageHeader, Panel, Select, StatusBadge, Textarea, Timeline, useToast, type Column } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { BREAKS, RECON_RUNS, type Break } from "@/lib/data";
import { dateOnly, num, relTime } from "@/lib/format";

export default function ReconRunPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const run = RECON_RUNS.find((r) => r.id === id);
  const [list, setList] = useState<Break[]>(() => BREAKS.filter((b) => b.runId === id));
  const [open, setOpen] = useState<string | null>(null);
  const [mode, setMode] = useState<"view" | "writeoff" | "match">("view");
  const [reason, setReason] = useState("rounding");
  const [note, setNote] = useState("");
  const [cand, setCand] = useState("");
  const b = list.find((x) => x.id === open);

  if (!run)
    return (
      <Panel>
        <EmptyState title="Run not found" action={<Button href="/admin/reconciliation">Back to reconciliation</Button>} />
      </Panel>
    );

  const upd = (bid: string, patch: Partial<Break>, title: string) => {
    setList((p) => p.map((x) => (x.id === bid ? { ...x, ...patch } : x)));
    toast({ title });
    setMode("view");
    setNote("");
  };
  const cols: Column<Break>[] = [
    { key: "k", header: "Break", render: (x) => <div><p className="font-medium">{x.kind}</p><p className="text-[13px] text-muted">{x.source}</p></div> },
    { key: "r", header: "Reference", render: (x) => <span className="font-mono text-[13px]">{x.ref}</span> },
    { key: "l", header: "Ledger", align: "right", render: (x) => <span className="num">{num(x.ledger, 2)} {x.currency}</span> },
    { key: "p", header: "Provider", align: "right", render: (x) => <span className="num">{num(x.provider, 2)} {x.currency}</span> },
    { key: "d", header: "Difference", align: "right", render: (x) => <Badge tone={x.provider - x.ledger === 0 ? "neutral" : "error"}>{num(x.provider - x.ledger, 2)}</Badge> },
    { key: "s", header: "Status", render: (x) => <StatusBadge status={x.status} /> },
    { key: "a", header: "Owner", render: (x) => <span className="text-[13px] text-ink-2">{x.assignee}</span> },
  ];
  const openCount = list.filter((x) => x.status === "open" || x.status === "investigating" || x.status === "escalated").length;

  return (
    <>
      <PageHeader back={<Button variant="ghost" size="sm" href="/admin/reconciliation" icon={<ArrowLeft size={16} />}>Reconciliation</Button>} title={`Run for ${dateOnly(run.date)}`} description={`${run.id}, finished ${relTime(run.finished)}`} actions={<><StatusBadge status={run.status} /><Button onClick={() => toast({ title: "Report exported", body: `${run.id}.csv` })}>Export report</Button><Button variant="dark" disabled={openCount > 0} onClick={() => toast({ title: "Run signed off", body: "Recorded in the audit log." })}>Sign off run</Button></>} />
      <StatStrip className="mb-6" items={[{ label: "Items checked", value: num(run.items) }, { label: "Matched", value: num(run.matched) }, { label: "Breaks", value: list.length }, { label: "Still open", value: openCount }]} />
      {list.length === 0 ? (
        <Panel><EmptyState title="Clean run" body="Every item matched. Nothing to resolve." /></Panel>
      ) : (
        <Panel title="Breaks" description="Select a row to investigate and resolve it." pad={false}>
          <DataTable columns={cols} rows={list} rowKey={(x) => x.id} onRowClick={(x) => { setOpen(x.id); setMode("view"); }} />
        </Panel>
      )}
      <Drawer
        open={!!b}
        onClose={() => setOpen(null)}
        title={b?.kind ?? ""}
        description={b ? `${b.source}, ${b.ref}` : ""}
        footer={
          b && mode === "view" ? (
            <>
              <Button onClick={() => upd(b.id, { assignee: "Kemi A.", status: "investigating" }, "Assigned to you")}>Take it</Button>
              <Button onClick={() => upd(b.id, { status: "escalated" }, "Escalated to the owner")}>Escalate</Button>
              <Button onClick={() => setMode("match")}>Match manually</Button>
              <Button onClick={() => setMode("writeoff")}>Write off</Button>
              <Button variant="dark" onClick={() => upd(b.id, { status: "resolved" }, "Break resolved")}>Resolve</Button>
            </>
          ) : b ? (
            <>
              <Button variant="ghost" onClick={() => setMode("view")}>Back</Button>
              {mode === "writeoff" ? (
                <Button variant="danger" disabled={!note} onClick={() => upd(b.id, { status: "written off", note: `Written off: ${note}` }, "Written off with a reversing journal")}>Write off</Button>
              ) : (
                <Button variant="dark" disabled={!cand} onClick={() => upd(b.id, { status: "resolved", note: `Matched to ${cand}` }, "Matched and resolved")}>Match</Button>
              )}
            </>
          ) : null
        }
      >
        {b && mode === "view" && (
          <div className="space-y-6">
            <KV rows={[{ k: "Status", v: <StatusBadge status={b.status} /> }, { k: "Ledger", v: `${num(b.ledger, 2)} ${b.currency}` }, { k: "Provider", v: `${num(b.provider, 2)} ${b.currency}` }, { k: "Difference", v: `${num(b.provider - b.ledger, 2)} ${b.currency}` }, { k: "Owner", v: b.assignee }, { k: "Opened", v: relTime(b.opened) }]} />
            <Notice tone="info" title="What we found">{b.note}</Notice>
            <div>
              <p className="mb-3 font-display font-semibold">History</p>
              <Timeline items={[{ title: "Break detected by the nightly run", time: relTime(b.opened), state: "done" }, { title: b.assignee === "Unassigned" ? "Waiting for an owner" : `Assigned to ${b.assignee}`, state: b.assignee === "Unassigned" ? "current" : "done" }, { title: "Resolved", state: b.status === "resolved" || b.status === "written off" ? "done" : "todo" }]} />
            </div>
          </div>
        )}
        {b && mode === "writeoff" && (
          <div className="space-y-4">
            <Notice tone="warn">A write-off books a loss to the ledger and needs a reason on record.</Notice>
            <Field label="Reason"><Select value={reason} onChange={(e) => setReason(e.target.value)}><option value="rounding">FX or rounding</option><option value="fee">Unbooked provider fee</option><option value="provider">Provider error, claim filed</option><option value="other">Other</option></Select></Field>
            <Field label="Note for the audit log"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What happened and who approved it" /></Field>
          </div>
        )}
        {b && mode === "match" && (
          <div className="space-y-4">
            <Field label="Candidate on the other side" hint="Items with the same amount within 48 hours"><Select value={cand} onChange={(e) => setCand(e.target.value)}><option value="">Choose a transaction</option><option value={`${BRAND.refPrefix}-9QX4-30`}>{`${BRAND.refPrefix}-9QX4-30`}, same amount</option><option value={`${BRAND.refPrefix}-4TT2-18`}>{`${BRAND.refPrefix}-4TT2-18`}, off by 50</option><option value="0x77aB...91e2">0x77aB...91e2, next day</option></Select></Field>
          </div>
        )}
      </Drawer>
    </>
  );
}
