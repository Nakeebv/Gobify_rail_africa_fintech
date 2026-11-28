import type { Metadata } from "next";
import { RailTag, Reveal } from "@/components/marks";
import { Button } from "@/components/ui";

export const metadata: Metadata = { title: "Security" };

const sections = [
  { t: "Your account", items: ["Sign in with a code sent to your phone", "Sign-in alerts for every new device", "Log out other devices in one tap", "Anti-phishing phrase in our emails"] },
  { t: "Your money", items: ["A double-entry ledger records every movement", "Every provider balance is reconciled each morning", "Deposits are screened before they are spendable", "Failed naira payouts are returned automatically"] },
  { t: "Your withdrawals", items: ["Transaction PIN on every conversion and payout", "Withdrawal address whitelist, optional but advised", "Address checks catch the wrong network before you send", "Limits rise only after verification"] },
  { t: "Your data", items: ["Handled under the Nigeria Data Protection Act", "BVN and NIN are used to verify you and nothing else", "Card details stay hidden until you reveal them", "Ask for your data or its deletion at any time"] },
];

export default function Security() {
  return (
    <div className="wrap py-16 sm:py-24">
      <Reveal className="max-w-2xl">
        <RailTag>Security</RailTag>
        <h1 className="mt-5 text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-[1]">Checks you can see.</h1>
        <p className="mt-5 text-lg text-ink-2">Security here is a set of habits built into every screen.</p>
      </Reveal>
      <div className="mt-14 grid gap-x-16 gap-y-12 md:grid-cols-2">
        {sections.map((s, i) => (
          <Reveal key={s.t} delay={(i % 2) * 0.08}>
            <h2 className="border-b border-ink pb-3 text-2xl font-semibold">{s.t}</h2>
            <ul className="divide-y divide-rule">
              {s.items.map((it) => (
                <li key={it} className="py-3.5 text-[15px] text-ink-2">
                  {it}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
      <div className="mt-14 flex flex-wrap gap-3">
        <Button variant="primary" size="lg" href="/signup">
          Open an account
        </Button>
        <Button size="lg" href="/help#contact">
          Report a security issue
        </Button>
      </div>
    </div>
  );
}
