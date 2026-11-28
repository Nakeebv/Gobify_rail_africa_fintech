"use client";

import { motion } from "framer-motion";
import { Check, CircleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AmountInput, Button, Checkbox, Field, Input, KV, Modal, Notice, PageHeader, Panel, PinModal, Select, Tabs, Timeline, cn } from "@/components/ui";
import { BANKS, BANK_RECIPIENTS, CHAINS, CRYPTO_RECIPIENTS, NGN_BALANCE, WALLETS, type ChainId } from "@/lib/data";
import { crypto, ngn, shortAddr } from "@/lib/format";

const LOOKUP_NAMES = ["ADAEZE OKONKWO", "CHIOMA NNAJI", "IBRAHIM MUSA", "TOLU AKINTOLA", "NKEM EZEANI"];

function NairaForm({ onDone }: { onDone: (d: { amount: string; to: string }) => void }) {
  const [amount, setAmount] = useState("");
  const [rid, setRid] = useState(BANK_RECIPIENTS[0].id);
  const [bank, setBank] = useState(BANKS[0]);
  const [acct, setAcct] = useState("");
  const [name, setName] = useState("");
  const [looking, setLooking] = useState(false);
  const [save, setSave] = useState(true);
  const [note, setNote] = useState("");
  const [review, setReview] = useState(false);
  const [pin, setPin] = useState(false);
  const isNew = rid === "new";
  const rec = BANK_RECIPIENTS.find((r) => r.id === rid);
  const amt = parseFloat(amount) || 0;
  const fee = 50;

  useEffect(() => {
    setName("");
    if (!isNew || acct.length !== 10) return;
    setLooking(true);
    const t = setTimeout(() => {
      setLooking(false);
      setName(LOOKUP_NAMES[Number(acct[9]) % LOOKUP_NAMES.length]);
    }, 900);
    return () => clearTimeout(t);
  }, [acct, bank, isNew]);

  const to = isNew ? `${bank} ${acct}` : `${rec?.bank} ${rec?.number}`;
  const holder = isNew ? name : rec?.name;
  const err = amt > 0 && amt < 1000 ? "Minimum payout is ₦1,000." : amt + fee > NGN_BALANCE ? "That is more than your naira balance." : amt > 5000000 ? "Above your Tier 2 daily limit of ₦5,000,000." : "";
  const ok = amt >= 1000 && !err && !!holder;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <Panel>
        <div className="space-y-5">
          <Field label="Send to">
            <Select value={rid} onChange={(e) => setRid(e.target.value)}>
              {BANK_RECIPIENTS.map((r) => (
                <option key={r.id} value={r.id}>{r.name}, {r.bank} {r.number.slice(-4)}</option>
              ))}
              <option value="new">A new bank account</option>
            </Select>
          </Field>
          {isNew && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Bank">
                <Select value={bank} onChange={(e) => setBank(e.target.value)}>
                  {BANKS.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Account number" hint={looking ? "Checking the name with NIBSS..." : name ? undefined : "10 digits"}>
                <Input inputMode="numeric" maxLength={10} value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, ""))} placeholder="0123456789" className="num" />
              </Field>
              {name && (
                <div className="sm:col-span-2">
                  <Notice tone="success" title={name}>Account name confirmed.</Notice>
                </div>
              )}
              <div className="sm:col-span-2">
                <Checkbox checked={save} onChange={setSave}>Save as a recipient</Checkbox>
              </div>
            </div>
          )}
          <Field label="Amount" error={err}>
            <AmountInput value={amount} onChange={setAmount} unit="NGN" max={NGN_BALANCE} onMax={() => setAmount(String(Math.floor(NGN_BALANCE - fee)))} />
          </Field>
          <p className="-mt-3 text-[13px] text-muted">Available {ngn(NGN_BALANCE)}</p>
          <Field label="Narration (optional)">
            <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={40} placeholder="Rent for July" />
          </Field>
          <Button variant="dark" size="lg" full disabled={!ok} onClick={() => setReview(true)}>Review payout</Button>
        </div>
      </Panel>
      <div className="space-y-6">
        <Panel title="Summary">
          <KV rows={[{ k: "Payout amount", v: ngn(amt) }, { k: "Payout fee", v: ngn(amt > 0 ? fee : 0) }, { k: "Total debited", v: <span className="font-display text-lg">{ngn(amt > 0 ? amt + fee : 0)}</span> }, { k: "Arrives", v: "Within minutes" }]} />
        </Panel>
        <Notice tone="info">If the bank rejects the payout, the full amount returns to your naira balance automatically.</Notice>
      </div>
      <Modal open={review} onClose={() => setReview(false)} title="Review your payout" footer={<><Button variant="ghost" onClick={() => setReview(false)}>Back</Button><Button variant="dark" onClick={() => setPin(true)}>Confirm and enter PIN</Button></>}>
        <KV rows={[{ k: "To", v: holder ?? "" }, { k: "Bank", v: to }, { k: "Amount", v: ngn(amt) }, { k: "Fee", v: ngn(fee) }, ...(note ? [{ k: "Narration", v: note }] : [])]} />
      </Modal>
      <PinModal open={pin} onClose={() => setPin(false)} onConfirm={() => { setPin(false); setReview(false); onDone({ amount: ngn(amt), to: `${holder}, ${to}` }); }} />
    </div>
  );
}

function CryptoForm({ onDone }: { onDone: (d: { amount: string; to: string }) => void }) {
  const [wid, setWid] = useState(WALLETS[0].id);
  const [amount, setAmount] = useState("");
  const [addr, setAddr] = useState("");
  const [save, setSave] = useState(false);
  const [review, setReview] = useState(false);
  const [pin, setPin] = useState(false);
  const w = WALLETS.find((x) => x.id === wid)!;
  const c = CHAINS[w.chain];
  const amt = parseFloat(amount) || 0;
  const fee = c.feeUsd;
  const saved = CRYPTO_RECIPIENTS.filter((r) => r.chain === w.chain && r.sym === w.sym);

  const check = useMemo(() => {
    if (!addr) return { state: "empty" as const, msg: "" };
    if (c.test.test(addr)) return { state: "ok" as const, msg: `Valid ${c.std} address on ${c.name}` };
    const other = (Object.keys(CHAINS) as ChainId[]).find((k) => k !== w.chain && CHAINS[k].test.test(addr));
    if (other && CHAINS[other].test.source === c.test.source) return { state: "ok" as const, msg: `Valid ${c.std} address on ${c.name}` };
    return { state: "bad" as const, msg: other ? `This looks like a ${CHAINS[other].name} address, but you picked ${c.name}.` : c.hint + "." };
  }, [addr, c, w.chain]);

  const err = amt > 0 && amt <= fee ? `Amount must be above the network fee of ${fee}.` : amt > w.balance ? "That is more than your balance." : "";
  const ok = amt > fee && !err && check.state === "ok";
  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <Panel>
        <div className="space-y-5">
          <Field label="From wallet">
            <Select value={wid} onChange={(e) => { setWid(e.target.value); setAddr(""); setAmount(""); }}>
              {WALLETS.map((x) => (
                <option key={x.id} value={x.id}>{x.sym} on {CHAINS[x.chain].name}, {crypto(x.balance, "")} available</option>
              ))}
            </Select>
          </Field>
          <Field label="Destination address">
            <Input value={addr} onChange={(e) => setAddr(e.target.value.trim())} placeholder={c.example} className="font-mono text-[14px]" invalid={check.state === "bad"} />
          </Field>
          {check.state !== "empty" && (
            <p className={cn("-mt-3 flex items-start gap-2 text-[13px]", check.state === "ok" ? "text-success" : "text-error")} role="status">
              {check.state === "ok" ? <Check size={15} className="mt-0.5 shrink-0" /> : <CircleAlert size={15} className="mt-0.5 shrink-0" />}
              {check.msg}
            </p>
          )}
          {saved.length > 0 && (
            <div className="-mt-2 flex flex-wrap gap-2">
              {saved.map((r) => (
                <button key={r.id} onClick={() => setAddr(r.address)} className="rounded-full border border-rule bg-surface px-3 py-1.5 text-[13px] font-medium hover:bg-paper-2">
                  {r.label}
                </button>
              ))}
            </div>
          )}
          <Field label="Amount" error={err}>
            <AmountInput value={amount} onChange={setAmount} unit={w.sym} max={w.balance} onMax={() => setAmount(String(w.balance))} />
          </Field>
          <Checkbox checked={save} onChange={setSave}>Add this address to my whitelist</Checkbox>
          <Button variant="dark" size="lg" full disabled={!ok} onClick={() => setReview(true)}>Review withdrawal</Button>
        </div>
      </Panel>
      <div className="space-y-6">
        <Panel title="Summary">
          <KV rows={[{ k: "Network", v: `${c.name} (${c.std})` }, { k: "Network fee", v: crypto(fee, w.sym) }, { k: "Recipient gets", v: <span className="font-display text-lg">{crypto(Math.max(amt - fee, 0), w.sym)}</span> }, { k: "Estimated time", v: c.eta }]} />
        </Panel>
        <Notice tone="warn" title="Network must match">You can only withdraw to the same network as the wallet. We check the address before you send, since blockchain transfers cannot be reversed.</Notice>
      </div>
      <Modal open={review} onClose={() => setReview(false)} title="Review your withdrawal" footer={<><Button variant="ghost" onClick={() => setReview(false)}>Back</Button><Button variant="dark" onClick={() => setPin(true)}>Confirm and enter PIN</Button></>}>
        <KV rows={[{ k: "Send", v: crypto(amt, w.sym) }, { k: "Network", v: c.name }, { k: "To", v: <span className="font-mono text-[13px]">{shortAddr(addr, 10, 8)}</span> }, { k: "Fee", v: crypto(fee, w.sym) }, { k: "Recipient gets", v: crypto(amt - fee, w.sym) }]} />
      </Modal>
      <PinModal open={pin} onClose={() => setPin(false)} onConfirm={() => { setPin(false); setReview(false); onDone({ amount: crypto(amt, w.sym), to: `${shortAddr(addr, 8, 6)} on ${c.name}` }); }} />
    </div>
  );
}

export default function WithdrawPage() {
  const [tab, setTab] = useState<"ngn" | "crypto">("ngn");
  const [done, setDone] = useState<null | { amount: string; to: string }>(null);
  const [step, setStep] = useState(1);
  useEffect(() => {
    if (!done) return;
    setStep(1);
    const t = setTimeout(() => setStep(2), 2600);
    return () => clearTimeout(t);
  }, [done]);

  if (done)
    return (
      <>
        <PageHeader title={step === 2 ? "Sent" : "On its way"} />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-lg">
          <Panel>
            <p className="text-sm text-muted">{tab === "ngn" ? "Paying out" : "Withdrawing"}</p>
            <p className="num font-display text-4xl font-semibold">{done.amount}</p>
            <p className="mt-1 text-muted">to {done.to}</p>
            <div className="mt-6 border-t border-rule pt-6">
              <Timeline
                items={
                  tab === "ngn"
                    ? [{ title: "Naira debited", state: "done" }, { title: "Sent to the bank", state: step === 1 ? "current" : "done" }, { title: "Received by the bank", state: step === 2 ? "done" : "todo" }]
                    : [{ title: "PIN authorised", state: "done" }, { title: "Broadcast to the network", state: step === 1 ? "current" : "done" }, { title: "Confirmed on chain", state: step === 2 ? "done" : "todo" }]
                }
              />
            </div>
            <div className="mt-6 flex flex-col gap-2">
              <Button variant="dark" href="/app/transfers">View in transfers</Button>
              <Button variant="ghost" onClick={() => setDone(null)}>Make another withdrawal</Button>
            </div>
          </Panel>
        </motion.div>
      </>
    );

  return (
    <>
      <PageHeader title="Withdraw" description={<>Naira goes to any Nigerian bank. Crypto goes to the matching network. Manage saved details in <Link href="/app/recipients" className="font-medium text-ink underline underline-offset-4">Recipients</Link>.</>} />
      <Tabs tabs={[{ id: "ngn", label: "Naira to bank" }, { id: "crypto", label: "Crypto to wallet" }]} value={tab} onChange={setTab} className="mb-6" />
      {tab === "ngn" ? <NairaForm onDone={setDone} /> : <CryptoForm onDone={setDone} />}
    </>
  );
}
