"use client";

import { ArrowLeft, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CardVisual } from "@/components/CardVisual";
import { Button, Field, Input, KV, Notice, PageHeader, Panel, PinModal, Select, Steps, cn } from "@/components/ui";
import { ME } from "@/lib/data";
import { usd } from "@/lib/format";
import { motion } from "framer-motion";

const OPTIONS = [
  { id: "US" as const, title: "US address", addr: "1209 Orange Street, Wilmington, DE 19801", best: "Amazon, Apple, ad platforms and SaaS that check a US address" },
  { id: "NG" as const, title: "Nigerian address", addr: "14 Adeola Odeku Street, Victoria Island, Lagos", best: "Local merchants, delivery apps and services billed in Nigeria" },
];

export default function NewCard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [region, setRegion] = useState<"US" | "NG">("US");
  const [name, setName] = useState("");
  const [skin, setSkin] = useState<"forest" | "accent" | "paper">("forest");
  const [limit, setLimit] = useState("1000");
  const [fund, setFund] = useState("50");
  const [source, setSource] = useState("ngn");
  const [pin, setPin] = useState(false);
  const [done, setDone] = useState(false);
  const fee = 3;
  const funding = parseFloat(fund) || 0;
  const funded = funding * 0.015;

  if (done)
    return (
      <div className="mx-auto max-w-md text-center">
        <motion.div initial={{ opacity: 0, y: 24, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 180, damping: 18 }} className="flex justify-center">
          <CardVisual holder={ME.name} last4="6620" expiry="07/30" region={region} skin={skin} />
        </motion.div>
        <h1 className="mt-8 text-[30px] font-semibold">{name || "Your card"} is ready</h1>
        <p className="mt-2 text-muted">Added with a {region === "US" ? "US" : "Nigerian"} billing address and {usd(funding)} loaded.</p>
        <div className="mt-6 flex flex-col gap-2">
          <Button variant="dark" size="lg" href="/app/cards">View my cards</Button>
          <Button href="/app/cards/c_4417">Reveal card details</Button>
        </div>
      </div>
    );

  return (
    <>
      <PageHeader back={<Button variant="ghost" size="sm" href="/app/cards" icon={<ArrowLeft size={16} />}>Cards</Button>} title="Create a card" actions={<Steps steps={["Address", "Details", "Review"]} current={step} />} />
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          {step === 0 && (
            <div className="space-y-4" role="radiogroup" aria-label="Billing address">
              <p className="text-ink-2">Which billing address should the card carry? You cannot change it later, but you can create another card.</p>
              {OPTIONS.map((o) => (
                <button key={o.id} role="radio" aria-checked={region === o.id} onClick={() => setRegion(o.id)} className={cn("flex w-full items-start gap-4 rounded-panel border-2 p-5 text-left transition-colors", region === o.id ? "border-ink bg-surface" : "border-rule bg-surface hover:border-paper-3")}>
                  <span className={cn("mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2", region === o.id ? "border-ink bg-ink text-paper" : "border-rule")}>{region === o.id && <Check size={11} strokeWidth={4} />}</span>
                  <span className="min-w-0">
                    <span className="block font-display text-xl font-semibold">{o.title}</span>
                    <span className="mt-1 block text-[15px] text-ink-2">{o.addr}</span>
                    <span className="mt-2 block text-[13px] text-muted">Best for {o.best}</span>
                  </span>
                </button>
              ))}
              <Button variant="dark" size="lg" full onClick={() => setStep(1)}>Continue</Button>
            </div>
          )}
          {step === 1 && (
            <Panel>
              <div className="space-y-5">
                <Field label="Card nickname"><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="Subscriptions" /></Field>
                <div>
                  <p className="mb-2 text-[13px] font-medium text-ink-2">Card colour</p>
                  <div className="flex gap-3" role="radiogroup" aria-label="Card colour">
                    {(["forest", "accent", "paper"] as const).map((s) => (
                      <button key={s} role="radio" aria-checked={skin === s} aria-label={s} onClick={() => setSkin(s)} className={cn("size-10 rounded-full ring-offset-2 ring-offset-surface transition-shadow", s === "forest" && "bg-forest", s === "accent" && "bg-accent", s === "paper" && "border border-rule bg-paper-3", skin === s && "ring-2 ring-ink")} />
                    ))}
                  </div>
                </div>
                <Field label="Monthly spending limit"><Select value={limit} onChange={(e) => setLimit(e.target.value)}>{["500", "1000", "2000"].map((l) => <option key={l} value={l}>{usd(+l, 0)} (Tier 2 maximum is $2,000)</option>)}</Select></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Load now (USD)" error={funding < 5 ? "Minimum is $5." : ""}><Input inputMode="decimal" value={fund} onChange={(e) => setFund(e.target.value.replace(/[^0-9.]/g, ""))} className="num" /></Field>
                  <Field label="Pay from"><Select value={source} onChange={(e) => setSource(e.target.value)}><option value="ngn">Naira balance</option><option value="usdt">USDT on Tron</option><option value="usd">USD account</option></Select></Field>
                </div>
                <div className="flex gap-3">
                  <Button onClick={() => setStep(0)}>Back</Button>
                  <Button variant="dark" className="flex-1" disabled={funding < 5} onClick={() => setStep(2)}>Review</Button>
                </div>
              </div>
            </Panel>
          )}
          {step === 2 && (
            <Panel title="Review">
              <KV rows={[{ k: "Billing address", v: region === "US" ? "United States" : "Nigeria" }, { k: "Nickname", v: name || "Untitled card" }, { k: "Monthly limit", v: usd(+limit, 0) }, { k: "Creation fee", v: usd(fee) }, { k: "Funding fee (1.5%)", v: usd(funded) }, { k: "Loaded on the card", v: usd(funding) }, { k: "Total", v: <span className="font-display text-lg">{usd(fee + funded + funding)}</span> }]} />
              <div className="mt-4"><Notice tone="info">Funding is converted at your current rate. You will see the exact naira amount on the receipt.</Notice></div>
              <div className="mt-5 flex gap-3">
                <Button onClick={() => setStep(1)}>Back</Button>
                <Button variant="primary" className="flex-1" onClick={() => setPin(true)}>Create card</Button>
              </div>
            </Panel>
          )}
        </div>
        <div className="flex flex-col items-center lg:sticky lg:top-24 lg:self-start">
          <CardVisual holder={ME.name} last4="6620" expiry="07/30" region={region} skin={skin} />
          <p className="mt-4 text-center text-sm text-muted">{name || "Your card"} with a {region === "US" ? "US" : "Nigerian"} billing address</p>
        </div>
      </div>
      <PinModal open={pin} onClose={() => setPin(false)} onConfirm={() => { setPin(false); setDone(true); router.prefetch("/app/cards"); }} />
    </>
  );
}
