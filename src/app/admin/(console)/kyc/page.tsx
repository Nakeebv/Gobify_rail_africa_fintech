"use client";

import { Check, CircleAlert, X } from "lucide-react";
import { useState } from "react";
import { Avatar, Badge, Button, EmptyState, Field, Modal, PageHeader, Panel, Select, StatusBadge, Tabs, Textarea, cn, useToast } from "@/components/ui";
import { KYC_CASES, type KycCase } from "@/lib/data";
import { relTime } from "@/lib/format";

function IdArt({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 240 150" className="w-full rounded-ctl bg-paper-2" role="img" aria-label="Stand-in for the submitted ID document">
      <rect x="10" y="10" width="220" height="130" rx="10" fill="var(--color-paper)" stroke="var(--color-rule)" />
      <rect x="22" y="26" width="52" height="64" rx="6" fill="var(--color-paper-3)" />
      <circle cx="48" cy="48" r="12" fill="var(--color-muted)" opacity=".5" />
      <path d="M28 88c4-16 40-16 40 0" fill="var(--color-muted)" opacity=".4" />
      <rect x="88" y="30" width="110" height="7" rx="3" fill="var(--color-ink)" opacity=".75" />
      <text x="88" y="56" fontSize="9" fill="var(--color-ink-2)" fontFamily="var(--font-mono)">{name.toUpperCase().slice(0, 22)}</text>
      <rect x="88" y="66" width="80" height="5" rx="2" fill="var(--color-muted)" opacity=".5" />
      <rect x="88" y="78" width="60" height="5" rx="2" fill="var(--color-muted)" opacity=".5" />
      <rect x="22" y="108" width="196" height="14" rx="3" fill="var(--color-paper-3)" />
    </svg>
  );
}

export default function AdminKyc() {
  const toast = useToast();
  const [cases, setCases] = useState<KycCase[]>(KYC_CASES);
  const [tab, setTab] = useState("pending");
  const [sel, setSel] = useState<string>(KYC_CASES[0].id);
  const [reject, setReject] = useState(false);
  const [reason, setReason] = useState("mismatch");
  const [note, setNote] = useState("");
  const list = cases.filter((c) => (tab === "pending" ? c.status === "pending" || c.status === "review" : c.status === tab));
  const cur = cases.find((c) => c.id === sel) ?? list[0];
  const decide = (id: string, status: KycCase["status"], title: string) => {
    setCases((p) => p.map((c) => (c.id === id ? { ...c, status } : c)));
    toast({ title, body: "Recorded in the audit log." });
    const next = cases.find((c) => c.id !== id && (c.status === "pending" || c.status === "review"));
    if (next) setSel(next.id);
  };
  return (
    <>
      <PageHeader title="KYC review" description="Check each case against the national record, the selfie and the sanctions screen." />
      <Tabs value={tab} onChange={(t) => { setTab(t); const first = cases.find((c) => (t === "pending" ? c.status === "pending" || c.status === "review" : c.status === t)); if (first) setSel(first.id); }} className="mb-6" tabs={[{ id: "pending", label: "Waiting", count: cases.filter((c) => c.status === "pending" || c.status === "review").length }, { id: "approved", label: "Approved" }, { id: "rejected", label: "Rejected" }]} />
      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Panel pad={false}>
          {list.length ? (
            <ul className="divide-y divide-rule">
              {list.map((c) => (
                <li key={c.id}>
                  <button onClick={() => setSel(c.id)} className={cn("flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors", cur?.id === c.id ? "bg-paper-2" : "hover:bg-paper")}>
                    <Avatar name={c.name} size={36} tone="paper" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{c.name}</span><span className="block text-[13px] text-muted">{c.method}, Tier {c.tier}, {relTime(c.submitted)}</span></span>
                    {c.checks.some((k) => k.result === "fail") ? <Badge tone="error">Fails</Badge> : c.checks.some((k) => k.result === "warn") ? <Badge tone="warn">Check</Badge> : <Badge tone="success">Clean</Badge>}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Queue is empty" />
          )}
        </Panel>
        {cur ? (
          <Panel
            title={cur.name}
            description={`${cur.id}, submitted ${relTime(cur.submitted)}`}
            action={<StatusBadge status={cur.status} />}
          >
            <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
              <div className="space-y-3">
                <IdArt name={cur.name} />
                <p className="text-[13px] text-muted">Document image is a stand-in in the sandbox.</p>
              </div>
              <ul className="space-y-3">
                {cur.checks.map((k) => (
                  <li key={k.label} className="flex items-start gap-3">
                    <span className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full", k.result === "pass" && "bg-success-soft text-success", k.result === "warn" && "bg-warn-soft text-warn", k.result === "fail" && "bg-error-soft text-error")}>
                      {k.result === "pass" ? <Check size={14} strokeWidth={3} /> : k.result === "warn" ? <CircleAlert size={14} /> : <X size={14} strokeWidth={3} />}
                    </span>
                    <div><p className="text-sm font-medium">{k.label}</p><p className="text-[13px] text-muted">{k.detail}</p></div>
                  </li>
                ))}
              </ul>
            </div>
            {(cur.status === "pending" || cur.status === "review") && (
              <div className="mt-6 flex flex-wrap gap-2 border-t border-rule pt-5">
                <Button variant="dark" icon={<Check size={16} />} onClick={() => decide(cur.id, "approved", `Tier ${cur.tier} approved for ${cur.name}`)}>Approve Tier {cur.tier}</Button>
                <Button onClick={() => toast({ title: "Request sent", body: `${cur.name} was asked for a clearer document.`, tone: "info" })}>Ask for more</Button>
                <Button variant="danger" icon={<X size={16} />} onClick={() => setReject(true)}>Reject</Button>
              </div>
            )}
          </Panel>
        ) : (
          <Panel><EmptyState title="Nothing selected" /></Panel>
        )}
      </div>
      <Modal open={reject} onClose={() => setReject(false)} title="Reject this case" footer={<><Button variant="ghost" onClick={() => setReject(false)}>Cancel</Button><Button variant="danger" onClick={() => { if (cur) decide(cur.id, "rejected", `Case rejected for ${cur.name}`); setReject(false); setNote(""); }}>Reject case</Button></>}>
        <div className="space-y-4">
          <Field label="Reason shown to the customer"><Select value={reason} onChange={(e) => setReason(e.target.value)}><option value="mismatch">Name does not match the record</option><option value="liveness">Selfie check failed</option><option value="doc">Document unreadable or expired</option><option value="sanction">Cannot onboard at this time</option></Select></Field>
          <Field label="Internal note"><Textarea value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
      </Modal>
    </>
  );
}
