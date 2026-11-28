"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { ArrowRight, Check, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo, AssetMark, ChainMark } from "@/components/marks";
import { Button, Field, Input, Segmented, Select, cn } from "@/components/ui";
import { CardVisual } from "@/components/CardVisual";
import { CHAINS, MARKET, SELL_SPREAD, SUPPORTED_ASSETS, sellRate, type ChainId } from "@/lib/data";
import { ngn } from "@/lib/format";
import { BRAND } from "@/lib/brand";

export function Count({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const mv = useMotionValue(value);
  const spring = useSpring(mv, { stiffness: 140, damping: 26 });
  const [txt, setTxt] = useState(format(value));
  useEffect(() => {
    mv.set(value);
  }, [value, mv]);
  useMotionValueEvent(spring, "change", (v) => setTxt(format(v)));
  return <span className={cn("num", className)}>{txt}</span>;
}

const LINKS = [
  { href: "/#rate", label: "Convert" },
  { href: "/#cards", label: "Cards" },
  { href: "/#usd", label: "USD account" },
  { href: "/pricing", label: "Pricing" },
  { href: "/security", label: "Security" },
];

export function MarketingNav() {
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const { scrollY } = useScroll();
  const path = usePathname();
  useMotionValueEvent(scrollY, "change", (y) => setStuck(y > 8));
  useEffect(() => setOpen(false), [path]);
  return (
    <header className={cn("sticky top-0 z-[300] border-b transition-colors duration-200", stuck || open ? "border-rule bg-paper" : "border-transparent bg-paper")}>
      <div className="wrap flex h-[72px] items-center justify-between">
        <Link href="/" aria-label={`${BRAND.name} home`}>
          <Logo size={30} />
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <Link key={l.label} href={l.href} className="text-[15px] font-medium text-ink-2 transition-colors hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <Button variant="ghost" href="/login">
            Log in
          </Button>
          <Button variant="dark" href="/signup">
            Open an account
          </Button>
        </div>
        <button className="rounded-full p-2 hover:bg-paper-2 md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden md:hidden">
            <div className="wrap flex flex-col gap-1 pb-6">
              {LINKS.map((l) => (
                <Link key={l.label} href={l.href} className="rounded-ctl px-2 py-3 text-lg font-medium hover:bg-paper-2">
                  {l.label}
                </Link>
              ))}
              <div className="mt-3 flex gap-2">
                <Button href="/login" full>
                  Log in
                </Button>
                <Button href="/signup" variant="dark" full>
                  Open an account
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function MarketingFooter() {
  const cols = [
    { title: "Product", links: [{ l: "Convert", h: "/#rate" }, { l: "Virtual card", h: "/#cards" }, { l: "USD account", h: "/#usd" }, { l: "Pricing", h: "/pricing" }] },
    { title: "Company", links: [{ l: "Security", h: "/security" }, { l: "Help centre", h: "/help" }, { l: "Contact support", h: "/help#contact" }] },
    { title: "Legal", links: [{ l: "Terms of service", h: "/legal/terms" }, { l: "Privacy policy", h: "/legal/privacy" }, { l: "Risk disclosure", h: "/legal/risk" }] },
    { title: "Account", links: [{ l: "Log in", h: "/login" }, { l: "Open an account", h: "/signup" }, { l: "Team sign in", h: "/admin/login" }] },
  ];
  return (
    <footer className="bg-forest text-on-forest">
      <div className="wrap py-16">
        <div className="grid gap-12 md:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div>
            <Logo tone="paper" size={30} />
            <p className="mt-4 max-w-xs text-sm text-on-forest-muted">Crypto to naira, a dollar card and a US account, built for Nigeria.</p>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <p className="mb-3 text-sm font-medium text-on-forest-muted">{c.title}</p>
              <ul className="space-y-2.5 text-[15px]">
                {c.links.map((l) => (
                  <li key={l.l}>
                    <Link href={l.h} className="transition-colors hover:text-accent">
                      {l.l}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 border-t border-forest-3/60 pt-6 text-[13px] text-on-forest-muted">This is a sandbox build. Rates, balances and people shown are sample data. Licensing status will be published here before launch.</div>
      </div>
    </footer>
  );
}

/* Rate calculator: the page's try-it control. */
export function RateCalculator() {
  const [asset, setAsset] = useState<"USDT" | "USDC">("USDT");
  const [chain, setChain] = useState<ChainId>("tron");
  const [amount, setAmount] = useState("500");
  const chains = SUPPORTED_ASSETS[asset];
  const amt = parseFloat(amount) || 0;
  const market = MARKET[asset];
  const gross = amt * market;
  const spreadCost = gross * SELL_SPREAD;
  const fee = amt > 0 ? 50 : 0;
  const net = Math.max(gross - spreadCost - fee, 0);
  return (
    <div className="rounded-[22px] border border-rule bg-surface p-6 shadow-lift sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Segmented
          options={[
            { id: "USDT", label: "USDT" },
            { id: "USDC", label: "USDC" },
          ]}
          value={asset}
          onChange={(v) => {
            setAsset(v);
            if (!SUPPORTED_ASSETS[v].includes(chain)) setChain(SUPPORTED_ASSETS[v][0]);
          }}
        />
        <span className="text-[13px] text-muted">Sample rate</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="You send">
          <div className="relative">
            <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} className="num h-14 pr-16 font-display text-2xl font-semibold" aria-label="Amount to send" />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-ink-2">{asset}</span>
          </div>
        </Field>
        <Field label="Network">
          <Select value={chain} onChange={(e) => setChain(e.target.value as ChainId)} className="h-14" aria-label="Network">
            {chains.map((c) => (
              <option key={c} value={c}>
                {CHAINS[c].name} ({CHAINS[c].std})
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="mt-6 border-t border-rule pt-6">
        <p className="text-sm text-muted">Lands in your bank</p>
        <p className="mt-1 font-display text-[44px] font-semibold leading-none sm:text-[56px]">
          <Count value={net} format={(n) => ngn(n, 2)} />
        </p>
        <dl className="mt-6 divide-y divide-rule text-sm">
          {[
            ["Market rate", `${ngn(market)} per ${asset}`],
            ["Your rate", `${ngn(sellRate(asset))} per ${asset}`],
            ["Our spread", `${(SELL_SPREAD * 100).toFixed(1)}% (${ngn(spreadCost)})`],
            ["Bank payout fee", ngn(fee)],
            ["Network", `${CHAINS[chain].name}, ${CHAINS[chain].confirmations} confirmations`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="num text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <Button variant="primary" size="lg" href="/signup" full className="mt-6" iconRight={<ArrowRight size={18} />}>
          Convert in the app
        </Button>
      </div>
    </div>
  );
}

/* Card region toggle with a live card preview. */
export function CardRegionDemo() {
  const [region, setRegion] = useState<"US" | "NG">("US");
  const addr = region === "US" ? ["1209 Orange Street", "Wilmington, DE 19801", "United States"] : ["14 Adeola Odeku Street", "Victoria Island, Lagos 101241", "Nigeria"];
  const uses = region === "US" ? ["Amazon, Apple and app stores", "Ad platforms and SaaS", "Stores that check a US address"] : ["Local merchants and delivery", "Merchants that want a Nigerian address", "Subscriptions billed in Nigeria"];
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div className="flex justify-center lg:justify-start">
        <AnimatePresence mode="wait">
          <motion.div key={region} initial={{ opacity: 0, y: 14, rotateX: -12 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="w-full">
            <CardVisual holder="Adaeze Okonkwo" last4={region === "US" ? "4417" : "1209"} expiry={region === "US" ? "07/29" : "11/28"} region={region} skin={region === "US" ? "forest" : "accent"} className="max-w-[420px]" />
          </motion.div>
        </AnimatePresence>
      </div>
      <div>
        <Segmented
          options={[
            { id: "US", label: "US address" },
            { id: "NG", label: "Nigerian address" },
          ]}
          value={region}
          onChange={setRegion}
        />
        <p className="mt-6 text-sm text-muted">Billing address on the card</p>
        <AnimatePresence mode="wait">
          <motion.div key={region} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <address className="mt-1 font-display text-2xl font-semibold not-italic leading-snug">
              {addr.map((l) => (
                <span key={l} className="block">
                  {l}
                </span>
              ))}
            </address>
            <ul className="mt-6 space-y-2.5">
              {uses.map((u) => (
                <li key={u} className="flex items-center gap-3 text-[15px] text-ink-2">
                  <span className="flex size-5 items-center justify-center rounded-full bg-ink text-paper">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {u}
                </li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
        <Button variant="dark" href="/signup" className="mt-8" iconRight={<ArrowRight size={16} />}>
          Get a card
        </Button>
      </div>
    </div>
  );
}

/* Hero overlay tags (label art). */
export function HeroTags() {
  return (
    <div className="pointer-events-none absolute inset-x-5 bottom-5 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 rounded-full bg-forest-2/80 py-1.5 pl-1.5 pr-4 text-sm text-on-forest">
        <AssetMark sym="USDT" size={26} />
        USDT
        <ChainMark chain="tron" size={16} />
        <span className="text-on-forest-muted">Tron</span>
      </div>
      <ArrowRight className="text-accent" size={20} aria-hidden />
      <div className="flex items-center gap-2 rounded-full bg-forest-2/80 py-1.5 pl-1.5 pr-4 text-sm text-on-forest">
        <AssetMark sym="NGN" size={26} />
        Any Nigerian bank
      </div>
    </div>
  );
}
