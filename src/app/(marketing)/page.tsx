import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui";
import { RailTag, Reveal } from "@/components/marks";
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
            Crypto in.
            <br />
            Naira in your bank.
          </h1>
          <p className="mt-6 max-w-md text-[clamp(1.05rem,1vw+0.8rem,1.3rem)] text-ink-2">A wallet for every account, a rate you can lock, and payout to any Nigerian bank.</p>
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

      {/* Cards */}
      <section id="cards" className="border-t border-rule py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="mb-12 max-w-xl">
            <RailTag>Virtual card</RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05]">One dollar card, two billing addresses.</h2>
          </Reveal>
          <CardRegionDemo />
        </div>
      </section>

      {/* USD account */}
      <section id="usd" className="bg-forest py-20 text-on-forest sm:py-28">
        <div className="wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <RailTag>
              <span className="text-on-forest">USD account</span>
            </RailTag>
            <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.25rem)] font-semibold leading-[1.05]">Get paid in dollars like a US bank would.</h2>
            <p className="mt-5 max-w-md text-lg text-on-forest-muted">Receive ACH and wire payments, then spend with the card or convert to naira.</p>
            <div className="mt-8">
              <Button variant="light" size="lg" href="/signup">
                Request an account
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
