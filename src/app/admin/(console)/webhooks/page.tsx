"use client";

import { useState } from "react";
import { Toolbar } from "@/components/admin";
import { Badge, Button, CopyButton, DataTable, Drawer, Field, KV, Modal, PageHeader, Panel, Select, useToast, type Column } from "@/components/ui";
import { WEBHOOKS } from "@/lib/data";
import { relTime, timeOnly } from "@/lib/format";

type Hook = (typeof WEBHOOKS)[number];

export default function WebhooksPage() {
  const toast = useToast();
  const [prov, setProv] = useState("all");
  const [ok, setOk] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [test, setTest] = useState(false);
  const [evt, setEvt] = useState("deposit.confirmed");
  const [list, setList] = useState<Hook[]>(WEBHOOKS);
  const h = list.find((x) => x.id === open);
  const rows = list.filter((w) => (prov === "all" || w.provider === prov) && (ok === "all" || (ok === "ok" ? w.code < 300 : w.code >= 300)));
  const cols: Column<Hook>[] = [
    { key: "p", header: "Provider", render: (w) => <span className="font-medium">{w.provider}</span> },
    { key: "e", header: "Event", render: (w) => <span className="font-mono text-[13px]">{w.event}</span> },
    { key: "c", header: "Response", render: (w) => <Badge tone={w.code < 300 ? "success" : "error"}>{w.code}</Badge> },
    { key: "s", header: "Signature", render: (w) => <Badge tone={w.signature === "valid" ? "success" : "error"}>{w.signature === "valid" ? "Valid" : "Invalid"}</Badge> },
    { key: "a", header: "Attempt", align: "right", render: (w) => <span className="num">{w.attempt}</span> },
    { key: "r", header: "Reference", render: (w) => <span className="font-mono text-[13px] text-muted">{w.ref}</span> },
    { key: "t", header: "Received", render: (w) => <span className="text-[13px] text-muted">{relTime(w.at)}</span> },
  ];
  const payload = h ? JSON.stringify({ event: h.event, data: { reference: h.ref, userId: "u_01", asset: "USDT", chain: "tron", amount: "250.00", confirmations: h.event.includes("confirmed") ? 20 : 14, idempotencyKey: `${h.id}-${h.ref}` }, createdAt: h.at }, null, 2) : "";
  return (
    <>
      <PageHeader title="Webhooks" description="Events from providers. Each is signature checked, deduplicated by idempotency key, then applied once." actions={<Button variant="dark" onClick={() => setTest(true)}>Send test event</Button>} />
      <Panel pad={false}>
        <Toolbar>
          <div className="w-44"><Select value={prov} onChange={(e) => setProv(e.target.value)} aria-label="Provider" className="h-10"><option value="all">All providers</option>{["Blockradar", "Fincra", "Bridgecard", "Smile ID"].map((p) => <option key={p}>{p}</option>)}</Select></div>
          <div className="w-44"><Select value={ok} onChange={(e) => setOk(e.target.value)} aria-label="Outcome" className="h-10"><option value="all">All outcomes</option><option value="ok">Accepted</option><option value="bad">Failed</option></Select></div>
          <p className="ml-auto text-[13px] text-muted">{rows.length} events</p>
        </Toolbar>
        <DataTable columns={cols} rows={rows} rowKey={(w) => w.id} onRowClick={(w) => setOpen(w.id)} dense />
      </Panel>
      <Drawer open={!!h} onClose={() => setOpen(null)} title={h?.event ?? ""} description={h ? `${h.provider}, received at ${timeOnly(h.at)}` : ""} footer={h ? <><CopyButton text={payload} label="Copy payload" /><Button variant="dark" onClick={() => { setList((p) => p.map((x) => (x.id === h.id ? { ...x, code: 200, attempt: x.attempt + 1, signature: "valid" } : x))); toast({ title: "Event replayed", body: "Handled once. The idempotency key stopped a double credit." }); setOpen(null); }}>Replay event</Button></> : null}>
        {h && (
          <div className="space-y-5">
            <KV rows={[{ k: "Response", v: <Badge tone={h.code < 300 ? "success" : "error"}>{h.code}</Badge> }, { k: "Signature", v: h.signature === "valid" ? "Valid" : "Invalid, rejected" }, { k: "Attempts", v: String(h.attempt) }]} />
            <pre className="thin-scroll overflow-x-auto rounded-ctl bg-forest p-4 font-mono text-[12.5px] leading-relaxed text-on-forest">{payload}</pre>
          </div>
        )}
      </Drawer>
      <Modal open={test} onClose={() => setTest(false)} title="Send a test event" size="sm" footer={<><Button variant="ghost" onClick={() => setTest(false)}>Cancel</Button><Button variant="dark" onClick={() => { setList((p) => [{ id: `wh_${p.length + 1}`, provider: "Blockradar", event: evt, code: 200, at: new Date("2026-07-14T10:32:00Z").toISOString(), attempt: 1, signature: "valid", ref: "test_event" }, ...p]); setTest(false); toast({ title: "Test event delivered", body: evt }); }}>Send</Button></>}>
        <Field label="Event"><Select value={evt} onChange={(e) => setEvt(e.target.value)}>{["deposit.pending", "deposit.confirmed", "payout.failed", "card.transaction", "kyc.completed"].map((e) => <option key={e}>{e}</option>)}</Select></Field>
      </Modal>
    </>
  );
}
