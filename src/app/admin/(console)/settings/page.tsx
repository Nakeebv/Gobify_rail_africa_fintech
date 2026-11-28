"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Badge, Button, ConfirmModal, CopyButton, Field, Input, Notice, PageHeader, Panel, Select, Tabs, Textarea, Toggle, useToast } from "@/components/ui";
import { BRAND } from "@/lib/brand";

type Tab = "keys" | "security" | "business" | "alerts";

export default function AdminSettings() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("keys");
  const [show, setShow] = useState(false);
  const [rotate, setRotate] = useState<null | "key" | "secret">(null);
  const [ips, setIps] = useState("102.89.34.0/24\n105.112.7.8");
  const [sec, setSec] = useState({ twofa: true, sso: false, timeout: "30", approvals: true });
  const [alerts, setAlerts] = useState({ breaks: true, failed: true, gas: true, kyc: false, aml: true });
  const [maint, setMaint] = useState(false);
  // No provider credential is ever sent to the browser. This screen reports
  // configuration state only; the key itself lives in server-side env vars.
  const keyStatus = "Managed server-side (BLOCKRADAR_API_KEY_*)";
  return (
    <>
      <PageHeader title="Settings" />
      <Tabs tabs={[{ id: "keys", label: "API keys and webhooks" }, { id: "security", label: "Security" }, { id: "business", label: "Business" }, { id: "alerts", label: "Alerts" }]} value={tab} onChange={setTab} className="mb-6" />

      {tab === "keys" && (
        <div className="grid max-w-4xl gap-6">
          <Notice tone="warn" title="Keep keys server side">Use a separate key for each environment. Never place a key in frontend code.</Notice>
          <Panel title="Blockradar API keys" action={<Badge tone="warn">Test mode</Badge>}>
            <div className="space-y-4">
              <Field label="Test API key">
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={show ? keyStatus : "•".repeat(24)}
                    className="font-mono text-[14px]"
                    aria-label="Provider credential location"
                  />
                  <Button
                    aria-label={show ? "Hide" : "Show"}
                    icon={show ? <EyeOff size={16} /> : <Eye size={16} />}
                    onClick={() => setShow((s) => !s)}
                  />
                  <CopyButton text={keyStatus} label="Copy" />
                </div>
              </Field>
              <Field label="Live API key" hint="Locked until the vendor checklist is complete."><Input readOnly disabled value="Not issued yet" /></Field>
              <Button onClick={() => setRotate("key")}>Rotate test key</Button>
            </div>
          </Panel>
          <Panel title="Webhook endpoint">
            <div className="space-y-4">
              <Field label="Endpoint URL"><Input defaultValue={`https://api.${BRAND.domain}/webhooks/blockradar`} /></Field>
              <Field label="Signing secret" hint="Every delivery is rejected unless its signature matches."><div className="flex gap-2"><Input readOnly value="whsec_••••••••••••••••••••" className="font-mono text-[14px]" /><Button onClick={() => setRotate("secret")}>Rotate</Button></div></Field>
              <div className="flex gap-2"><Button variant="dark" onClick={() => toast({ title: "Endpoint saved" })}>Save</Button><Button href="/admin/webhooks">View deliveries</Button></div>
            </div>
          </Panel>
          <Panel title="IP allowlist" description="Only these addresses can call the admin API.">
            <Textarea value={ips} onChange={(e) => setIps(e.target.value)} className="font-mono text-[14px]" aria-label="IP allowlist" />
            <Button variant="dark" className="mt-3" onClick={() => toast({ title: "Allowlist saved" })}>Save allowlist</Button>
          </Panel>
        </div>
      )}

      {tab === "security" && (
        <Panel title="Console security" className="max-w-3xl" pad={false}>
          <ul className="divide-y divide-rule">
            <li className="flex items-center justify-between gap-4 px-5 py-4"><div><p className="font-medium">Require two step sign in</p><p className="text-[13px] text-muted">For every team member</p></div><Toggle checked={sec.twofa} label="Require two step" onChange={(v) => setSec({ ...sec, twofa: v })} /></li>
            <li className="flex items-center justify-between gap-4 px-5 py-4"><div><p className="font-medium">Dual approval for payouts above ₦5,000,000</p><p className="text-[13px] text-muted">A second operator must approve</p></div><Toggle checked={sec.approvals} label="Dual approval" onChange={(v) => setSec({ ...sec, approvals: v })} /></li>
            <li className="flex items-center justify-between gap-4 px-5 py-4"><div><p className="font-medium">Single sign on</p><p className="text-[13px] text-muted">Use your company identity provider</p></div><Toggle checked={sec.sso} label="Single sign on" onChange={(v) => setSec({ ...sec, sso: v })} /></li>
            <li className="flex items-center justify-between gap-4 px-5 py-4"><div><p className="font-medium">Session timeout</p></div><div className="w-40"><Select value={sec.timeout} onChange={(e) => setSec({ ...sec, timeout: e.target.value })} aria-label="Session timeout"><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">60 minutes</option></Select></div></li>
            <li className="px-5 py-4"><Button variant="dark" onClick={() => toast({ title: "Security settings saved" })}>Save</Button></li>
          </ul>
        </Panel>
      )}

      {tab === "business" && (
        <Panel title="Business details" className="max-w-2xl">
          <div className="space-y-4">
            <Field label="Company name"><Input defaultValue={BRAND.company} readOnly /></Field>
            <Field label="RC number"><Input placeholder="Add after CAC registration" /></Field>
            <Field label="Support email"><Input type="email" defaultValue={BRAND.supportEmail} /></Field>
            <Field label="Compliance contact"><Input type="email" defaultValue={BRAND.complianceEmail} /></Field>
            <div className="flex items-center justify-between rounded-ctl bg-paper-2 px-4 py-3"><div><p className="text-sm font-medium">Maintenance mode</p><p className="text-[13px] text-muted">Show customers a notice and pause new actions</p></div><Toggle checked={maint} label="Maintenance mode" onChange={(v) => { setMaint(v); toast({ title: v ? "Maintenance mode on" : "Maintenance mode off", tone: "info" }); }} /></div>
            <Button variant="dark" onClick={() => toast({ title: "Business details saved" })}>Save</Button>
          </div>
        </Panel>
      )}

      {tab === "alerts" && (
        <Panel title="Email alerts" description={`Sent to ${BRAND.opsEmail}`} className="max-w-2xl" pad={false}>
          <ul className="divide-y divide-rule">
            {([["breaks", "Reconciliation breaks"], ["failed", "Failed payouts"], ["gas", "Low gas on a master wallet"], ["kyc", "Every new KYC case"], ["aml", "High severity AML alerts"]] as const).map(([k, l]) => (
              <li key={k} className="flex items-center justify-between px-5 py-4"><span className="text-sm font-medium">{l}</span><Toggle checked={alerts[k]} label={l} onChange={(v) => setAlerts({ ...alerts, [k]: v })} /></li>
            ))}
          </ul>
        </Panel>
      )}

      <ConfirmModal open={rotate !== null} onClose={() => setRotate(null)} title={rotate === "key" ? "Rotate the test API key?" : "Rotate the signing secret?"} body="The old value stops working at once. Update your server before you rotate." confirmLabel="Rotate" danger onConfirm={() => toast({ title: rotate === "key" ? "Key rotated" : "Secret rotated", body: "Update your environment variables.", tone: "info" })} />
    </>
  );
}
