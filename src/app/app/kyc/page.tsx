"use client";

import { Check, Circle, Upload } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Field, KV, Modal, Notice, PageHeader, Panel, Progress, Select, cn, useToast } from "@/components/ui";
import { ME, TIERS } from "@/lib/data";
import { ngn, usd } from "@/lib/format";

export default function KycPage() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState("");
  const [source, setSource] = useState("salary");
  const [tier3, setTier3] = useState<"none" | "review">("none");
  const checks = [
    { l: "Email verified", ok: true },
    { l: "Phone number verified", ok: true },
    { l: "BVN matched", ok: true },
    { l: "National ID or NIN matched", ok: true },
    { l: "Selfie liveness", ok: true },
    { l: "Proof of address", ok: tier3 === "review" ? false : false, note: tier3 === "review" ? "In review" : undefined },
    { l: "Source of funds", ok: false },
  ];
  const done = checks.filter((c) => c.ok).length;
  return (
    <>
      <PageHeader title="Verification" description="Higher tiers raise your limits and unlock the card and USD account." />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          {TIERS.map((t) => {
            const state = t.tier <= ME.tier ? "done" : t.tier === 3 && tier3 === "review" ? "review" : "todo";
            return (
              <Panel key={t.tier}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="font-display text-xl font-semibold">Tier {t.tier}, {t.name}</h2>
                      <Badge tone={state === "done" ? "success" : state === "review" ? "warn" : "neutral"}>{state === "done" ? "Complete" : state === "review" ? "In review" : "Not started"}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted">Needs {t.needs}</p>
                  </div>
                  {state === "todo" && <Button variant="primary" onClick={() => setOpen(true)}>Upgrade to Tier {t.tier}</Button>}
                </div>
                <div className="mt-4 grid gap-4 border-t border-rule pt-4 sm:grid-cols-4">
                  {[
                    ["Daily limit", ngn(t.daily, 0)],
                    ["Monthly limit", ngn(t.monthly, 0)],
                    ["Card limit", t.cardLimit ? usd(t.cardLimit, 0) : "Not available"],
                    ["USD account", t.usdAccount ? "Included" : "Not available"],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <p className="text-[13px] text-muted">{k}</p>
                      <p className="num mt-0.5 text-sm font-medium">{v}</p>
                    </div>
                  ))}
                </div>
              </Panel>
            );
          })}
        </div>
        <Panel title="Your checklist" description={`${done} of ${checks.length} done`}>
          <Progress value={done / checks.length} tone="success" />
          <ul className="mt-5 space-y-3.5">
            {checks.map((c) => (
              <li key={c.l} className="flex items-center gap-3 text-sm">
                <span className={cn("flex size-6 items-center justify-center rounded-full", c.ok ? "bg-success text-paper" : "border border-rule text-muted")}>{c.ok ? <Check size={13} strokeWidth={3} /> : <Circle size={8} />}</span>
                <span className={c.ok ? "" : "text-muted"}>{c.l}</span>
                {c.note && <Badge tone="warn" className="ml-auto">{c.note}</Badge>}
              </li>
            ))}
          </ul>
          <div className="mt-6 border-t border-rule pt-4">
            <KV rows={[{ k: "Name on record", v: ME.name.toUpperCase() }, { k: "Verified", v: "2 March 2026" }]} />
          </div>
        </Panel>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Upgrade to Tier 3"
        description="Add a proof of address and tell us where your funds come from."
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="dark" disabled={!file} onClick={() => { setOpen(false); setTier3("review"); toast({ title: "Submitted for review", body: "Most Tier 3 reviews take one working day." }); }}>Submit</Button></>}
      >
        <div className="space-y-4">
          <label className="flex cursor-pointer items-center gap-4 rounded-ctl border border-dashed border-ink-2/40 px-4 py-5 text-sm hover:bg-paper-2">
            <Upload size={20} className="text-muted" />
            <span className="min-w-0 flex-1"><span className="block font-medium">{file || "Upload a utility bill or bank statement"}</span><span className="text-[13px] text-muted">Dated within the last 3 months</span></span>
            <input type="file" className="sr-only" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
          </label>
          <Field label="Main source of funds"><Select value={source} onChange={(e) => setSource(e.target.value)}><option value="salary">Salary or wages</option><option value="business">Business income</option><option value="freelance">Freelance or contract work</option><option value="investment">Investments</option><option value="other">Other</option></Select></Field>
          <Notice tone="info">We may call you to confirm details.</Notice>
        </div>
      </Modal>
    </>
  );
}
