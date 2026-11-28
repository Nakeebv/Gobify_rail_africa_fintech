"use client";

import { Plus, Fuel, Waypoints } from "lucide-react";
import { useState } from "react";
import { StatStrip } from "@/components/admin";
import { ChainMark } from "@/components/marks";
import { Badge, Button, Checkbox, CopyButton, Drawer, Field, Input, KV, Modal, Notice, PageHeader, Panel, SearchInput, StatusBadge, Textarea, cn, useToast } from "@/components/ui";
import { ALL_NETWORKS, CHAINS, MASTER_WALLETS, USERS, type ChainId, type MasterWallet } from "@/lib/data";
import { dateOnly, num, shortAddr, usd } from "@/lib/format";

const NETWORKS: { label: string; chain?: ChainId; tag?: string }[] = ALL_NETWORKS.map((l) => {
  const map: Record<string, { chain?: ChainId; tag?: string }> = {
    "Tron (TRC20)": { chain: "tron", tag: "Start here for USDT" },
    "BNB Smart Chain (BEP20)": { chain: "bsc", tag: "Add next" },
    Polygon: { chain: "polygon", tag: "Cheap USDC" },
    Base: { chain: "base", tag: "Cheap USDC" },
    "Ethereum (ERC20)": { chain: "ethereum", tag: "High gas" },
    Solana: { chain: "solana" },
  };
  return { label: l, ...map[l] };
});

const PLAN = [
  "Create one test master wallet on Tron",
  "Generate a child address through the API and send test tokens from a faucet",
  "Confirm the webhook fires and the ledger credits only after confirmations",
  "Test the sweep from the child address to the master wallet",
  "Test a withdrawal to an external address",
  "Repeat on a second chain",
];

const SWEEPABLE = [
  { id: "c1", user: "Adaeze Okonkwo", addr: "TJ9aXq7V2mRkYh5sNwDz3LpFbC8uEoG4tA", amt: 1842.55 },
  { id: "c2", user: "Chinedu Eze", addr: "TQa9Zk3BvX7mLw2DcR8sNp5HyT1eUjF4Gh", amt: 760 },
  { id: "c3", user: "Emeka Obi", addr: "TLk2Qv8nXp4Ze7YcRb1HsM6dGfW3uJx4Pq", amt: 220.4 },
  { id: "c4", user: "Folake Adeyemi", addr: "TWp5Hm9KcR2sXy7DnE4bJ1qLfT8vUg3NaZ", amt: 12 },
];

export default function AdminWallets() {
  const toast = useToast();
  const [wallets, setWallets] = useState<MasterWallet[]>(MASTER_WALLETS);
  const [create, setCreate] = useState(false);
  const [net, setNet] = useState<string>("Tron (TRC20)");
  const [assets, setAssets] = useState<string[]>(["USDT"]);
  const [name, setName] = useState("Main-Tron-Test");
  const [desc, setDesc] = useState("User deposit master wallet for USDT on Tron (testnet).");
  const [sweep, setSweep] = useState<MasterWallet | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set(["c1", "c2", "c3"]));
  const [gas, setGas] = useState<MasterWallet | null>(null);
  const [gasAmt, setGasAmt] = useState("");
  const [kids, setKids] = useState<MasterWallet | null>(null);
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState<boolean[]>([true, true, true, false, false, false]);

  const chosen = NETWORKS.find((n) => n.label === net);
  const pickNet = (n: (typeof NETWORKS)[number]) => {
    if (!n.chain) return;
    setNet(n.label);
    const short = n.label.split(" ")[0].replace("BNB", "BNB");
    setName(`Main-${short}-Test`);
    setDesc(`User deposit master wallet for ${assets.join(" and ") || "tokens"} on ${n.label.replace(/ \(.*\)/, "")} (testnet).`);
  };
  const submit = () => {
    if (!chosen?.chain) return;
    setWallets((p) => [...p, { id: `mw_${Date.now()}`, name, chain: chosen.chain!, env: "test", assets, description: desc, balance: 0, children: 0, gas: { sym: "GAS", amount: 0, low: 1 }, created: "2026-07-14T10:32:00Z", status: "active" }]);
    setCreate(false);
    toast({ title: `${name} created`, body: "Test mode master wallet. Generate a child address next." });
  };
  const total = wallets.reduce((s, w) => s + w.balance, 0);
  return (
    <>
      <PageHeader title="Master wallets" description="One master wallet per blockchain. Each customer gets a child address under it, and deposits are swept up into the master." actions={<Button variant="primary" icon={<Plus size={16} />} onClick={() => setCreate(true)}>New master wallet</Button>} />
      <StatStrip className="mb-6" items={[{ label: "Master wallets", value: wallets.length, hint: "all on test mode" }, { label: "Held in masters", value: usd(total, 0), hint: "stablecoins" }, { label: "Child addresses", value: num(wallets.reduce((s, w) => s + w.children, 0)) }, { label: "Low on gas", value: wallets.filter((w) => w.gas.amount < w.gas.low).length }]} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-6 md:grid-cols-2">
          {wallets.map((w) => {
            const low = w.gas.amount < w.gas.low;
            return (
              <Panel key={w.id} title={<span className="flex items-center gap-2.5"><ChainMark chain={w.chain} size={24} />{w.name}</span>} action={<Badge tone="warn">Test mode</Badge>}>
                <p className="text-[13px] text-muted">{w.description}</p>
                <p className="num mt-4 font-display text-[28px] font-semibold leading-none">{usd(w.balance, 0)}</p>
                <p className="mt-1 text-[13px] text-muted">{w.assets.join(" and ")} on {CHAINS[w.chain].name}</p>
                <KV className="mt-3" rows={[{ k: "Child addresses", v: num(w.children) }, { k: "Gas balance", v: <span className={cn(low && "text-error")}>{w.gas.amount} {w.gas.sym}{low && ", low"}</span> }, { k: "Status", v: <StatusBadge status={w.status} /> }, { k: "Created", v: dateOnly(w.created) }]} />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" icon={<Waypoints size={14} />} onClick={() => setSweep(w)}>Sweep</Button>
                  <Button size="sm" icon={<Fuel size={14} />} variant={low ? "primary" : "secondary"} onClick={() => setGas(w)}>Top up gas</Button>
                  <Button size="sm" onClick={() => setKids(w)}>Addresses</Button>
                </div>
              </Panel>
            );
          })}
        </div>
        <div className="space-y-6">
          <Panel title="Test plan" description="Suggested order for sandbox">
            <ol className="space-y-3">
              {PLAN.map((p, i) => (
                <li key={p}><Checkbox checked={plan[i]} onChange={(v) => setPlan((x) => x.map((y, j) => (j === i ? v : y)))}>{p}</Checkbox></li>
              ))}
            </ol>
          </Panel>
          <Notice tone="info" title="Keep keys per environment">Use a separate API key for test and live, keep it server side, and verify webhook signatures from day one.</Notice>
        </div>
      </div>

      <Modal
        open={create}
        onClose={() => setCreate(false)}
        size="lg"
        title="Create a new master wallet"
        description="Created on your chosen blockchain. You can receive any supported asset on addresses you generate."
        footer={<><Button variant="ghost" onClick={() => setCreate(false)}>Cancel</Button><Button variant="dark" disabled={!name || !chosen?.chain} onClick={submit}>Continue</Button></>}
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2"><Badge tone="warn">Test mode</Badge>{["Receive deposits", "Generate addresses", "Multichain support"].map((f) => <Badge key={f}>{f}</Badge>)}</div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-2">Select blockchain network</p>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Blockchain network">
              {NETWORKS.map((n) => (
                <button key={n.label} role="radio" aria-checked={net === n.label} disabled={!n.chain} onClick={() => pickNet(n)} className={cn("flex items-center gap-3 rounded-ctl border px-3.5 py-2.5 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45", net === n.label ? "border-ink bg-paper-2" : "border-rule bg-surface hover:bg-paper")}>
                  {n.chain ? <ChainMark chain={n.chain} size={20} /> : <span className="size-5 rounded-full bg-paper-3" />}
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{n.label}</span><span className="block text-xs text-muted">{n.chain ? n.tag ?? "Available" : "Not enabled in the sandbox"}</span></span>
                </button>
              ))}
            </div>
            {net.startsWith("Ethereum") && <div className="mt-3"><Notice tone="warn">Ethereum gas is expensive and few Nigerians send USDT over ERC20 now. Prefer Tron or BNB Smart Chain.</Notice></div>}
          </div>
          <div>
            <p className="mb-2 flex items-center justify-between text-[13px] font-medium text-ink-2">Assets (optional)<span className="font-normal text-muted">{assets.length} added</span></p>
            <div className="flex gap-2">
              {["USDT", "USDC"].map((a) => (
                <button key={a} aria-pressed={assets.includes(a)} onClick={() => setAssets((p) => (p.includes(a) ? p.filter((x) => x !== a) : [...p, a]))} className={cn("rounded-full border px-4 py-1.5 text-sm font-medium transition-colors", assets.includes(a) ? "border-ink bg-ink text-paper" : "border-rule bg-surface hover:bg-paper-2")}>{a}</button>
              ))}
            </div>
            <p className="mt-2 text-[13px] text-muted">Volatile coins are skipped for now because they add price risk.</p>
          </div>
          <Field label="Wallet name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Wallet description"><Textarea value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
        </div>
      </Modal>

      <Modal open={!!sweep} onClose={() => setSweep(null)} title={`Sweep into ${sweep?.name ?? ""}`} description="Move tokens from child addresses to the master wallet." footer={<><Button variant="ghost" onClick={() => setSweep(null)}>Cancel</Button><Button variant="dark" disabled={!picked.size} onClick={() => { const amt = SWEEPABLE.filter((s) => picked.has(s.id)).reduce((s, x) => s + x.amt, 0); setWallets((p) => p.map((w) => (w.id === sweep?.id ? { ...w, balance: w.balance + amt } : w))); setSweep(null); toast({ title: "Sweep broadcast", body: `${num(amt, 2)} moved to master.` }); }}>Sweep {picked.size} addresses</Button></>}>
        <ul className="divide-y divide-rule">
          {SWEEPABLE.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-3">
              <Checkbox checked={picked.has(s.id)} onChange={(v) => setPicked((p) => { const n = new Set(p); if (v) n.add(s.id); else n.delete(s.id); return n; })}><span className="block font-medium text-ink">{s.user}</span><span className="block font-mono text-[13px] text-muted">{shortAddr(s.addr, 8, 6)}</span></Checkbox>
              <span className="num text-sm font-medium">{num(s.amt, 2)}</span>
            </li>
          ))}
        </ul>
        {sweep && sweep.gas.amount < sweep.gas.low && <div className="mt-4"><Notice tone="warn">Gas is low on this wallet. The sweep may stall until it is topped up.</Notice></div>}
      </Modal>

      <Modal open={!!gas} onClose={() => setGas(null)} title={`Top up gas for ${gas?.name ?? ""}`} size="sm" footer={<><Button variant="ghost" onClick={() => setGas(null)}>Cancel</Button><Button variant="dark" disabled={!(parseFloat(gasAmt) > 0)} onClick={() => { setWallets((p) => p.map((w) => (w.id === gas?.id ? { ...w, gas: { ...w.gas, amount: +(w.gas.amount + parseFloat(gasAmt)).toFixed(4) } } : w))); setGas(null); setGasAmt(""); toast({ title: "Gas sent", body: `${gasAmt} ${gas?.gas.sym} added.` }); }}>Send gas</Button></>}>
        <Field label={`Amount in ${gas?.gas.sym}`} hint={`Now ${gas?.gas.amount} ${gas?.gas.sym}. Keep above ${gas?.gas.low}.`}><Input inputMode="decimal" value={gasAmt} onChange={(e) => setGasAmt(e.target.value.replace(/[^0-9.]/g, ""))} className="num" /></Field>
      </Modal>

      <Drawer open={!!kids} onClose={() => setKids(null)} title={`Child addresses on ${kids?.name ?? ""}`} description="Every address carries a userId, so webhooks map back to the customer." footer={<Button variant="dark" onClick={() => toast({ title: "Address generated", body: "New child address with userId metadata.", tone: "info" })}>Generate address</Button>}>
        <SearchInput value={q} onChange={setQ} placeholder="Customer or address" className="mb-4" />
        <ul className="divide-y divide-rule">
          {USERS.filter((u) => u.name.toLowerCase().includes(q.toLowerCase())).slice(0, 10).map((u, i) => (
            <li key={u.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="text-sm font-medium">{u.name}</p><p className="font-mono text-[13px] text-muted">{kids && kids.chain === "tron" ? `T${(u.id + "Xq9mR2sNw").slice(0, 8)}...${i}kYh5` : `0x${(i + 1) * 7919}...${u.id.slice(2)}b09D`}</p></div>
              <div className="flex items-center gap-2"><Badge>{u.id}</Badge><CopyButton text={u.id} compact label="Copy userId" /></div>
            </li>
          ))}
        </ul>
      </Drawer>
    </>
  );
}
