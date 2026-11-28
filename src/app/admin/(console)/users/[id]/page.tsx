"use client";

import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { ChainMark } from "@/components/marks";
import { TxTable } from "@/components/txui";
import { Avatar, Badge, Button, ConfirmModal, CopyButton, EmptyState, Field, KV, Modal, PageHeader, Panel, Select, StatusBadge, Tabs, Textarea, useToast } from "@/components/ui";
import { CHAINS, TXS, USERS, WALLETS } from "@/lib/data";
import { dateOnly, ngn, shortAddr, usd } from "@/lib/format";

export default function AdminUserDetail() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const u = USERS.find((x) => x.id === id);
  const [tab, setTab] = useState("overview");
  const [status, setStatus] = useState(u?.status ?? "active");
  const [confirm, setConfirm] = useState<null | "suspend" | "reinstate" | "logout" | "pin">(null);
  const [limits, setLimits] = useState(false);
  const [tier, setTier] = useState(String(u?.tier ?? 1));
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState([{ by: "Sade Williams", at: "12 Jul 2026", text: "Asked for source of funds after large USDT deposit. Customer replied with invoices." }]);
  if (!u)
    return (
      <Panel>
        <EmptyState title="Customer not found" action={<Button href="/admin/users">Back to customers</Button>} />
      </Panel>
    );
  const txs = TXS.filter((t) => t.userId === u.id);
  return (
    <>
      <PageHeader
        back={<Button variant="ghost" size="sm" href="/admin/users" icon={<ArrowLeft size={16} />}>Customers</Button>}
        title={<span className="flex items-center gap-4"><Avatar name={u.name} size={52} />{u.name}</span>}
        description={`${u.id}, ${u.email}, ${u.phone}`}
        actions={<><Button onClick={() => setLimits(true)}>Change tier</Button>{status === "suspended" ? <Button variant="dark" onClick={() => setConfirm("reinstate")}>Reinstate</Button> : <Button variant="danger" onClick={() => setConfirm("suspend")}>Suspend</Button>}</>}
      />
      <Tabs value={tab} onChange={setTab} className="mb-6" tabs={[{ id: "overview", label: "Overview" }, { id: "transfers", label: "Transfers", count: txs.length }, { id: "wallets", label: "Wallets" }, { id: "notes", label: "Notes", count: notes.length }]} />
      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Profile">
            <KV rows={[{ k: "Status", v: <StatusBadge status={status} /> }, { k: "KYC", v: <StatusBadge status={u.kyc} /> }, { k: "Tier", v: `Tier ${u.tier}` }, { k: "Risk rating", v: <StatusBadge status={u.risk} /> }, { k: "Joined", v: dateOnly(u.joined) }, { k: "Last device", v: u.device }]} />
          </Panel>
          <Panel title="Balances and activity">
            <KV rows={[{ k: "Naira balance", v: ngn(u.ngn) }, { k: "30 day volume", v: usd(u.volume30d, 0) }, { k: "Transfers on file", v: String(txs.length) }, { k: "Open alerts", v: u.risk === "high" ? <Badge tone="error">1 high</Badge> : "None" }]} />
            <div className="mt-5 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setConfirm("logout")}>Force log out</Button>
              <Button size="sm" onClick={() => setConfirm("pin")}>Reset PIN</Button>
              <Button size="sm" href="/admin/compliance">View alerts</Button>
            </div>
          </Panel>
        </div>
      )}
      {tab === "transfers" && <Panel pad={false}><TxTable rows={txs} base="/admin/transfers" admin empty={<EmptyState title="No transfers yet" />} /></Panel>}
      {tab === "wallets" && (
        <Panel title="Child addresses" description="Each address carries this customer's ID as metadata so webhooks map back to them." pad={false}>
          <ul className="divide-y divide-rule">
            {WALLETS.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <ChainMark chain={w.chain} size={26} />
                <div className="min-w-0 flex-1"><p className="font-medium">{w.sym} on {CHAINS[w.chain].name}</p><p className="font-mono text-[13px] text-muted">{shortAddr(w.address, 10, 8)}</p></div>
                <Badge>userId {u.id}</Badge>
                <CopyButton text={w.address} compact label="Copy address" />
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {tab === "notes" && (
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <Panel title="Internal notes" pad={false}>
            <ul className="divide-y divide-rule">{notes.map((n, i) => <li key={i} className="px-5 py-4"><p className="text-sm">{n.text}</p><p className="mt-1 text-[13px] text-muted">{n.by}, {n.at}</p></li>)}</ul>
          </Panel>
          <Panel title="Add a note"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Visible to staff only" /><Button variant="dark" className="mt-3" disabled={!note} onClick={() => { setNotes((p) => [{ by: "Kemi Adebayo", at: "14 Jul 2026", text: note }, ...p]); setNote(""); toast({ title: "Note added" }); }}>Save note</Button></Panel>
        </div>
      )}
      <ConfirmModal open={confirm === "suspend"} onClose={() => setConfirm(null)} danger title="Suspend this customer?" body="They cannot log in, convert or withdraw. Pending payouts are held." confirmLabel="Suspend" onConfirm={() => { setStatus("suspended"); toast({ title: `${u.name} suspended`, tone: "info" }); }} />
      <ConfirmModal open={confirm === "reinstate"} onClose={() => setConfirm(null)} title="Reinstate this customer?" body="Access returns immediately." confirmLabel="Reinstate" onConfirm={() => { setStatus("active"); toast({ title: `${u.name} reinstated` }); }} />
      <ConfirmModal open={confirm === "logout"} onClose={() => setConfirm(null)} title="Force log out?" body="Every active session ends." confirmLabel="Log out" onConfirm={() => toast({ title: "Sessions ended" })} />
      <ConfirmModal open={confirm === "pin"} onClose={() => setConfirm(null)} title="Reset transaction PIN?" body="The customer must set a new PIN with an SMS code." confirmLabel="Reset PIN" onConfirm={() => toast({ title: "PIN reset sent" })} />
      <Modal open={limits} onClose={() => setLimits(false)} title="Change tier" footer={<><Button variant="ghost" onClick={() => setLimits(false)}>Cancel</Button><Button variant="dark" onClick={() => { setLimits(false); toast({ title: `Tier set to ${tier}`, body: "Recorded in the audit log." }); }}>Save</Button></>}>
        <Field label="Tier"><Select value={tier} onChange={(e) => setTier(e.target.value)}><option value="0">Tier 0, blocked</option><option value="1">Tier 1, Starter</option><option value="2">Tier 2, Standard</option><option value="3">Tier 3, Pro</option></Select></Field>
      </Modal>
    </>
  );
}
