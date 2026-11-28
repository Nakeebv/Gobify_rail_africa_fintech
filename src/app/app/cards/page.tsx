"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useState } from "react";
import { CardVisual } from "@/components/CardVisual";
import { Badge, Button, Notice, PageHeader, Panel, Progress, Toggle, useToast } from "@/components/ui";
import { CARDS, ME } from "@/lib/data";
import { usd } from "@/lib/format";
import { Reveal } from "@/components/marks";

export default function CardsPage() {
  const toast = useToast();
  const [frozen, setFrozen] = useState<Record<string, boolean>>(Object.fromEntries(CARDS.map((c) => [c.id, c.status === "frozen"])));
  return (
    <>
      <PageHeader title="Cards" description="Virtual dollar cards. Choose a US or Nigerian billing address when you create one." actions={<Button variant="primary" icon={<Plus size={16} />} href="/app/cards/new">New card</Button>} />
      <Notice tone="warn" title="This product is not available yet">
        Cards are outside the current release. Nothing on this page can issue, fund or authorise a
        card, and no balance shown here is real.
      </Notice>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {CARDS.map((c, i) => (
          <Reveal key={c.id} delay={i * 0.07}>
            <Panel pad={false}>
              <Link href={`/app/cards/${c.id}`} className="block rounded-t-panel bg-paper-2 p-5" aria-label={`Open card ${c.name}`}>
                <CardVisual holder={ME.name} last4={c.last4} expiry={c.expiry} region={c.region} skin={c.skin} frozen={frozen[c.id]} />
              </Link>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-semibold">{c.name}</p>
                    <p className="text-[13px] text-muted">{c.region === "US" ? "US billing address" : "Nigerian billing address"}</p>
                  </div>
                  <Badge tone={frozen[c.id] ? "info" : "success"}>{frozen[c.id] ? "Frozen" : "Active"}</Badge>
                </div>
                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <p className="text-[13px] text-muted">Balance</p>
                    <p className="num font-display text-xl font-semibold">{usd(c.balance)}</p>
                  </div>
                  <p className="num text-[13px] text-muted">Limit {usd(c.limit, 0)}</p>
                </div>
                <div className="mt-3"><Progress value={c.balance / c.limit} /></div>
                <div className="mt-4 flex items-center justify-between border-t border-rule pt-4">
                  <label className="flex items-center gap-2.5 text-sm text-ink-2">
                    <Toggle checked={frozen[c.id]} label={`Freeze ${c.name}`} onChange={(v) => { setFrozen((p) => ({ ...p, [c.id]: v })); toast({ title: v ? "Card frozen" : "Card unfrozen", body: `${c.name} ending ${c.last4}`, tone: "info" }); }} />
                    Freeze
                  </label>
                  <Button size="sm" href={`/app/cards/${c.id}`}>Manage</Button>
                </div>
              </div>
            </Panel>
          </Reveal>
        ))}
      </div>
    </>
  );
}
