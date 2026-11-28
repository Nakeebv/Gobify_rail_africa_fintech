"use client";

import { Check, CircleAlert, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ChainMark } from "@/components/marks";
import { Badge, Button, ConfirmModal, EmptyState, Field, Input, Modal, Notice, PageHeader, Panel, Select, Tabs, Toggle, cn, useToast } from "@/components/ui";
import { BANKS, BANK_RECIPIENTS, CHAINS, CRYPTO_RECIPIENTS, SUPPORTED_ASSETS, type ChainId } from "@/lib/data";
import { relTime, shortAddr } from "@/lib/format";
import { Avatar } from "@/components/ui";

export default function RecipientsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<"bank" | "crypto">("bank");
  const [banks, setBanks] = useState(BANK_RECIPIENTS);
  const [addrs, setAddrs] = useState(CRYPTO_RECIPIENTS);
  const [add, setAdd] = useState(false);
  const [del, setDel] = useState<null | { kind: "bank" | "crypto"; id: string; label: string }>(null);
  // add forms
  const [bank, setBank] = useState(BANKS[0]);
  const [acct, setAcct] = useState("");
  const [name, setName] = useState("");
  const [looking, setLooking] = useState(false);
  const [label, setLabel] = useState("");
  const [sym, setSym] = useState<"USDT" | "USDC">("USDT");
  const [chain, setChain] = useState<ChainId>("tron");
  const [addr, setAddr] = useState("");

  useEffect(() => {
    setName("");
    if (tab !== "bank" || acct.length !== 10) return;
    setLooking(true);
    const t = setTimeout(() => {
      setLooking(false);
      setName(["CHIOMA NNAJI", "IBRAHIM MUSA", "TOLU AKINTOLA", "NKEM EZEANI", "UGO NWOSU"][Number(acct[9]) % 5]);
    }, 900);
    return () => clearTimeout(t);
  }, [acct, bank, tab]);

  const addrOk = addr.length > 0 && CHAINS[chain].test.test(addr);
  const reset = () => {
    setAcct("");
    setName("");
    setLabel("");
    setAddr("");
  };
  const save = () => {
    if (tab === "bank") {
      setBanks((p) => [{ id: `r${Date.now()}`, bank, number: acct, name, last: new Date().toISOString() }, ...p]);
      toast({ title: "Recipient saved", body: `${name}, ${bank}` });
    } else {
      setAddrs((p) => [{ id: `a${Date.now()}`, label: label || "Saved address", chain, address: addr, sym, whitelisted: true }, ...p]);
      toast({ title: "Address whitelisted", body: `${label || shortAddr(addr)} on ${CHAINS[chain].name}` });
    }
    setAdd(false);
    reset();
  };

  return (
    <>
      <PageHeader title="Recipients" description="Saved bank accounts and whitelisted wallet addresses." actions={<Button variant="dark" icon={<Plus size={16} />} onClick={() => setAdd(true)}>Add recipient</Button>} />
      <Tabs tabs={[{ id: "bank", label: "Bank accounts", count: banks.length }, { id: "crypto", label: "Crypto addresses", count: addrs.length }]} value={tab} onChange={setTab} className="mb-6" />
      <Panel pad={false}>
        {tab === "bank" ? (
          banks.length ? (
            <ul className="divide-y divide-rule">
              {banks.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <Avatar name={r.name} tone="paper" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{r.name}</p>
                    <p className="text-[13px] text-muted">{r.bank} {r.number.replace(/^(\d{4})\d+(\d{2})$/, "$1****$2")}, last used {relTime(r.last)}</p>
                  </div>
                  <Button size="sm" href="/app/withdraw">Send</Button>
                  <Button size="sm" variant="ghost" aria-label={`Remove ${r.name}`} icon={<Trash2 size={15} />} onClick={() => setDel({ kind: "bank", id: r.id, label: r.name })} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No bank accounts saved" body="Add one to pay out faster." action={<Button variant="dark" onClick={() => setAdd(true)}>Add a bank account</Button>} />
          )
        ) : addrs.length ? (
          <ul className="divide-y divide-rule">
            {addrs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <span className="flex size-10 items-center justify-center rounded-full bg-paper-2"><ChainMark chain={r.chain} size={22} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-medium">{r.label} <Badge tone={r.whitelisted ? "success" : "neutral"}>{r.whitelisted ? "Whitelisted" : "Not whitelisted"}</Badge></p>
                  <p className="text-[13px] text-muted">{r.sym} on {CHAINS[r.chain].name}, <span className="font-mono">{shortAddr(r.address, 8, 6)}</span></p>
                </div>
                <div className="flex items-center gap-2 text-[13px] text-muted">
                  Whitelist
                  <Toggle checked={r.whitelisted} label={`Whitelist ${r.label}`} onChange={(v) => setAddrs((p) => p.map((x) => (x.id === r.id ? { ...x, whitelisted: v } : x)))} />
                </div>
                <Button size="sm" href="/app/withdraw">Send</Button>
                <Button size="sm" variant="ghost" aria-label={`Remove ${r.label}`} icon={<Trash2 size={15} />} onClick={() => setDel({ kind: "crypto", id: r.id, label: r.label })} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No addresses saved" action={<Button variant="dark" onClick={() => setAdd(true)}>Add an address</Button>} />
        )}
      </Panel>

      <Modal
        open={add}
        onClose={() => { setAdd(false); reset(); }}
        title={tab === "bank" ? "Add a bank account" : "Add a crypto address"}
        footer={<><Button variant="ghost" onClick={() => { setAdd(false); reset(); }}>Cancel</Button><Button variant="dark" disabled={tab === "bank" ? !name : !addrOk} onClick={save}>Save recipient</Button></>}
      >
        {tab === "bank" ? (
          <div className="space-y-4">
            <Field label="Bank"><Select value={bank} onChange={(e) => setBank(e.target.value)}>{BANKS.map((b) => <option key={b}>{b}</option>)}</Select></Field>
            <Field label="Account number" hint={looking ? "Checking the name..." : "10 digits"}><Input inputMode="numeric" maxLength={10} value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, ""))} className="num" placeholder="0123456789" /></Field>
            {name && <Notice tone="success" title={name}>Account name confirmed.</Notice>}
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Label"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Cold wallet" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Asset"><Select value={sym} onChange={(e) => { const s = e.target.value as "USDT" | "USDC"; setSym(s); setChain(SUPPORTED_ASSETS[s][0]); }}><option>USDT</option><option>USDC</option></Select></Field>
              <Field label="Network"><Select value={chain} onChange={(e) => setChain(e.target.value as ChainId)}>{SUPPORTED_ASSETS[sym].map((c) => <option key={c} value={c}>{CHAINS[c].name}</option>)}</Select></Field>
            </div>
            <Field label="Address"><Input value={addr} onChange={(e) => setAddr(e.target.value.trim())} className="font-mono text-[14px]" placeholder={CHAINS[chain].example} invalid={!!addr && !addrOk} /></Field>
            {addr && <p className={cn("flex items-center gap-2 text-[13px]", addrOk ? "text-success" : "text-error")}>{addrOk ? <Check size={14} /> : <CircleAlert size={14} />}{addrOk ? "Valid address" : CHAINS[chain].hint}</p>}
          </div>
        )}
      </Modal>
      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title="Remove recipient?"
        body={<>{del?.label} will be removed from your saved recipients.</>}
        confirmLabel="Remove"
        danger
        onConfirm={() => {
          if (!del) return;
          if (del.kind === "bank") setBanks((p) => p.filter((x) => x.id !== del.id));
          else setAddrs((p) => p.filter((x) => x.id !== del.id));
          toast({ title: "Recipient removed" });
        }}
      />
    </>
  );
}
