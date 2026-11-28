"use client";

import { useState } from "react";
import { StatStrip, Toolbar } from "@/components/admin";
import { Badge, Button, DataTable, Field, Input, PageHeader, Panel, SearchInput, StatusBadge, Toggle, useToast, type Column } from "@/components/ui";
import { CARD_PROGRAM, USERS } from "@/lib/data";
import { usd } from "@/lib/format";

type IssuedCard = { id: string; user: string; last4: string; region: "US" | "NG"; status: "active" | "frozen"; balance: number; spend: number };
const ISSUED: IssuedCard[] = [
  { id: "ic1", user: USERS[0].name, last4: "4417", region: "US", status: "active", balance: 215.4, spend: 80.2 },
  { id: "ic2", user: USERS[0].name, last4: "1209", region: "NG", status: "active", balance: 48, spend: 12 },
  { id: "ic3", user: USERS[2].name, last4: "7711", region: "US", status: "active", balance: 1820, spend: 940.5 },
  { id: "ic4", user: USERS[7].name, last4: "8830", region: "US", status: "frozen", balance: 0, spend: 0 },
  { id: "ic5", user: USERS[9].name, last4: "3052", region: "NG", status: "active", balance: 120, spend: 64 },
  { id: "ic6", user: USERS[14].name, last4: "9004", region: "US", status: "frozen", balance: 460, spend: 410 },
];

export default function AdminCards() {
  const toast = useToast();
  const [cards, setCards] = useState(ISSUED);
  const [prog, setProg] = useState(CARD_PROGRAM.map((p) => ({ ...p, on: p.status === "active" })));
  const [q, setQ] = useState("");
  const [fee, setFee] = useState("3");
  const cols: Column<IssuedCard>[] = [
    { key: "u", header: "Customer", render: (c) => <span className="font-medium">{c.user}</span> },
    { key: "l", header: "Card", render: (c) => <span className="num">Ending {c.last4}</span> },
    { key: "r", header: "Billing address", render: (c) => <Badge tone={c.region === "US" ? "info" : "accent"}>{c.region === "US" ? "United States" : "Nigeria"}</Badge> },
    { key: "s", header: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "b", header: "Balance", align: "right", render: (c) => <span className="num">{usd(c.balance)}</span> },
    { key: "sp", header: "Spent this month", align: "right", render: (c) => <span className="num">{usd(c.spend)}</span> },
    { key: "a", header: "", align: "right", render: (c) => <Button size="sm" onClick={() => { setCards((p) => p.map((x) => (x.id === c.id ? { ...x, status: c.status === "active" ? "frozen" : "active" } : x))); toast({ title: c.status === "active" ? "Card frozen" : "Card unfrozen", body: `${c.user}, ending ${c.last4}`, tone: "info" }); }}>{c.status === "active" ? "Freeze" : "Unfreeze"}</Button> },
  ];
  return (
    <>
      <PageHeader title="Cards program" description="Virtual USD cards with a US or a Nigerian billing address, issued through Bridgecard." />
      <StatStrip className="mb-6" items={[{ label: "Cards issued", value: prog.reduce((s, p) => s + p.cards, 0) }, { label: "Issuer balance", value: usd(12480.5), hint: "funds held at the issuer" }, { label: "Spend this month", value: usd(41830, 0) }, { label: "Declines", value: "3.1%" }]} />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Programs" pad={false}>
          <ul className="divide-y divide-rule">
            {prog.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="min-w-[200px] flex-1"><p className="font-medium">{p.name}</p><p className="text-[13px] text-muted">{p.issuer}, {p.cards} cards</p></div>
                <Toggle checked={p.on} label={p.name} onChange={(v) => { setProg((x) => x.map((y) => (y.id === p.id ? { ...y, on: v } : y))); toast({ title: `${p.name} ${v ? "enabled" : "paused"}`, tone: "info" }); }} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Pricing">
          <div className="space-y-4">
            <Field label="Creation fee (USD)"><Input value={fee} onChange={(e) => setFee(e.target.value.replace(/[^0-9.]/g, ""))} className="num" /></Field>
            <Field label="Funding fee"><Input defaultValue="1.5%" /></Field>
            <Button variant="dark" onClick={() => toast({ title: "Card pricing saved", body: "Recorded in the audit log." })}>Save pricing</Button>
          </div>
        </Panel>
      </div>
      <Panel title="Issued cards" className="mt-6" pad={false}>
        <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Customer or last four digits" className="min-w-[240px] flex-1" /></Toolbar>
        <DataTable columns={cols} rows={cards.filter((c) => (c.user + c.last4).toLowerCase().includes(q.toLowerCase()))} rowKey={(c) => c.id} />
      </Panel>
    </>
  );
}
