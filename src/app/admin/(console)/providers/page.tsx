"use client";

import { useState } from "react";
import { Badge, Button, Checkbox, Notice, PageHeader, Panel, Progress, StatusBadge, useToast } from "@/components/ui";
import { PROVIDERS, VENDOR_CHECKS } from "@/lib/data";
import { relTime } from "@/lib/format";

const RISKS = [
  { t: "Non-custodial means you carry key risk", b: "The agreement says you or a key custodian you choose control the assets. Confirm who holds key shares and how recovery works before any live wallet." },
  { t: "Indemnity runs one way", b: "Only you indemnify Blockradar. A wallet misconfiguration or hack is your cost." },
  { t: "No liability cap is shown", b: "Ask a lawyer about it before you accept." },
  { t: "The SLA is thin for payouts", b: "Credits are 5 to 10 percent of the monthly fee, and chain, bank and liquidity delays are excluded. Build redundancy on payouts." },
  { t: "Data is stored in the US", b: "Nigerian users may need a transfer assessment under the NDPA." },
  { t: "Price changes need only 30 days notice", b: "Margins could shift. Track unit costs monthly." },
];

export default function ProvidersPage() {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [checks, setChecks] = useState(VENDOR_CHECKS.map((v) => v.done));
  const done = checks.filter(Boolean).length;
  const test = (id: string, name: string, lat: string) => {
    setBusy(id);
    setTimeout(() => { setBusy(null); toast({ title: `${name} responded`, body: `Round trip ${lat}. Webhook signature check passed.` }); }, 900);
  };
  return (
    <>
      <PageHeader title="Providers" description="Every outside system the money touches, and what to settle before going live." />
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {PROVIDERS.map((p) => (
          <Panel key={p.id} title={p.name} description={p.role} action={<StatusBadge status={p.status} />}>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Environment</dt><dd className="font-medium">{p.env}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Latency</dt><dd className="num font-medium">{p.latency}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Last event</dt><dd className="font-medium">{relTime(p.lastEvent)}</dd></div>
            </dl>
            <div className="mt-4 flex gap-2">
              <Button size="sm" loading={busy === p.id} onClick={() => test(p.id, p.name, p.latency)}>Test connection</Button>
              <Button size="sm" href="/admin/webhooks">Webhooks</Button>
            </div>
            {p.status === "degraded" && <div className="mt-4"><Notice tone="warn">Slow responses. Payouts may take longer. Queue retries are on.</Notice></div>}
          </Panel>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel title="Before going live" description={`${done} of ${VENDOR_CHECKS.length} settled`}>
          <Progress value={done / VENDOR_CHECKS.length} tone="success" />
          <ul className="mt-5 divide-y divide-rule">
            {VENDOR_CHECKS.map((v, i) => (
              <li key={v.id} className="py-3.5">
                <Checkbox checked={checks[i]} onChange={(c) => setChecks((p) => p.map((x, j) => (j === i ? c : x)))}>
                  <span className="block font-medium text-ink">{v.item}</span>
                  <span className="block text-[13px] text-muted">{v.detail}</span>
                </Checkbox>
              </li>
            ))}
          </ul>
          <Button variant="dark" className="mt-4" disabled={done < VENDOR_CHECKS.length} onClick={() => toast({ title: "Ready for mainnet review", tone: "info" })}>Request live access</Button>
        </Panel>
        <Panel title="Agreement, in plain terms" action={<Badge tone="warn">Needs a lawyer</Badge>}>
          <ul className="space-y-4">
            {RISKS.map((r) => (
              <li key={r.t}><p className="text-sm font-medium">{r.t}</p><p className="mt-0.5 text-[13px] text-muted">{r.b}</p></li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
