"use client";

import { motion } from "framer-motion";
import { Check, Fingerprint, Scale, ShieldCheck } from "lucide-react";
import { AssetMark, ChainMark, QR, RailTag, Reveal } from "@/components/marks";
import { Badge, CopyButton, Disclosure } from "@/components/ui";
import { USD_ACCOUNT, WALLETS } from "@/lib/data";
import { shortAddr } from "@/lib/format";
import { BRAND } from "@/lib/brand";

function ReceiveVignette() {
  const w = WALLETS[0];
  return (
    <div className="flex items-center gap-4 rounded-panel border border-rule bg-surface p-4">
      <div className="shrink-0 rounded-lg bg-paper p-2">
        <QR value={w.address} size={84} />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-sm font-medium">
          <ChainMark chain="tron" size={16} /> USDT on Tron
        </div>
        <p className="num mt-1 truncate font-mono text-[13px] text-muted">{shortAddr(w.address, 8, 6)}</p>
        <p className="mt-2 text-[13px] text-ink-2">Yours alone. Deposits are matched to you.</p>
      </div>
    </div>
  );
}

function ConvertVignette() {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4 rounded-panel border border-rule bg-surface p-4">
      <svg width="76" height="76" viewBox="0 0 76 76" className="shrink-0" aria-hidden>
        <circle cx="38" cy="38" r={r} fill="none" stroke="var(--color-paper-3)" strokeWidth="6" />
        <motion.circle cx="38" cy="38" r={r} fill="none" stroke="var(--color-accent)" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} transform="rotate(-90 38 38)" initial={{ strokeDashoffset: 0 }} animate={{ strokeDashoffset: [0, c] }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }} />
        <text x="38" y="43" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--color-ink)" fontFamily="var(--font-display)">
          45s
        </text>
      </svg>
      <div className="min-w-0">
        <p className="text-sm font-medium">500 USDT is ₦746,370</p>
        <p className="mt-1 text-[13px] text-ink-2">Rate and fee shown first. Locked while you confirm.</p>
      </div>
    </div>
  );
}

function PayoutVignette() {
  return (
    <div className="rounded-panel border border-rule bg-surface p-4">
      <div className="flex items-center gap-3">
        <AssetMark sym="NGN" size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">GTBank 0124</p>
          <p className="text-[13px] text-muted">Adaeze Okonkwo</p>
        </div>
        <div className="text-right">
          <p className="num text-sm font-semibold">₦746,370.00</p>
          <Badge tone="success">Sent</Badge>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[13px] text-ink-2">
        <motion.span initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ type: "spring", delay: 0.5 }} className="flex size-5 items-center justify-center rounded-full bg-success text-paper">
          <Check size={12} strokeWidth={3} />
        </motion.span>
        Or send crypto to the matching chain.
      </div>
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    { n: "Receive", t: "Your own address on each chain.", v: <ReceiveVignette /> },
    { n: "Convert", t: "See the rate, lock it, confirm.", v: <ConvertVignette /> },
    { n: "Cash out", t: "Naira to any bank, or crypto out.", v: <PayoutVignette /> },
  ];
  return (
    <ol className="grid gap-10 md:grid-cols-3">
      {steps.map((s, i) => (
        <Reveal key={s.n} as="li" delay={i * 0.1}>
          <div className="mb-4 flex items-baseline gap-3">
            <span className="font-display text-5xl font-semibold leading-none text-accent-strong">{i + 1}</span>
            <h3 className="font-display text-2xl font-semibold">{s.n}</h3>
          </div>
          <p className="mb-5 text-[15px] text-ink-2">{s.t}</p>
          {s.v}
        </Reveal>
      ))}
    </ol>
  );
}

export function UsdPanel() {
  const rows = [
    { k: "Account name", v: USD_ACCOUNT.name },
    { k: "Account number", v: USD_ACCOUNT.number },
    { k: "Routing number", v: USD_ACCOUNT.routing },
    { k: "Bank", v: USD_ACCOUNT.bank },
  ];
  return (
    <div className="rounded-[22px] bg-surface p-6 text-ink shadow-pop sm:p-8">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AssetMark sym="USD" size={34} />
          <p className="font-display text-lg font-semibold">USD account</p>
        </div>
        <Badge tone="neutral">Sample details</Badge>
      </div>
      <dl className="divide-y divide-rule">
        {rows.map((r) => (
          <div key={r.k} className="flex items-center justify-between gap-4 py-3.5">
            <div className="min-w-0">
              <dt className="text-[13px] text-muted">{r.k}</dt>
              <dd className="num truncate font-medium">{r.v}</dd>
            </div>
            <CopyButton text={r.v} label={`Copy ${r.k}`} compact />
          </div>
        ))}
      </dl>
    </div>
  );
}

export function SecurityRows() {
  const rows = [
    { icon: Scale, t: "Reconciled every day", b: "A double-entry ledger is matched against every provider each morning. Breaks are flagged, not hidden." },
    { icon: Fingerprint, t: "Verified people only", b: "BVN or NIN, a selfie liveness check and sanctions screening before limits open up." },
    { icon: ShieldCheck, t: "Your PIN on every payout", b: "Withdrawal address whitelist, transaction PIN and sign-in alerts on every device." },
  ];
  return (
    <div className="grid gap-px overflow-hidden rounded-panel border border-rule bg-rule md:grid-cols-3">
      {rows.map((r, i) => (
        <Reveal key={r.t} delay={i * 0.08} className="bg-paper p-7">
          <r.icon size={26} className="text-accent-strong" strokeWidth={1.6} />
          <h3 className="mt-5 font-display text-xl font-semibold">{r.t}</h3>
          <p className="mt-2 text-[15px] text-ink-2">{r.b}</p>
        </Reveal>
      ))}
    </div>
  );
}

export const FAQ_ITEMS = [
  { q: "Which coins and networks work?", a: "USDT on Tron, BNB Smart Chain and Polygon, and USDC on Polygon, Base and BNB Smart Chain. Send only the matching network. The app warns you when an address does not fit." },
  { q: "How long does a deposit take to show?", a: "You see it as soon as it is detected. It becomes spendable after the network confirmations are reached, for example 20 on Tron, and after a screening check." },
  { q: "How fast does naira arrive?", a: "Payouts go out from our business account to the bank you choose. Most banks credit within minutes. If a bank rejects it, the naira is returned to your balance automatically." },
  { q: "Can I choose a US or a Nigerian address on the card?", a: "Yes. Pick the billing address when you create the card. Each card keeps the address it was created with." },
  { q: "Who can open a US account?", a: "Accounts that complete Tier 2 verification. Deposits by ACH and wire can be spent on the card or converted to naira." },
  { q: `Is ${BRAND.name} licensed?`, a: "This is a sandbox build. Our licensing status will be shown here before we open to the public." },
];

export function FaqList() {
  return (
    <div className="border-t border-rule">
      {FAQ_ITEMS.map((f, i) => (
        <Disclosure key={f.q} q={f.q} a={f.a} defaultOpen={i === 0} />
      ))}
    </div>
  );
}

export { RailTag };
