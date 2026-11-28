"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { AssetMark, WalletMark } from "@/components/marks";
import { Button, CopyButton, Field, Modal, Notice, PageHeader, Panel, Select, useToast } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { CHAINS, NGN_BALANCE, SUPPORTED_ASSETS, WALLETS, MARKET, sellRate, type ChainId, type Wallet } from "@/lib/data";
import { crypto, ngn, shortAddr } from "@/lib/format";

export default function WalletsPage() {
  const toast = useToast();
  const [wallets, setWallets] = useState<Wallet[]>(WALLETS);
  const [add, setAdd] = useState(false);
  const [fund, setFund] = useState(false);
  const [sym, setSym] = useState<"USDT" | "USDC">("USDT");
  const [chain, setChain] = useState<ChainId>("tron");
  const available = SUPPORTED_ASSETS[sym].filter((c) => !wallets.some((w) => w.sym === sym && w.chain === c));
  const create = () => {
    const c = available.includes(chain) ? chain : available[0];
    if (!c) return;
    const addr = c === "tron" ? "TNw8Hq3RkVb2Ya6ZpEx9LsC4uDm7FjGt5X" : "0x" + Math.abs(Date.now()).toString(16).padStart(8, "0").repeat(5).slice(0, 40);
    setWallets((p) => [...p, { id: `w_${sym.toLowerCase()}_${c}`, sym, chain: c, balance: 0, address: addr, pending: 0 }]);
    setAdd(false);
    toast({ title: `${sym} on ${CHAINS[c].name} wallet created`, body: "Your own deposit address is ready." });
  };
  return (
    <>
      <PageHeader
        title="Wallets"
        description="One address per asset and network, yours alone. Send only the matching network."
        actions={
          <Button variant="dark" icon={<Plus size={16} />} onClick={() => setAdd(true)}>
            Add wallet
          </Button>
        }
      />
      <div className="space-y-6">
        <Panel pad={false} title="Naira" action={<Button size="sm" onClick={() => setFund(true)}>Add naira</Button>}>
          <div className="flex flex-wrap items-center gap-4 px-5 py-5">
            <AssetMark sym="NGN" size={44} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">Nigerian naira</p>
              <p className="text-sm text-muted">Spend, withdraw to any bank, or buy crypto</p>
            </div>
            <p className="num font-display text-2xl font-semibold">{ngn(NGN_BALANCE)}</p>
            <div className="flex gap-2">
              <Button size="sm" href="/app/withdraw">Withdraw</Button>
              <Button size="sm" href="/app/convert">Buy crypto</Button>
            </div>
          </div>
        </Panel>
        <Panel pad={false} title="Crypto wallets" description={`${wallets.length} wallets`}>
          <ul className="divide-y divide-rule">
            {wallets.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <WalletMark sym={w.sym} chain={w.chain} size={44} />
                <Link href={`/app/wallets/${w.id}`} className="min-w-[160px] flex-1">
                  <p className="font-medium hover:underline">{w.sym} on {CHAINS[w.chain].name}</p>
                  <p className="font-mono text-[13px] text-muted">{shortAddr(w.address, 8, 6)}</p>
                </Link>
                <div className="text-right">
                  <p className="num font-display text-xl font-semibold">{crypto(w.balance, w.sym)}</p>
                  <p className="num text-[13px] text-muted">{ngn(w.balance * sellRate(w.sym))}{w.pending > 0 && ` + ${w.pending} arriving`}</p>
                </div>
                <div className="flex items-center gap-2">
                  <CopyButton text={w.address} label="Copy address" />
                  <Button size="sm" href="/app/convert">Convert</Button>
                  <Button size="sm" href={`/app/wallets/${w.id}`}>Open</Button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <p className="text-[13px] text-muted">USDT is valued at {ngn(sellRate("USDT"))} and USDC at {ngn(sellRate("USDC"))} after our spread. Market is {ngn(MARKET.USDT)} and {ngn(MARKET.USDC)}.</p>
      </div>

      <Modal
        open={add}
        onClose={() => setAdd(false)}
        title="Add a wallet"
        description="We generate a new deposit address for you on that network."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdd(false)}>Cancel</Button>
            <Button variant="dark" disabled={!available.length} onClick={create}>Create wallet</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Asset">
            <Select value={sym} onChange={(e) => { const s = e.target.value as "USDT" | "USDC"; setSym(s); setChain(SUPPORTED_ASSETS[s][0]); }}>
              <option>USDT</option>
              <option>USDC</option>
            </Select>
          </Field>
          <Field label="Network">
            <Select value={available.includes(chain) ? chain : available[0] ?? ""} onChange={(e) => setChain(e.target.value as ChainId)}>
              {available.map((c) => (
                <option key={c} value={c}>{CHAINS[c].name} ({CHAINS[c].std})</option>
              ))}
            </Select>
          </Field>
          {!available.length && <Notice tone="info">You already have every network for {sym}.</Notice>}
          {chain === "tron" && sym === "USDT" && <Notice tone="info">Tron is the most common route for USDT. Fees are low and deposits settle fast.</Notice>}
        </div>
      </Modal>

      <Modal open={fund} onClose={() => setFund(false)} title="Add naira" description="Transfer from any Nigerian bank to your own account number." footer={<Button variant="dark" onClick={() => setFund(false)}>Done</Button>}>
        <dl className="divide-y divide-rule text-sm">
          {[
            ["Bank", "Wema Bank"],
            ["Account number", "7821004551"],
            ["Account name", `${BRAND.name.toUpperCase()} / ADAEZE OKONKWO`],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 py-3">
              <div>
                <dt className="text-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
              <CopyButton text={v} compact label={`Copy ${k}`} />
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[13px] text-muted">Transfers from accounts in your own name land in seconds. This is a sample account number.</p>
      </Modal>
    </>
  );
}
