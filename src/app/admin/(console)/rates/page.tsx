"use client";

import { useState } from "react";
import { AssetMark } from "@/components/marks";
import { Button, ConfirmModal, Field, Input, KV, Notice, PageHeader, Panel, Select, Toggle, useToast } from "@/components/ui";
import { MARKET, SPREAD_TIERS, TIERS } from "@/lib/data";
import { ngn } from "@/lib/format";

export default function RatesPage() {
  const toast = useToast();
  const [pairs, setPairs] = useState([
    { sym: "USDT", sell: "1.3", buy: "1.2" },
    { sym: "USDC", sell: "1.3", buy: "1.2" },
    { sym: "USD", sell: "1.3", buy: "1.2" },
  ]);
  const [lock, setLock] = useState("45");
  const [tiers, setTiers] = useState(SPREAD_TIERS.map((t) => ({ ...t, spread: String(t.spread) })));
  const [limits, setLimits] = useState(TIERS.map((t) => ({ tier: t.tier, daily: String(t.daily), monthly: String(t.monthly) })));
  const [min, setMin] = useState("10");
  const [max, setMax] = useState("10000");
  const [paused, setPaused] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [dirty, setDirty] = useState(false);
  const mark = () => setDirty(true);
  const first = pairs[0];
  const preview = 100 * MARKET.USDT * (1 - parseFloat(first.sell || "0") / 100);

  return (
    <>
      <PageHeader title="Rates and limits" description="What customers are quoted, and how much they can move." actions={<Button variant="dark" disabled={!dirty} onClick={() => { setDirty(false); toast({ title: "Rates and limits saved", body: "Live on the next quote. Recorded in the audit log." }); }}>Save changes</Button>} />
      {paused && <div className="mb-6"><Notice tone="error" title="Conversions are paused">Customers see a maintenance message and cannot create quotes.</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Spread by pair" description="Spread is the gap between the market rate from the liquidity partner and the customer rate.">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead><tr className="text-left text-[13px] text-muted"><th className="pb-3 font-medium">Pair</th><th className="pb-3 text-right font-medium">Market</th><th className="pb-3 pl-4 font-medium">Sell spread %</th><th className="pb-3 pl-4 font-medium">Buy spread %</th></tr></thead>
                <tbody>
                  {pairs.map((p, i) => (
                    <tr key={p.sym} className="border-t border-rule/70">
                      <td className="py-3"><span className="flex items-center gap-2.5 font-medium"><AssetMark sym={p.sym} size={26} />{p.sym} to NGN</span></td>
                      <td className="num py-3 text-right">{ngn(MARKET[p.sym])}</td>
                      <td className="py-3 pl-4"><Input aria-label={`${p.sym} sell spread`} className="num h-9 w-24" value={p.sell} onChange={(e) => { setPairs((x) => x.map((y, j) => (j === i ? { ...y, sell: e.target.value.replace(/[^0-9.]/g, "") } : y))); mark(); }} /></td>
                      <td className="py-3 pl-4"><Input aria-label={`${p.sym} buy spread`} className="num h-9 w-24" value={p.buy} onChange={(e) => { setPairs((x) => x.map((y, j) => (j === i ? { ...y, buy: e.target.value.replace(/[^0-9.]/g, "") } : y))); mark(); }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Quote lock time" hint="Short locks protect you from rate moves."><Select value={lock} onChange={(e) => { setLock(e.target.value); mark(); }}><option value="30">30 seconds</option><option value="45">45 seconds</option><option value="60">60 seconds</option></Select></Field>
              <div><p className="mb-1.5 text-[13px] font-medium text-ink-2">What a customer sees</p><p className="num font-display text-xl font-semibold">100 USDT is {ngn(preview, 0)}</p><p className="text-[13px] text-muted">Locked for {lock} seconds</p></div>
            </div>
          </Panel>
          <Panel title="Volume tiers" description="Lower sell spread for customers with higher 30 day volume (USD).">
            <ul className="divide-y divide-rule">
              {tiers.map((t, i) => (
                <li key={t.id} className="flex flex-wrap items-center gap-4 py-3">
                  <span className="min-w-[130px] flex-1 font-medium">{t.name}</span>
                  <span className="text-sm text-muted">From $</span>
                  <Input aria-label={`${t.name} from volume`} className="num h-9 w-28" value={String(t.from)} onChange={(e) => { setTiers((x) => x.map((y, j) => (j === i ? { ...y, from: Number(e.target.value.replace(/\D/g, "")) } : y))); mark(); }} />
                  <Input aria-label={`${t.name} spread`} className="num h-9 w-20" value={t.spread} onChange={(e) => { setTiers((x) => x.map((y, j) => (j === i ? { ...y, spread: e.target.value.replace(/[^0-9.]/g, "") } : y))); mark(); }} />
                  <span className="text-sm text-muted">%</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Limits by tier" description="In naira.">
            <div className="space-y-4">
              {limits.map((l, i) => (
                <div key={l.tier}>
                  <p className="mb-1.5 text-sm font-medium">Tier {l.tier}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input aria-label={`Tier ${l.tier} daily`} className="num h-9" value={l.daily} onChange={(e) => { setLimits((x) => x.map((y, j) => (j === i ? { ...y, daily: e.target.value.replace(/\D/g, "") } : y))); mark(); }} />
                    <Input aria-label={`Tier ${l.tier} monthly`} className="num h-9" value={l.monthly} onChange={(e) => { setLimits((x) => x.map((y, j) => (j === i ? { ...y, monthly: e.target.value.replace(/\D/g, "") } : y))); mark(); }} />
                  </div>
                </div>
              ))}
              <p className="text-[13px] text-muted">Daily on the left, monthly on the right.</p>
            </div>
          </Panel>
          <Panel title="Trade size">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Minimum (USD)"><Input className="num" value={min} onChange={(e) => { setMin(e.target.value.replace(/\D/g, "")); mark(); }} /></Field>
              <Field label="Single trade max (USD)"><Input className="num" value={max} onChange={(e) => { setMax(e.target.value.replace(/\D/g, "")); mark(); }} /></Field>
            </div>
            <KV className="mt-3" rows={[{ k: "Larger trades", v: "Held for review" }]} />
          </Panel>
          <Panel title="Pause conversions" description="A kill switch for rate feed trouble or a liquidity gap.">
            <div className="flex items-center justify-between"><span className="text-sm font-medium">{paused ? "Paused" : "Running"}</span><Toggle checked={paused} label="Pause conversions" onChange={(v) => (v ? setConfirm(true) : (setPaused(false), toast({ title: "Conversions resumed" })))} /></div>
          </Panel>
        </div>
      </div>
      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} danger title="Pause all conversions?" body="No new quotes will be created. Quotes already locked still settle." confirmLabel="Pause" onConfirm={() => { setPaused(true); toast({ title: "Conversions paused", tone: "info" }); }} />
    </>
  );
}
