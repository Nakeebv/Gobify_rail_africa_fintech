"use client";

import { useState } from "react";
import { ArrowRightLeft, Download, Send } from "lucide-react";
import { AssetMark } from "@/components/marks";
import { TxTable } from "@/components/txui";
import { Button, CopyButton, EmptyState, Field, Input, KV, Modal, Notice, PageHeader, Panel, PinModal, Select, Tabs, useToast } from "@/components/ui";
import { MARKET, MY_TXS, USD_ACCOUNT, USD_ACCOUNT_BALANCE } from "@/lib/data";
import { ngn, usd } from "@/lib/format";

export default function UsdAccountPage() {
  const toast = useToast();
  const [tab, setTab] = useState<"activity" | "statements" | "limits">("activity");
  const [bal, setBal] = useState(USD_ACCOUNT_BALANCE);
  const [modal, setModal] = useState<null | "convert" | "wire" | "add">(null);
  const [pin, setPin] = useState(false);
  const [amt, setAmt] = useState("");
  const [wire, setWire] = useState({ name: "", bank: "", acct: "", routing: "" });
  const a = parseFloat(amt) || 0;
  const rate = MARKET.USD * (1 - 0.013);
  const rows = [
    { k: "Account name", v: USD_ACCOUNT.name },
    { k: "Account number", v: USD_ACCOUNT.number },
    { k: "Routing number", v: USD_ACCOUNT.routing },
    { k: "Bank", v: USD_ACCOUNT.bank },
    { k: "Bank address", v: USD_ACCOUNT.address },
  ];
  const close = () => { setModal(null); setAmt(""); };
  const submit = () => {
    setPin(false);
    if (modal === "convert") toast({ title: "Converted to naira", body: `${usd(a)} became ${ngn(a * rate)}.` });
    else toast({ title: "Wire submitted", body: `${usd(a)} to ${wire.name}. Arrives in 1 to 2 business days.` });
    setBal((b) => b - a);
    close();
  };
  const usdTxs = MY_TXS.filter((t) => t.type === "usd_deposit" || t.type === "card_funding");
  return (
    <>
      <PageHeader title="USD account" description="Receive ACH and wire payments like a US bank account." actions={<><Button variant="dark" onClick={() => setModal("add")}>Add money</Button><Button icon={<ArrowRightLeft size={16} />} onClick={() => setModal("convert")}>Convert to naira</Button><Button icon={<Send size={16} />} onClick={() => setModal("wire")}>Send a wire</Button></>} />
      <div className="mb-6">
        <Notice tone="warn" title="This product is not available yet">
          The USD account is outside the current release. The details below are samples; no account
          number has been issued and no wire can be received or sent.
        </Notice>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <Panel>
            <div className="flex items-center gap-4">
              <AssetMark sym="USD" size={48} />
              <div>
                <p className="text-sm text-muted">Available balance</p>
                <p className="num font-display text-[38px] font-semibold leading-none">{usd(bal)}</p>
              </div>
            </div>
            <p className="num mt-4 text-sm text-muted">Worth about {ngn(bal * rate)} at today’s rate.</p>
          </Panel>
          <Panel title="Account details" description="Share these to get paid." action={<CopyButton text={rows.map((r) => `${r.k}: ${r.v}`).join("\n")} label="Copy all" />} pad={false}>
            <dl className="divide-y divide-rule px-5">
              {rows.map((r) => (
                <div key={r.k} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <dt className="text-[13px] text-muted">{r.k}</dt>
                    <dd className="num font-medium">{r.v}</dd>
                  </div>
                  <CopyButton text={r.v} compact label={`Copy ${r.k}`} />
                </div>
              ))}
            </dl>
          </Panel>
          <Notice tone="info">These are sample details for the sandbox. Real account numbers are issued by our partner bank after Tier 2 approval.</Notice>
        </div>
        <Panel pad={false}>
          <Tabs tabs={[{ id: "activity", label: "Activity" }, { id: "statements", label: "Statements" }, { id: "limits", label: "Limits" }]} value={tab} onChange={setTab} className="px-3" />
          {tab === "activity" && <TxTable rows={usdTxs} base="/app/transfers" empty={<EmptyState title="No activity yet" />} />}
          {tab === "statements" && (
            <ul className="divide-y divide-rule">
              {["June 2026", "May 2026", "April 2026"].map((m) => (
                <li key={m} className="flex items-center justify-between px-5 py-4">
                  <p className="font-medium">{m}</p>
                  <Button size="sm" icon={<Download size={14} />} onClick={() => toast({ title: "Statement downloaded", body: `${m}.pdf` })}>Download</Button>
                </li>
              ))}
            </ul>
          )}
          {tab === "limits" && (
            <div className="p-5">
              <KV rows={[{ k: "Single incoming wire", v: "$50,000" }, { k: "Daily outgoing wire", v: "$10,000" }, { k: "Monthly incoming", v: "$150,000" }, { k: "Deposit fee", v: "0.5%" }, { k: "Wire out fee", v: "$15" }]} />
            </div>
          )}
        </Panel>
      </div>

      <Modal open={modal === "add"} onClose={close} title="Add money" description="Ask the sender to use these details." footer={<Button variant="dark" onClick={close}>Done</Button>}>
        <ol className="space-y-3 text-sm text-ink-2">
          <li>1. Share the account and routing number from this page.</li>
          <li>2. The sender pays by ACH (1 to 3 days) or wire (same day).</li>
          <li>3. We screen the payment, then credit your balance and notify you.</li>
        </ol>
        <div className="mt-4"><Notice tone="warn">The sender name must match your name on file or the payment is returned.</Notice></div>
      </Modal>
      <Modal
        open={modal === "convert"}
        onClose={close}
        title="Convert USD to naira"
        footer={<><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="dark" disabled={a < 10 || a > bal} onClick={() => setPin(true)}>Convert</Button></>}
      >
        <div className="space-y-4">
          <Field label="Amount in USD" error={a > bal ? "More than your balance." : ""}><Input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} className="num" placeholder="100" /></Field>
          <KV rows={[{ k: "Rate", v: `${ngn(rate)} per $1` }, { k: "You receive", v: <span className="font-display text-lg">{ngn(a * rate)}</span> }]} />
        </div>
      </Modal>
      <Modal
        open={modal === "wire"}
        onClose={close}
        title="Send a wire"
        footer={<><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="dark" disabled={!wire.name || wire.acct.length < 6 || a < 50 || a + 15 > bal} onClick={() => setPin(true)}>Send {usd(a)}</Button></>}
      >
        <div className="space-y-4">
          <Field label="Recipient name"><Input value={wire.name} onChange={(e) => setWire({ ...wire, name: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Account number"><Input value={wire.acct} onChange={(e) => setWire({ ...wire, acct: e.target.value.replace(/\D/g, "") })} className="num" /></Field>
            <Field label="Routing number"><Input value={wire.routing} onChange={(e) => setWire({ ...wire, routing: e.target.value.replace(/\D/g, "").slice(0, 9) })} className="num" /></Field>
          </div>
          <Field label="Bank name"><Input value={wire.bank} onChange={(e) => setWire({ ...wire, bank: e.target.value })} /></Field>
          <Field label="Amount in USD" hint="Wire fee $15. Minimum $50."><Input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} className="num" /></Field>
          <Field label="Purpose"><Select defaultValue="services"><option value="services">Payment for services</option><option value="family">Family support</option><option value="goods">Goods</option><option value="other">Other</option></Select></Field>
        </div>
      </Modal>
      <PinModal open={pin} onClose={() => setPin(false)} onConfirm={submit} />
    </>
  );
}
