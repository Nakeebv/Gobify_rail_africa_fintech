"use client";

import { useState } from "react";
import { ArrowDownToLine, Banknote, Bell, ShieldCheck, TrendingUp, UserCheck, type LucideIcon } from "lucide-react";
import { Button, EmptyState, PageHeader, Panel, Segmented, cn } from "@/components/ui";
import { NOTIFS } from "@/lib/data";
import { relTime } from "@/lib/format";

const ICON: Record<string, LucideIcon> = { deposit: ArrowDownToLine, payout: Banknote, security: ShieldCheck, rate: TrendingUp, kyc: UserCheck };

export default function NotificationsPage() {
  const [items, setItems] = useState(NOTIFS);
  const [f, setF] = useState<"all" | "unread">("all");
  const shown = items.filter((n) => f === "all" || n.unread);
  return (
    <>
      <PageHeader title="Notifications" actions={<><Segmented size="sm" options={[{ id: "all", label: "All" }, { id: "unread", label: "Unread" }]} value={f} onChange={setF} /><Button size="sm" onClick={() => setItems((p) => p.map((n) => ({ ...n, unread: false })))}>Mark all read</Button></>} />
      <Panel pad={false} className="max-w-3xl">
        {shown.length ? (
          <ul className="divide-y divide-rule">
            {shown.map((n) => {
              const I = ICON[n.kind] ?? Bell;
              return (
                <li key={n.id}>
                  <button onClick={() => setItems((p) => p.map((x) => (x.id === n.id ? { ...x, unread: false } : x)))} className="flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-paper">
                    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", n.unread ? "bg-accent-soft text-accent-ink" : "bg-paper-2 text-ink-2")}><I size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{n.title}</span>
                      <span className="block text-sm text-muted">{n.body}</span>
                      <span className="mt-1 block text-xs text-muted">{relTime(n.at)}</span>
                    </span>
                    {n.unread && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="You are all caught up" body="New alerts show up here." />
        )}
      </Panel>
    </>
  );
}
