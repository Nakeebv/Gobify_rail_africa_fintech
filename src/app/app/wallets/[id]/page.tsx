"use client";

import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { QR, WalletMark } from "@/components/marks";
import { TxTable } from "@/components/txui";
import { Button, CopyButton, EmptyState, Notice, PageHeader, Panel, KV } from "@/components/ui";
import { CHAINS, MY_TXS, WALLETS, sellRate } from "@/lib/data";
import { crypto, ngn } from "@/lib/format";

export default function WalletDetail() {
  const { id } = useParams<{ id: string }>();
  const w = WALLETS.find((x) => x.id === id);
  if (!w)
    return (
      <Panel>
        <EmptyState title="Wallet not found" body="It may have been removed." action={<Button href="/app/wallets">Back to wallets</Button>} />
      </Panel>
    );
  const c = CHAINS[w.chain];
  const txs = MY_TXS.filter((t) => t.asset === w.sym && t.chain === w.chain);
  return (
    <>
      <PageHeader
        back={
          <Button variant="ghost" size="sm" href="/app/wallets" icon={<ArrowLeft size={16} />}>
            Wallets
          </Button>
        }
        title={
          <span className="flex items-center gap-4">
            <WalletMark sym={w.sym} chain={w.chain} size={48} />
            {w.sym} on {c.name}
          </span>
        }
        actions={
          <>
            <Button href="/app/convert" variant="dark">Convert</Button>
            <Button href="/app/withdraw">Withdraw</Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <Panel>
            <p className="text-sm text-muted">Available balance</p>
            <p className="num mt-1 font-display text-[42px] font-semibold leading-none">{crypto(w.balance, w.sym)}</p>
            <p className="num mt-2 text-muted">{ngn(w.balance * sellRate(w.sym))} at your sell rate{w.pending > 0 && `, plus ${w.pending} ${w.sym} arriving`}</p>
          </Panel>
          <Panel title="Activity" pad={false}>
            <TxTable rows={txs} base="/app/transfers" empty={<EmptyState title="No activity yet" body="Deposits and withdrawals on this wallet appear here." />} />
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Deposit address">
            <div className="flex flex-col items-center">
              <div className="rounded-xl bg-paper p-3">
                <QR value={w.address} size={168} />
              </div>
              <p className="mt-4 break-all text-center font-mono text-[13px]">{w.address}</p>
              <CopyButton text={w.address} label="Copy address" className="mt-2" />
            </div>
            <div className="mt-4">
              <Notice tone="warn">Send only {w.sym} on {c.name} ({c.std}). Other networks cannot be recovered.</Notice>
            </div>
          </Panel>
          <Panel title="Network">
            <KV
              rows={[
                { k: "Standard", v: c.std },
                { k: "Confirmations", v: String(c.confirmations) },
                { k: "Typical time", v: c.eta },
                { k: "Withdrawal fee", v: `$${c.feeUsd.toFixed(2)}` },
              ]}
            />
          </Panel>
        </div>
      </div>
    </>
  );
}
