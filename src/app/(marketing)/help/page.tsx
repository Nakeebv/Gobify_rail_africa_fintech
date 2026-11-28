"use client";

import { useMemo, useState } from "react";
import { FAQ_ITEMS } from "@/components/landing";
import { RailTag } from "@/components/marks";
import { Button, Disclosure, Field, Input, SearchInput, Select, Textarea, useToast } from "@/components/ui";

const MORE = [
  { q: "Why is my deposit still confirming?", a: "Each network needs a set number of confirmations before funds are spendable. Tron needs 20, BNB Smart Chain 15, Polygon 30 and Base 12." },
  { q: "I sent funds on the wrong network", a: "Open a support ticket with the transaction hash. Recovery is not always possible, which is why the app checks addresses before you send." },
  { q: "My naira payout failed", a: "The naira is returned to your balance automatically, usually within minutes. If it is not, open a ticket with the payout reference." },
  { q: "How do I raise my limits?", a: "Complete Tier 2 or Tier 3 verification under Verification in the app." },
  { q: "How do I freeze a card?", a: "Open the card and tap Freeze. You can unfreeze it any time." },
];

export default function Help() {
  const [q, setQ] = useState("");
  const toast = useToast();
  const items = useMemo(() => [...FAQ_ITEMS, ...MORE].filter((i) => (i.q + i.a).toLowerCase().includes(q.toLowerCase())), [q]);
  return (
    <div className="wrap py-16 sm:py-24">
      <div className="max-w-2xl">
        <RailTag>Help centre</RailTag>
        <h1 className="mt-5 text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-[1]">How can we help?</h1>
        <SearchInput value={q} onChange={setQ} placeholder="Search questions" className="mt-8 max-w-md" />
      </div>
      <div className="mt-12 grid gap-14 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="border-t border-rule">
          {items.map((f) => (
            <Disclosure key={f.q} q={f.q} a={f.a} />
          ))}
          {!items.length && <p className="py-10 text-muted">Nothing matches that. Send us a message instead.</p>}
        </div>
        <form
          id="contact"
          className="h-fit space-y-4 rounded-panel border border-rule bg-surface p-6"
          onSubmit={(e) => {
            e.preventDefault();
            toast({ title: "Message sent", body: "We reply within one working day." });
            (e.target as HTMLFormElement).reset();
          }}
        >
          <h2 className="text-xl font-semibold">Contact support</h2>
          <Field label="Email">
            <Input type="email" required placeholder="you@example.com" />
          </Field>
          <Field label="Topic">
            <Select defaultValue="deposit">
              <option value="deposit">A deposit</option>
              <option value="payout">A naira payout</option>
              <option value="card">My card</option>
              <option value="usd">USD account</option>
              <option value="security">Security</option>
            </Select>
          </Field>
          <Field label="Message">
            <Textarea required placeholder="Include a transaction reference if you have one." />
          </Field>
          <Button type="submit" variant="dark" full>
            Send message
          </Button>
        </form>
      </div>
    </div>
  );
}
