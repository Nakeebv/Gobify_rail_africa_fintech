"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Check, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Count } from "@/components/marketing";
import { AssetMark, WalletMark } from "@/components/marks";
import { AmountInput, Button, Field, KV, Modal, Notice, PageHeader, Panel, PinModal, Segmented, Select, useToast } from "@/components/ui";
import { CHAINS, MARKET, MY_TXS, NGN_BALANCE, SELL_SPREAD, WALLETS, buyRate, sellRate } from "@/lib/data";
import { crypto, ngn } from "@/lib/format";

const LOCK = 45;

function Ring({ left }: { left: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" aria-label={`${left} seconds left on this quote`} role="img">
      <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-paper-3)" strokeWidth="5" />
      <circle cx="28" cy="28" r={r} fill="none" stroke={left > 10 ? "var(--color-accent)" : "var(--color-error)"} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - left / LOCK)} transform="rotate(-90 28 28)" style={{ transition: "stroke-dashoffset 1s linear" }} />
      <text x="28" y="33" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--color-ink)" fontFamily="var(--font-display)">{left}</text>
    </svg>
  );
}

export default function ConvertPage() {
  const toast = useToast();
  const [dir, setDir] = useState<"sell" | "buy">("sell");
  const [walletId, setWalletId] = useState(WALLETS[0].id);
  const [amount, setAmount] = useState("");
  const [left, setLeft] = useState(LOCK);
  const [review, setReview] = useState(false);
  const [pin, setPin] = useState(false);
  const [done, setDone] = useState<null | { from: string; to: string; rate: string; spread: string }>(null);
  const [balances, setBalances] = useState<Record<string, number>>(() => Object.fromEntries(WALLETS.map((w) => [w.id, w.balance])));
  const [ngnBal, setNgnBal] = useState(NGN_BALANCE);

  const w = WALLETS.find((x) => x.id === walletId)!;
  const amt = parseFloat(amount) || 0;

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const q = useMemo(() => {
    if (dir === "sell") {
      const gross = amt * MARKET[w.sym];
      const spread = gross * SELL_SPREAD;
      return { rate: sellRate(w.sym), receive: gross - spread, spread, minOk: amt >= 10, balOk: amt <= balances[w.id], market: MARKET[w.sym] };
    }
    const rate = buyRate(w.sym);
    return { rate, receive: amt / rate, spread: amt - (amt / rate) * MARKET[w.sym], minOk: amt >= 10000, balOk: amt <= ngnBal, market: MARKET[w.sym] };
  }, [dir, amt, w, balances, ngnBal]);

  const expired = left <= 0;
  const error = amt > 0 && !q.minOk ? (dir === "sell" ? "Minimum is 10." : "Minimum is ₦10,000.") : amt > 0 && !q.balOk ? "That is more than your available balance." : "";
  const ready = amt > 0 && q.minOk && q.balOk && !expired;

  const refresh = () => {
    setLeft(LOCK);
    toast({ title: "New quote", body: "Rate locked for 45 seconds once you confirm.", tone: "info" });
  };

  const execute = () => {
    setPin(false);
    setReview(false);
    if (dir === "sell") {
      setBalances((b) => ({ ...b, [w.id]: b[w.id] - amt }));
      setNgnBal((n) => n + q.receive);
      setDone({ from: crypto(amt, w.sym), to: ngn(q.receive), rate: `${ngn(q.rate)} per ${w.sym}`, spread: ngn(q.spread) });
    } else {
      setNgnBal((n) => n - amt);
      setBalances((b) => ({ ...b, [w.id]: b[w.id] + q.receive }));
      setDone({ from: ngn(amt), to: crypto(q.receive, w.sym), rate: `${ngn(q.rate)} per ${w.sym}`, spread: ngn(q.spread) });
    }
  };

  if (done)
    return (
      <>
        <PageHeader title="Converted" />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-lg">
          <Panel>
            <div className="flex flex-col items-center py-4 text-center">
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="flex size-16 items-center justify-center rounded-full bg-success text-paper">
                <Check size={32} strokeWidth={3} />
              </motion.span>
              <p className="mt-5 text-sm text-muted">You converted {done.from}</p>
              <p className="num mt-1 font-display text-4xl font-semibold">{done.to}</p>
            </div>
            <KV rows={[{ k: "Rate", v: done.rate }, { k: "Our spread", v: done.spread }, { k: "Reference", v: MY_TXS[1].ref }]} />
            <div className="mt-6 flex flex-col gap-2">
              <Button variant="primary" size="lg" href="/app/withdraw">{dir === "sell" ? "Send naira to my bank" : "Withdraw crypto"}</Button>
              <Button href={`/app/transfers/${MY_TXS[1].id}`}>View receipt</Button>
              <Button variant="ghost" onClick={() => { setDone(null); setAmount(""); setLeft(LOCK); }}>Convert again</Button>
            </div>
          </Panel>
        </motion.div>
      </>
    );

  return (
    <>
      <PageHeader title="Convert" description="Crypto to naira or naira to crypto. See the full price before you confirm." />
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel>
          <Segmented full options={[{ id: "sell", label: "Crypto to naira" }, { id: "buy", label: "Naira to crypto" }]} value={dir} onChange={(d) => { setDir(d); setAmount(""); setLeft(LOCK); }} />
          <div className="mt-6 space-y-4">
            <Field label={dir === "sell" ? "From wallet" : "Credit to wallet"}>
              <Select value={walletId} onChange={(e) => setWalletId(e.target.value)}>
                {WALLETS.map((x) => (
                  <option key={x.id} value={x.id}>{x.sym} on {CHAINS[x.chain].name}, {crypto(balances[x.id], "")} available</option>
                ))}
              </Select>
            </Field>
            <Field label={dir === "sell" ? `You convert` : "You spend"} error={error}>
              <AmountInput value={amount} onChange={setAmount} unit={dir === "sell" ? w.sym : "NGN"} max={dir === "sell" ? balances[w.id] : ngnBal} onMax={() => setAmount(String(dir === "sell" ? balances[w.id] : Math.floor(ngnBal)))} />
            </Field>
            <div className="flex items-center gap-3 text-muted" aria-hidden>
              <span className="h-px flex-1 bg-rule" />
              <ArrowDown size={18} />
              <span className="h-px flex-1 bg-rule" />
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink-2">{dir === "sell" ? "You receive in naira" : `You receive in ${w.sym}`}</p>
              <div className="flex items-center justify-between rounded-ctl bg-paper-2 px-4 py-4">
                <p className="num font-display text-3xl font-semibold">
                  {dir === "sell" ? <Count value={Math.max(q.receive, 0)} format={(n) => ngn(n)} /> : <Count value={Math.max(q.receive, 0)} format={(n) => crypto(n, "", 2)} />}
                </p>
                {dir === "sell" ? <AssetMark sym="NGN" size={32} /> : <WalletMark sym={w.sym} chain={w.chain} size={34} />}
              </div>
            </div>
            <Button variant="dark" size="lg" full disabled={!ready} onClick={() => setReview(true)}>
              Review conversion
            </Button>
            {expired && <Notice tone="warn" title="This quote has expired" action={<Button size="sm" variant="dark" icon={<RefreshCw size={14} />} onClick={refresh}>Get a new quote</Button>}>Rates move, so a quote is only held for 45 seconds.</Notice>}
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Your quote" action={<Ring left={Math.max(left, 0)} />}>
            <KV
              rows={[
                { k: "Market rate", v: `${ngn(q.market)} per ${w.sym}` },
                { k: "Your rate", v: <AnimatePresence mode="wait"><motion.span key={q.rate} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{ngn(q.rate)} per {w.sym}</motion.span></AnimatePresence> },
                { k: "Our spread", v: `${((dir === "sell" ? SELL_SPREAD : 0.012) * 100).toFixed(1)}%` },
                { k: "Spread in naira", v: ngn(Math.max(q.spread, 0)) },
                { k: "Bank payout fee", v: "₦50 when you withdraw" },
              ]}
            />
            <Button variant="ghost" size="sm" className="mt-3" icon={<RefreshCw size={14} />} onClick={refresh}>Refresh quote</Button>
          </Panel>
          <Notice tone="info" title="Cash out next">After converting, send naira to any Nigerian bank, or buy crypto back later.</Notice>
        </div>
      </div>

      <Modal
        open={review}
        onClose={() => setReview(false)}
        title="Review your conversion"
        description={`Quote expires in ${left} seconds`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setReview(false)}>Back</Button>
            <Button variant="dark" disabled={expired} onClick={() => setPin(true)}>Confirm and enter PIN</Button>
          </>
        }
      >
        <KV
          rows={[
            { k: "You convert", v: dir === "sell" ? crypto(amt, w.sym) : ngn(amt) },
            { k: "Rate", v: `${ngn(q.rate)} per ${w.sym}` },
            { k: "Spread", v: ngn(Math.max(q.spread, 0)) },
            { k: "You receive", v: <span className="font-display text-lg">{dir === "sell" ? ngn(q.receive) : crypto(q.receive, w.sym)}</span> },
          ]}
        />
      </Modal>
      <PinModal open={pin} onClose={() => setPin(false)} onConfirm={execute} />
    </>
  );
}
