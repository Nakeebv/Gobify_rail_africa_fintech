import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui";
import { AssetMark, RailTag, Reveal } from "@/components/marks";
import { Badge } from "@/components/ui";
import { Scene3DView } from "@/components/SceneLoader";
import { CardRegionDemo, HeroTags, RateCalculator } from "@/components/marketing";
import { FaqList, HowItWorks, SecurityRows, UsdPanel } from "@/components/landing";

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="wrap grid items-center gap-10 pb-16 pt-8 lg:min-h-[calc(100svh-72px)] lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pb-12 lg:pt-4">
        <div className="min-w-0">
          <h1 className="text-[clamp(2.75rem,5.6vw,5.25rem)] font-semibold leading-[0.98]">
            Your money.
            <br />
            Your world. One wallet.
          </h1>
          <p className="mt-6 max-w-md text-[clamp(1.05rem,1vw+0.8rem,1.3rem)] text-ink-2">Receive, hold and send supported stablecoins across chains, then cash out to any Nigerian bank.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button variant="primary" size="lg" href="/signup" iconRight={<ArrowRight size={18} />}>
              Open an account
            </Button>
            <Button variant="secondary" size="lg" href="/#rate">
              Try the rate calculator
            </Button>
          </div>
        </div>
        <div className="relative h-[420px] overflow-hidden rounded-[28px] bg-forest sm:h-[520px] lg:h-[min(600px,calc(100svh-120px))]">
          <div className="rule-grid absolute inset-0 opacity-[0.09]" aria-hidden />
          <Scene3DView className="absolute inset-0" />
          <HeroTags />
        </div>
      </section>

      {/* Rate calculator */}
      <section id="rate" className="border-t border-rule bg-paper-2 py-20 sm:py-28">
        <div className="wrap grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <Reveal>
            <RailTag>Convert</RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05]">See what lands in your bank before you send.</h2>
            <p className="mt-5 max-w-md text-lg text-ink-2">Every fee is on the screen. The rate is locked for 45 seconds once you confirm.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <RateCalculator />
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="mb-14 max-w-xl">
            <RailTag>How it works</RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05]">Three steps, one balance.</h2>
          </Reveal>
          <HowItWorks />
        </div>
      </section>

      {/* Supported assets — sourced from what the provider actually supports */}
      <section id="assets" className="border-t border-rule py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="mb-12 max-w-xl">
            <RailTag>Supported assets</RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05]">Stablecoins on the networks you already use.</h2>
            <p className="mt-5 text-lg text-ink-2">
              Each asset is held per network. Send only the network you selected — an address is
              never shared across chains.
            </p>
          </Reveal>
          <div className="grid gap-px overflow-hidden rounded-panel border border-rule bg-rule sm:grid-cols-2">
            {[
              { sym: "USDT", chains: ["Ethereum", "BNB Smart Chain", "Polygon", "Tron"], note: "Wallet deposits and withdrawals" },
              { sym: "USDC", chains: ["Ethereum", "BNB Smart Chain", "Polygon", "Base"], note: "Wallet deposits and withdrawals" },
            ].map((row) => (
              <div key={row.sym} className="bg-surface p-7">
                <div className="flex items-center gap-3">
                  <AssetMark sym={row.sym} size={34} />
                  <p className="font-display text-xl font-semibold">{row.sym}</p>
                </div>
                <ul className="mt-5 space-y-2.5">
                  {row.chains.map((c) => (
                    <li key={c} className="flex items-center gap-3 text-[15px] text-ink-2">
                      <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                      {c}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[13px] text-muted">{row.note}</p>
              </div>
            ))}
            <div className="bg-surface p-7">
              <div className="flex items-center gap-3">
                <AssetMark sym="BTC" size={34} />
                <p className="font-display text-xl font-semibold">Bitcoin</p>
                <Badge tone="neutral">Payout only</Badge>
              </div>
              <ul className="mt-5 space-y-2.5 text-[15px] text-ink-2">
                <li className="flex items-start gap-3">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                  Settle stablecoin balances to an external Bitcoin address
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-rule" aria-hidden />
                  <span className="text-muted">
                    No Bitcoin wallet, deposit address or BTC custody is offered
                  </span>
                </li>
              </ul>
              <p className="mt-4 text-[13px] text-muted">
                Bitcoin is available as a payout destination only, and only once the settlement
                provider enables it for the account.
              </p>
            </div>
          </div>
          <p className="mt-6 max-w-2xl text-[13px] text-muted">
            Naira payouts are currently available from Ethereum, Base and Polygon. Deposits and
            withdrawals on Tron and BNB Smart Chain work, but cashing out to a bank from those
            networks is not yet enabled.
          </p>
        </div>
      </section>

      {/* Local settlement corridors */}
      <section id="corridors" className="border-t border-rule bg-paper-2 py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="mb-12 max-w-2xl">
            <RailTag>Settlement</RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05]">
              Settle stablecoins directly to local bank accounts across Africa.
            </h2>
            <p className="mt-5 text-lg text-ink-2">
              Convert and settle supported stablecoins into local currencies through local payout
              rails across Nigeria, Ghana, Kenya, Uganda, Tanzania and South Africa.
            </p>
          </Reveal>

          <div className="grid gap-px overflow-hidden rounded-panel border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3">
            {[
              { country: "Nigeria", code: "NGN", name: "Nigerian naira" },
              { country: "Ghana", code: "GHS", name: "Ghanaian cedi" },
              { country: "Kenya", code: "KES", name: "Kenyan shilling" },
              { country: "Uganda", code: "UGX", name: "Ugandan shilling" },
              { country: "Tanzania", code: "TZS", name: "Tanzanian shilling" },
              { country: "South Africa", code: "ZAR", name: "South African rand" },
            ].map((m) => (
              <div key={m.code} className="bg-surface px-6 py-5">
                <p className="text-[13px] text-muted">{m.country}</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="num font-display text-xl font-semibold">{m.code}</span>
                  <span className="text-[13px] text-muted">{m.name}</span>
                </p>
              </div>
            ))}
          </div>

          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { t: "Six local currencies", b: "Payouts in NGN, GHS, KES, UGX, TZS and ZAR." },
              { t: "Same day on most corridors", b: "Subject to provider availability, banking hours, compliance checks and payout conditions." },
              { t: "Activate what you need", b: "Only the corridors you activate are offered; more can be added as the business expands." },
              { t: "Status on every change", b: "Webhooks carry each payout state change through its lifecycle." },
            ].map((f) => (
              <li key={f.t}>
                <p className="font-display text-[15px] font-semibold">{f.t}</p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{f.b}</p>
              </li>
            ))}
          </ul>

          <p className="mt-8 max-w-3xl text-[13px] leading-relaxed text-muted">
            Corridor availability depends on provider approval and configuration. A currency shown
            here is a supported settlement option, not a guarantee that it is enabled for any
            particular account. Payouts are made in the currency of the destination country, and the
            account country, destination bank and currency are validated together.
          </p>
        </div>
      </section>

      {/* Cards */}
      <section id="cards" className="border-t border-rule py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="mb-12 max-w-xl">
            <RailTag>
              <span className="text-muted">Planned · Virtual card</span>
            </RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05] text-muted">One dollar card, two billing addresses.</h2>
            <p className="mt-5 max-w-lg text-[15px] text-muted">
              Not available yet. Card issuance is not part of the current release and is shown here
              so you know what is coming, not as something you can open today.
            </p>
          </Reveal>
          <CardRegionDemo />
        </div>
      </section>

      {/* USD account */}
      <section id="usd" className="bg-forest py-20 text-on-forest sm:py-28">
        <div className="wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <RailTag>
              <span className="text-on-forest-muted">Planned · USD account</span>
            </RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05] text-on-forest-muted">Get paid in dollars like a US bank would.</h2>
            <p className="mt-5 max-w-md text-lg text-on-forest-muted">Not available yet, and outside this release. It is listed so the roadmap is honest.</p>
            <div className="mt-8">
              <Button variant="light" size="lg" href="/#assets">
                See supported assets
              </Button>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <UsdPanel />
          </Reveal>
        </div>
      </section>

      {/* Security */}
      <section className="py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="mb-12 max-w-xl">
            <RailTag>Security</RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05]">Built to be checked.</h2>
          </Reveal>
          <SecurityRows />
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-rule py-20 sm:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <RailTag>Questions</RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05]">Asked often.</h2>
            <Button variant="secondary" href="/help" className="mt-6">
              Visit the help centre
            </Button>
          </Reveal>
          <Reveal delay={0.08}>
            <FaqList />
          </Reveal>
        </div>
      </section>

      {/* Closing */}
      <section className="wrap pb-24">
        <div className="relative overflow-hidden rounded-[28px] bg-accent px-8 py-14 text-accent-ink sm:px-14 sm:py-20">
          <h2 className="max-w-2xl text-[clamp(2rem,4vw,3.75rem)] font-semibold leading-[1.02]">Plug in and get paid.</h2>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="dark" size="lg" href="/signup">
              Open an account
            </Button>
            <Button variant="secondary" size="lg" href="/login">
              Log in
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
