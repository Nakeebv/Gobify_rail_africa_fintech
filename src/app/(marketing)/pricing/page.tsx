import type { Metadata } from "next";
import { RailTag, Reveal } from "@/components/marks";
import { Button } from "@/components/ui";
import { CHAINS, SPREAD_TIERS } from "@/lib/data";
import { ngn, usd } from "@/lib/format";

export const metadata: Metadata = { title: "Pricing" };

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-panel border border-rule bg-surface">
      <table className="w-full min-w-[480px] text-left text-[15px]">
        <thead>
          <tr className="border-b border-rule text-sm text-muted">
            {head.map((h, i) => (
              <th key={h} className={`px-5 py-3 font-medium ${i === head.length - 1 ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-rule/70 last:border-0">
              {r.map((c, j) => (
                <td key={j} className={`num px-5 py-3.5 ${j === r.length - 1 ? "text-right font-medium" : ""}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Pricing() {
  return (
    <div className="wrap py-16 sm:py-24">
      <Reveal className="max-w-2xl">
        <RailTag>Pricing</RailTag>
        <h1 className="mt-5 text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-[1]">One spread. Plain fees.</h1>
        <p className="mt-5 text-lg text-ink-2">We earn from the gap between the market rate and your rate, and from a few flat fees. All of it is shown before you confirm.</p>
      </Reveal>

      <div className="mt-16 grid gap-14 lg:grid-cols-2">
        <Reveal>
          <h2 className="mb-2 text-2xl font-semibold">Crypto to naira spread</h2>
          <p className="mb-5 text-[15px] text-muted">Lower spreads as your 30 day volume grows.</p>
          <Table head={["Tier", "30 day volume", "Spread"]} rows={SPREAD_TIERS.map((t) => [t.name, t.from === 0 ? "Any" : `From ${usd(t.from, 0)}`, `${t.spread.toFixed(1)}%`])} />
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className="mb-2 text-2xl font-semibold">Payouts and cards</h2>
          <p className="mb-5 text-[15px] text-muted">Flat fees. Deposits are free.</p>
          <Table
            head={["Item", "Fee"]}
            rows={[
              ["Crypto deposit", "Free"],
              ["Naira bank payout", ngn(50, 0)],
              ["Virtual card creation", usd(3, 0)],
              ["Card funding", "1.5%"],
              ["USD account deposit", "0.5%"],
              ["USD to naira conversion", "1.3% spread"],
            ]}
          />
        </Reveal>
      </div>

      <Reveal className="mt-14">
        <h2 className="mb-2 text-2xl font-semibold">Crypto withdrawal network fees</h2>
        <p className="mb-5 text-[15px] text-muted">Passed through at cost. Cheaper networks are shown first in the app.</p>
        <Table
          head={["Network", "Standard", "Confirmations", "Fee"]}
          rows={(["base", "polygon", "bsc", "tron"] as const).map((c) => [CHAINS[c].name, CHAINS[c].std, CHAINS[c].confirmations, usd(CHAINS[c].feeUsd)])}
        />
      </Reveal>

      <p className="mt-8 max-w-2xl text-[13px] text-muted">These are sandbox prices. We give 30 days written notice before any price change.</p>
      <div className="mt-8">
        <Button variant="primary" size="lg" href="/signup">
          Open an account
        </Button>
      </div>
    </div>
  );
}
