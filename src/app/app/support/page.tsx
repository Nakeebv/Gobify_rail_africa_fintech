"use client";

import { LifeBuoy, MessageCircle, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { FAQ_ITEMS } from "@/components/landing";
import { Button, Disclosure, Field, Input, Modal, PageHeader, Panel, SearchInput, Select, StatusBadge, Textarea, useToast } from "@/components/ui";
import { TICKETS } from "@/lib/data";
import { relTime } from "@/lib/format";

export default function SupportPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [tickets, setTickets] = useState(TICKETS);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ subject: "", cat: "deposit", msg: "" });
  const faqs = useMemo(() => FAQ_ITEMS.filter((i) => (i.q + i.a).toLowerCase().includes(q.toLowerCase())), [q]);
  const submit = () => {
    setTickets((p) => [{ id: `T-${2200 + p.length}`, subject: f.subject, status: "open", updated: new Date("2026-07-14T10:32:00Z").toISOString(), messages: 1 }, ...p]);
    setOpen(false);
    setF({ subject: "", cat: "deposit", msg: "" });
    toast({ title: "Ticket opened", body: "We reply within one working day." });
  };
  return (
    <>
      <PageHeader title="Support" description="Search answers, or talk to a person." actions={<Button variant="dark" icon={<Plus size={16} />} onClick={() => setOpen(true)}>New ticket</Button>} />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Panel title="Answers" action={<SearchInput value={q} onChange={setQ} placeholder="Search answers" className="w-56" />}>
            <div className="-my-2 border-t border-rule/0">
              {faqs.map((f) => <Disclosure key={f.q} q={f.q} a={f.a} />)}
              {!faqs.length && <p className="py-6 text-sm text-muted">No answer matches. Open a ticket and we will help.</p>}
            </div>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Your tickets" pad={false}>
            <ul className="divide-y divide-rule">
              {tickets.map((t) => (
                <li key={t.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium">{t.subject}</p>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="mt-1 text-[13px] text-muted">{t.id}, {t.messages} messages, updated {relTime(t.updated)}</p>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Talk to us">
            <div className="space-y-2">
              <Button full icon={<MessageCircle size={16} />} onClick={() => toast({ title: "Chat opened", body: "An agent joins in about 2 minutes.", tone: "info" })}>Start live chat</Button>
              <Button full icon={<LifeBuoy size={16} />} onClick={() => toast({ title: "Callback requested", body: "We will call 0803 *** 0142 shortly.", tone: "info" })}>Request a call back</Button>
            </div>
            <p className="mt-3 text-[13px] text-muted">Live chat runs 8am to 10pm WAT, every day.</p>
          </Panel>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Open a ticket" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="dark" disabled={!f.subject || !f.msg} onClick={submit}>Send</Button></>}>
        <div className="space-y-4">
          <Field label="Subject"><Input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
          <Field label="Topic"><Select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}><option value="deposit">A deposit</option><option value="payout">A naira payout</option><option value="card">My card</option><option value="usd">USD account</option><option value="kyc">Verification</option></Select></Field>
          <Field label="What happened?"><Textarea value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} placeholder="Include a transfer reference if you have one." /></Field>
        </div>
      </Modal>
    </>
  );
}
