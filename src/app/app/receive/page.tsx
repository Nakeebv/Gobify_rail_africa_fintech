"use client";

import { useEffect, useState } from "react";
import { QR, WalletMark } from "@/components/marks";
import { Button, CopyButton, Field, KV, Notice, PageHeader, Panel, Progress, Segmented, Select, Timeline, useToast } from "@/components/ui";
import { CHAINS, SUPPORTED_ASSETS, WALLETS, type ChainId } from "@/lib/data";

export default function ReceivePage() {
  const toast = useToast();
  const [sym, setSym] = useState<"USDT" | "USDC">("USDT");
  const [chain, setChain] = useState<ChainId>("tron");
  const [conf, setConf] = useState<number | null>(null);
  const [phase, setPhase] = useState<"idle" | "confirming" | "screening" | "credited">("idle");
  const c = CHAINS[chain];
  const w = WALLETS.find((x) => x.sym === sym && x.chain === chain);
  const address = w?.address ?? c.example;

  useEffect(() => {
    setConf(null);
    setPhase("idle");
  }, [sym, chain]);

  useEffect(() => {
    if (phase !== "confirming") return;
    const t = setInterval(() => {
      setConf((n) => {
        const next = (n ?? 0) + 1;
        if (next >= c.confirmations) {
          clearInterval(t);
          setPhase("screening");
          return c.confirmations;
        }
        return next;
      });
    }, 160);
    return () => clearInterval(t);
  }, [phase, c.confirmations]);

  useEffect(() => {
    if (phase !== "screening") return;
    const t = setTimeout(() => {
      setPhase("credited");
      toast({ title: "Deposit credited", body: `250 ${sym} is now in your ${c.name} wallet.` });
    }, 1400);
    return () => clearTimeout(t);
  }, [phase, sym, c.name, toast]);

  const start = () => {
    setConf(0);
    setPhase("confirming");
  };
  const items = [
    { title: "Detected on the network", note: phase === "idle" ? undefined : "Webhook deposit.pending received", state: phase === "idle" ? ("todo" as const) : ("done" as const) },
    { title: `Confirmations ${conf ?? 0} of ${c.confirmations}`, state: phase === "idle" ? ("todo" as const) : phase === "confirming" ? ("current" as const) : ("done" as const) },
    { title: "Screening check", state: phase === "screening" ? ("current" as const) : phase === "credited" ? ("done" as const) : ("todo" as const) },
    { title: "Credited to your wallet", note: phase === "credited" ? "Webhook deposit.confirmed handled once" : undefined, state: phase === "credited" ? ("done" as const) : ("todo" as const) },
  ];
  return (
    <>
      <PageHeader title="Receive crypto" description="Pick the asset and the network your sender will use. The address is yours alone." />
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel>
          <div className="space-y-5">
            <Segmented
              options={[{ id: "USDT", label: "USDT" }, { id: "USDC", label: "USDC" }]}
              value={sym}
              onChange={(s) => {
                setSym(s);
                if (!SUPPORTED_ASSETS[s].includes(chain)) setChain(SUPPORTED_ASSETS[s][0]);
              }}
            />
            <Field label="Network">
              <Select value={chain} onChange={(e) => setChain(e.target.value as ChainId)}>
                {SUPPORTED_ASSETS[sym].map((k) => (
                  <option key={k} value={k}>{CHAINS[k].name} ({CHAINS[k].std})</option>
                ))}
              </Select>
            </Field>
            <div className="flex flex-col items-center gap-4 border-t border-rule pt-6 sm:flex-row sm:items-start">
              <div className="rounded-xl bg-paper p-3">
                <QR value={address + sym} size={180} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex items-center gap-2">
                  <WalletMark sym={sym} chain={chain} size={28} />
                  <p className="font-medium">{sym} on {c.name}</p>
                </div>
                <p className="break-all rounded-ctl bg-paper px-3 py-2.5 font-mono text-[13px]">{address}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <CopyButton text={address} label="Copy address" />
                  <Button size="sm" onClick={() => toast({ title: "Share sheet opened", body: "Address copied for sharing.", tone: "info" })}>Share</Button>
                </div>
              </div>
            </div>
            <Notice tone="warn" title={`Only send ${sym} on ${c.name}`}>{c.hint}. Funds sent on another network may be lost.</Notice>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Deposit tracker" description="Watch a sandbox deposit move through each check.">
            <Timeline items={items} />
            {phase !== "idle" && phase !== "credited" && (
              <div className="mt-5">
                <Progress value={(conf ?? 0) / c.confirmations} />
              </div>
            )}
            <Button variant={phase === "credited" ? "secondary" : "dark"} full className="mt-5" disabled={phase === "confirming" || phase === "screening"} onClick={start}>
              {phase === "idle" ? "Simulate a 250 deposit" : phase === "credited" ? "Run it again" : "Working..."}
            </Button>
          </Panel>
          <Panel title="Network details">
            <KV rows={[{ k: "Confirmations needed", v: String(c.confirmations) }, { k: "Typical time", v: c.eta }, { k: "Minimum deposit", v: `10 ${sym}` }, { k: "Deposit fee", v: "Free" }]} />
          </Panel>
        </div>
      </div>
    </>
  );
}
