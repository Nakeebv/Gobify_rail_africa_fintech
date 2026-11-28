"use client";

import { useRouter } from "next/navigation";
import { Play, Upload } from "lucide-react";
import { useState } from "react";
import { StatStrip } from "@/components/admin";
import { Badge, Button, DataTable, Field, Modal, Notice, PageHeader, Panel, Select, StatusBadge, useToast, type Column } from "@/components/ui";
import { BALANCE_CHECKS, BREAKS, RECON_RUNS, type BalanceCheck, type ReconRun } from "@/lib/data";
import { dateOnly, ngn, num, relTime } from "@/lib/format";

export default function ReconciliationPage() {
  const router = useRouter();
  const toast = useToast();
  const [runs, setRuns] = useState<ReconRun[]>(RECON_RUNS);
  const [running, setRunning] = useState(false);
  const [upload, setUpload] = useState(false);
  const [file, setFile] = useState("");
  const [src, setSrc] = useState("Fincra payouts");
  const open = BREAKS.filter((b) => b.status !== "resolved" && b.status !== "written off").length;
  const last = runs[0];

  const run = () => {
    setRunning(true);
    setTimeout(() => {
      setRunning(false);
      setRuns((p) => [{ id: "rc_0714", date: "2026-07-14", status: "matched", items: 187, matched: 187, breaks: 0, diffNgn: 0, finished: new Date("2026-07-14T10:32:00Z").toISOString() }, ...p]);
      toast({ title: "Reconciliation complete", body: "187 items checked, all matched so far today." });
    }, 1800);
  };

  const runCols: Column<ReconRun>[] = [
    { key: "d", header: "Business day", render: (r) => <span className="font-medium">{dateOnly(r.date)}</span> },
    { key: "s", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "i", header: "Items", align: "right", render: (r) => <span className="num">{num(r.items)}</span> },
    { key: "m", header: "Matched", align: "right", render: (r) => <span className="num">{num(r.matched)}</span> },
    { key: "b", header: "Breaks", align: "right", render: (r) => (r.breaks ? <Badge tone="error">{r.breaks}</Badge> : <span className="num text-muted">0</span>) },
    { key: "x", header: "Unmatched value", align: "right", render: (r) => <span className="num">{ngn(r.diffNgn, 0)}</span> },
    { key: "f", header: "Finished", render: (r) => <span className="text-[13px] text-muted">{relTime(r.finished)}</span> },
  ];
  const balCols: Column<BalanceCheck>[] = [
    { key: "a", header: "Account", render: (b) => <div><p className="font-medium">{b.account}</p><p className="text-[13px] text-muted">{b.provider}</p></div> },
    { key: "l", header: "Our ledger", align: "right", render: (b) => <span className="num">{num(b.ledger, 2)} {b.currency}</span> },
    { key: "p", header: "Provider says", align: "right", render: (b) => <span className="num">{num(b.provider_balance, 2)} {b.currency}</span> },
    { key: "d", header: "Difference", align: "right", render: (b) => { const d = b.provider_balance - b.ledger; return d === 0 ? <Badge tone="success">Matched</Badge> : <Badge tone="error">{d > 0 ? "+" : ""}{num(d, 2)} {b.currency}</Badge>; } },
  ];
  return (
    <>
      <PageHeader
        title="Reconciliation"
        description="Our ledger against every provider, each morning and on demand."
        actions={<><Button icon={<Upload size={16} />} onClick={() => setUpload(true)}>Upload statement</Button><Button variant="primary" icon={<Play size={16} />} loading={running} onClick={run}>Run now</Button></>}
      />
      <StatStrip className="mb-6" items={[{ label: "Last run", value: dateOnly(last.date), hint: <StatusBadge status={last.status} /> }, { label: "Match rate", value: `${((last.matched / last.items) * 100).toFixed(1)}%`, hint: `${last.matched} of ${last.items}` }, { label: "Open breaks", value: open, hint: "across the last 7 days" }, { label: "Unmatched value", value: ngn(RECON_RUNS.reduce((s, r) => s + r.diffNgn, 0), 0) }]} />
      {open > 0 && <div className="mb-6"><Notice tone="warn" title={`${open} breaks need an owner`} action={<Button size="sm" onClick={() => router.push("/admin/reconciliation/rc_0713")}>Review latest breaks</Button>}>Unresolved breaks older than one business day are escalated to the owner.</Notice></div>}
      <div className="space-y-6">
        <Panel title="Provider balance check" description="Live balances compared with the ledger" pad={false}>
          <DataTable columns={balCols} rows={BALANCE_CHECKS} rowKey={(b) => b.account} dense />
        </Panel>
        <Panel title="Daily runs" pad={false}>
          <DataTable columns={runCols} rows={runs} rowKey={(r) => r.id} onRowClick={(r) => router.push(`/admin/reconciliation/${r.id}`)} />
        </Panel>
      </div>
      <Modal open={upload} onClose={() => setUpload(false)} title="Upload a provider statement" description="Match a CSV statement against the ledger for the same period." footer={<><Button variant="ghost" onClick={() => setUpload(false)}>Cancel</Button><Button variant="dark" disabled={!file} onClick={() => { setUpload(false); setFile(""); toast({ title: "Statement queued", body: "Matching starts now. You will be notified." }); }}>Start matching</Button></>}>
        <div className="space-y-4">
          <Field label="Source"><Select value={src} onChange={(e) => setSrc(e.target.value)}>{["Fincra payouts", "Blockradar deposits", "Yellow Card liquidity", "Bridgecard funding", "Partner bank"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <label className="flex cursor-pointer items-center gap-4 rounded-ctl border border-dashed border-ink-2/40 px-4 py-5 text-sm hover:bg-paper-2"><Upload size={20} className="text-muted" /><span className="min-w-0 flex-1 font-medium">{file || "Choose a CSV file"}</span><input type="file" accept=".csv" className="sr-only" onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} /></label>
        </div>
      </Modal>
    </>
  );
}
