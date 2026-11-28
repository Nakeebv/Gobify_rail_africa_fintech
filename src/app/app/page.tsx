"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDownToLine, ArrowLeftRight, ArrowRight, ArrowUpFromLine, CreditCard } from "lucide-react";
import { useState } from "react";
import { Count } from "@/components/marketing";
import { Donut, Sparkline } from "@/components/charts";
import { CardVisual } from "@/components/CardVisual";
import { WalletMark, AssetMark } from "@/components/marks";
import { TxTable } from "@/components/txui";
import { Badge, Button, Notice, Panel, Progress, Segmented, Stat } from "@/components/ui";
import { CARDS, ME, MARKET, MY_TXS, NGN_BALANCE, RATE_HISTORY, USD_ACCOUNT_BALANCE, WALLETS, CHAINS, sellRate } from "@/lib/data";
import { crypto, ngn, usd } from "@/lib/format";

export default function Dashboard() {
  const [cur, setCur] = useState<"NGN" | "USD">("NGN");
  const cryptoUsd = WALLETS.reduce((s, w) => s + w.balance, 0);
  const cryptoNgn = cryptoUsd * sellRate("USDT");
  const total = cryptoNgn + NGN_BALANCE + USD_ACCOUNT_BALANCE * MARKET.USD;
  const shown = cur === "NGN" ? total : total / MARKET.USD;
  const pending = WALLETS.find((w) => w.pending > 0);
  const card = CARDS[0];
  const actions = [
    { href: "/app/receive", label: "Receive", icon: ArrowDownToLine },
    { href: "/app/convert", label: "Convert", icon: ArrowLeftRight },
    { href: "/app/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
    { href: "/app/cards/new", label: "New card", icon: CreditCard },
  ];
  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight sm:text-[32px]">Good morning, {ME.name.split(" ")[0]}</h1>
          <p className="mt-1 text-muted">Tuesday 14 July. Here is where your money sits.</p>
        </div>
        <Segmented size="sm" options={[{ id: "NGN", label: "Naira" }, { id: "USD", label: "Dollars" }]} value={cur} onChange={setCur} />
      </motion.div>

      {pending && (
        <Notice tone="info" title={`${pending.pending} ${pending.sym} is arriving on ${CHAINS[pending.chain].name}`} action={<Button size="sm" href="/app/receive">Track deposit</Button>}>
          <div className="mt-2 w-64 max-w-full">
            <Progress value={14 / 20} />
            <p className="mt-1 text-[13px]">14 of 20 confirmations</p>
          </div>
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel className="overflow-hidden" pad={false}>
          <div className="bg-forest p-6 text-on-forest sm:p-8">
            <p className="text-sm text-on-forest-muted">Total balance</p>
            <p className="mt-2 font-display text-[clamp(2.25rem,4.6vw,3.5rem)] font-semibold leading-none">
              <Count value={shown} format={(n) => (cur === "NGN" ? ngn(n) : usd(n))} />
            </p>
            <p className="mt-3 text-sm text-on-forest-muted">Crypto valued at your sell rate. USD account valued at {ngn(MARKET.USD)}.</p>
            <div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {actions.map((a) => (
                <Link key={a.href} href={a.href} className="flex items-center gap-2.5 rounded-ctl bg-forest-2 px-3.5 py-3 text-sm font-medium transition-colors hover:bg-forest-3">
                  <a.icon size={18} className="text-accent" />
                  {a.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="grid gap-px bg-rule sm:grid-cols-3">
            <div className="bg-surface p-5">
              <Stat label="Naira balance" value={ngn(NGN_BALANCE)} hint={<Link href="/app/withdraw" className="font-medium text-ink underline underline-offset-4">Withdraw</Link>} />
            </div>
            <div className="bg-surface p-5">
              <Stat label="Crypto wallets" value={usd(cryptoUsd)} hint="4 wallets" />
            </div>
            <div className="bg-surface p-5">
              <Stat label="USD account" value={usd(USD_ACCOUNT_BALANCE)} hint={<Link href="/app/usd-account" className="font-medium text-ink underline underline-offset-4">Details</Link>} />
            </div>
          </div>
        </Panel>

        <Panel title="USDT to NGN" description="Your sell rate today" action={<Badge tone="success">+0.9%</Badge>}>
          <p className="num font-display text-[34px] font-semibold leading-none">{ngn(sellRate("USDT"))}</p>
          <Sparkline values={RATE_HISTORY} className="mt-4 h-16 w-full" stroke="var(--color-accent-strong)" />
          <p className="mt-3 text-[13px] text-muted">Market {ngn(MARKET.USDT)}, spread 1.3%</p>
          <Button variant="dark" full className="mt-5" href="/app/convert" iconRight={<ArrowRight size={16} />}>
            Convert now
          </Button>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr_1fr]">
        <Panel title="Wallets" action={<Link href="/app/wallets" className="text-sm font-medium text-ink-2 hover:text-ink">See all</Link>} className="lg:col-span-1" pad={false}>
          <ul className="divide-y divide-rule">
            {WALLETS.map((w) => (
              <li key={w.id}>
                <Link href={`/app/wallets/${w.id}`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-paper">
                  <WalletMark sym={w.sym} chain={w.chain} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{w.sym}</p>
                    <p className="text-[13px] text-muted">{CHAINS[w.chain].name}</p>
                  </div>
                  <p className="num text-sm font-medium">{crypto(w.balance, "")}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Allocation">
          <Donut
            parts={[
              { label: "Naira", value: NGN_BALANCE / MARKET.USD, color: "var(--color-ngn)" },
              { label: "USDT", value: WALLETS.filter((w) => w.sym === "USDT").reduce((s, w) => s + w.balance, 0), color: "var(--color-usdt)" },
              { label: "USDC", value: WALLETS.filter((w) => w.sym === "USDC").reduce((s, w) => s + w.balance, 0), color: "var(--color-usdc)" },
              { label: "USD account", value: USD_ACCOUNT_BALANCE, color: "var(--color-accent)" },
            ]}
          />
        </Panel>
        <Panel title="Your card" action={<Link href="/app/cards" className="text-sm font-medium text-ink-2 hover:text-ink">All cards</Link>}>
          <CardVisual holder={ME.name} last4={card.last4} expiry={card.expiry} region={card.region} skin={card.skin} />
          <p className="num mt-3 text-sm text-muted">Balance {usd(card.balance)}</p>
        </Panel>
      </div>

      <Panel title="Recent activity" action={<Button size="sm" href="/app/transfers">View all</Button>} pad={false}>
        <TxTable rows={MY_TXS.slice(0, 6)} base="/app/transfers" />
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <AssetMark sym="NGN" size={40} />
            <div>
              <p className="font-display font-semibold">Raise your daily limit to ₦25,000,000</p>
              <p className="text-sm text-muted">Add a proof of address to reach Tier 3.</p>
            </div>
          </div>
          <Button variant="primary" href="/app/kyc">Upgrade verification</Button>
        </div>
      </Panel>
    </div>
  );
}
