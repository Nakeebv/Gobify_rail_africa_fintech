"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Snowflake } from "lucide-react";
import { useEffect, useState } from "react";
import { CardVisual } from "@/components/CardVisual";
import { Avatar, Badge, Button, ConfirmModal, CopyButton, EmptyState, Field, Input, KV, Modal, PageHeader, Panel, PinModal, Progress, Select, StatusBadge, useToast } from "@/components/ui";
import { CARDS, CARD_TXS, ME } from "@/lib/data";
import { relTime, usd } from "@/lib/format";

export default function CardDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const card = CARDS.find((c) => c.id === id);
  const [frozen, setFrozen] = useState(card?.status === "frozen");
  const [reveal, setReveal] = useState(false);
  const [pin, setPin] = useState(false);
  const [fund, setFund] = useState(false);
  const [limit, setLimit] = useState(false);
  const [kill, setKill] = useState(false);
  const [bal, setBal] = useState(card?.balance ?? 0);
  const [amt, setAmt] = useState("25");
  const [lim, setLim] = useState(String(card?.limit ?? 1000));
  const [currentLimit, setCurrentLimit] = useState(card?.limit ?? 1000);

  useEffect(() => {
    if (!reveal) return;
    const t = setTimeout(() => setReveal(false), 20000);
    return () => clearTimeout(t);
  }, [reveal]);

  if (!card)
    return (
      <Panel>
        <EmptyState title="Card not found" action={<Button href="/app/cards">Back to cards</Button>} />
      </Panel>
    );
  const spent = CARD_TXS.filter((t) => t.status === "completed").reduce((s, t) => s + t.amount, 0);
  return (
    <>
      <PageHeader
        back={<Button variant="ghost" size="sm" href="/app/cards" icon={<ArrowLeft size={16} />}>Cards</Button>}
        title={card.name}
        description={`Ending ${card.last4}, ${card.region === "US" ? "US" : "Nigerian"} billing address`}
        actions={<><Button variant="dark" onClick={() => setFund(true)}>Add money</Button><Button icon={<Snowflake size={16} />} onClick={() => { setFrozen((f) => !f); toast({ title: frozen ? "Card unfrozen" : "Card frozen", tone: "info" }); }}>{frozen ? "Unfreeze" : "Freeze"}</Button></>}
      />
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <div className="rounded-panel border border-rule bg-paper-2 p-6">
            <CardVisual holder={ME.name} last4={card.last4} expiry={card.expiry} region={card.region} skin={card.skin} frozen={frozen} reveal={reveal} pan={card.pan} cvv={card.cvv} />
            <div className="mt-5 flex flex-wrap gap-2">
              <Button size="sm" icon={reveal ? <EyeOff size={15} /> : <Eye size={15} />} onClick={() => (reveal ? setReveal(false) : setPin(true))}>{reveal ? "Hide details" : "Show details"}</Button>
              {reveal && <CopyButton text={card.pan.replace(/\s/g, "")} label="Copy number" />}
            </div>
            {reveal && <p className="mt-2 text-[13px] text-muted">Details hide again in 20 seconds.</p>}
          </div>
          <Panel title="Billing address">
            <address className="not-italic text-[15px] leading-relaxed text-ink-2">
              {card.address.line1}<br />{card.address.city}, {card.address.state} {card.address.zip}<br />{card.address.country}
            </address>
            <CopyButton text={`${card.address.line1}, ${card.address.city}, ${card.address.state} ${card.address.zip}, ${card.address.country}`} label="Copy address" className="mt-2" />
          </Panel>
          <Panel title="Card settings">
            <KV rows={[{ k: "Status", v: <StatusBadge status={frozen ? "frozen" : "active"} /> }, { k: "Monthly limit", v: usd(currentLimit, 0) }, { k: "Created", v: relTime(card.created) }]} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setLimit(true)}>Change limit</Button>
              <Button size="sm" variant="danger" onClick={() => setKill(true)}>Terminate card</Button>
            </div>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel>
            <p className="text-sm text-muted">Card balance</p>
            <p className="num font-display text-[40px] font-semibold leading-none">{usd(bal)}</p>
            <div className="mt-5">
              <div className="mb-1.5 flex justify-between text-[13px] text-muted"><span>Spent this month {usd(spent)}</span><span>of {usd(currentLimit, 0)}</span></div>
              <Progress value={spent / currentLimit} />
            </div>
          </Panel>
          <Panel title="Card activity" pad={false}>
            <ul className="divide-y divide-rule">
              {CARD_TXS.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Avatar name={t.merchant} tone="paper" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.merchant}</p>
                    <p className="text-[13px] text-muted">{t.category}, {relTime(t.at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-sm font-medium">-{usd(t.amount)}</p>
                    {t.status === "failed" && <Badge tone="error">Declined</Badge>}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <PinModal open={pin} onClose={() => setPin(false)} title="Show card details" description="Enter your PIN to reveal the full number and CVV." onConfirm={() => { setPin(false); setReveal(true); }} />
      <Modal open={fund} onClose={() => setFund(false)} title="Add money to the card" footer={<><Button variant="ghost" onClick={() => setFund(false)}>Cancel</Button><Button variant="dark" disabled={!(parseFloat(amt) >= 5)} onClick={() => { setBal((b) => b + parseFloat(amt)); setFund(false); toast({ title: "Card funded", body: `${usd(parseFloat(amt))} added to ${card.name}.` }); }}>Add {usd(parseFloat(amt) || 0)}</Button></>}>
        <div className="space-y-4">
          <Field label="Amount in USD"><Input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} className="num" /></Field>
          <Field label="Pay from"><Select defaultValue="ngn"><option value="ngn">Naira balance, ₦428,300</option><option value="usdt">USDT on Tron</option><option value="usd">USD account</option></Select></Field>
          <KV rows={[{ k: "Funding fee (1.5%)", v: usd((parseFloat(amt) || 0) * 0.015) }]} />
        </div>
      </Modal>
      <Modal open={limit} onClose={() => setLimit(false)} title="Monthly spending limit" footer={<><Button variant="ghost" onClick={() => setLimit(false)}>Cancel</Button><Button variant="dark" onClick={() => { setCurrentLimit(+lim); setLimit(false); toast({ title: "Limit updated", body: `${usd(+lim, 0)} per month.` }); }}>Save limit</Button></>}>
        <Field label="Limit" hint="Tier 2 allows up to $2,000. Tier 3 allows $10,000."><Select value={lim} onChange={(e) => setLim(e.target.value)}>{["250", "500", "1000", "2000"].map((l) => <option key={l} value={l}>{usd(+l, 0)}</option>)}</Select></Field>
      </Modal>
      <ConfirmModal open={kill} onClose={() => setKill(false)} title="Terminate this card?" body="The card stops working for good. Any balance returns to your naira balance. This cannot be undone." danger confirmLabel="Terminate card" onConfirm={() => { toast({ title: "Card terminated", body: `${card.name} ending ${card.last4}`, tone: "info" }); router.push("/app/cards"); }} />
    </>
  );
}
