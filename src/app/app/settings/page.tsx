"use client";

import { Smartphone } from "lucide-react";
import { useState } from "react";
import { PasswordInput, StrengthMeter, strength } from "@/components/auth";
import { QR } from "@/components/marks";
import { Badge, Button, ConfirmModal, Field, Input, KV, Modal, OtpInput, PageHeader, Panel, Progress, Select, Tabs, Toggle, useToast } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { ME, SESSIONS, TIERS } from "@/lib/data";
import { ngn, relTime } from "@/lib/format";

type Tab = "profile" | "security" | "notifications" | "limits" | "account";

export default function SettingsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("profile");
  const [profile, setProfile] = useState({ email: ME.email, phone: ME.phone, lang: "en", currency: "NGN" });
  const [twofa, setTwofa] = useState(true);
  const [setup2fa, setSetup2fa] = useState(false);
  const [code, setCode] = useState("");
  const [wl, setWl] = useState(false);
  const [phrase, setPhrase] = useState("blue heron");
  const [pwOpen, setPwOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pw, setPw] = useState({ cur: "", next: "" });
  const [pins, setPins] = useState({ cur: "", next: "" });
  const [sessions, setSessions] = useState(SESSIONS);
  const [prefs, setPrefs] = useState<Record<string, [boolean, boolean, boolean]>>({
    "Deposits and payouts": [true, true, true],
    "Card transactions": [true, false, true],
    "Rate alerts": [false, false, true],
    "Security alerts": [true, true, true],
    "News and offers": [false, false, false],
  });
  const [close, setClose] = useState(false);
  const [exp, setExp] = useState(false);
  const tier = TIERS.find((t) => t.tier === ME.tier)!;

  return (
    <>
      <PageHeader title="Settings" />
      <Tabs
        tabs={[{ id: "profile", label: "Profile" }, { id: "security", label: "Security" }, { id: "notifications", label: "Notifications" }, { id: "limits", label: "Limits" }, { id: "account", label: "Account" }]}
        value={tab}
        onChange={setTab}
        className="mb-6"
      />

      {tab === "profile" && (
        <Panel title="Profile" description="Your legal name comes from your verification and cannot be edited here." className="max-w-2xl">
          <div className="space-y-5">
            <Field label="Full name"><Input value={ME.name} disabled /></Field>
            <Field label="Email"><Input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></Field>
            <Field label="Phone number"><Input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Language"><Select value={profile.lang} onChange={(e) => setProfile({ ...profile, lang: e.target.value })}><option value="en">English</option><option value="pcm">Naija Pidgin</option><option value="yo">Yoruba</option><option value="ig">Igbo</option><option value="ha">Hausa</option></Select></Field>
              <Field label="Show balances in"><Select value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value })}><option value="NGN">Naira</option><option value="USD">US dollars</option></Select></Field>
            </div>
            <Button variant="dark" onClick={() => toast({ title: "Profile saved" })}>Save changes</Button>
          </div>
        </Panel>
      )}

      {tab === "security" && (
        <div className="grid max-w-4xl gap-6">
          <Panel title="Sign in and approvals" pad={false}>
            <ul className="divide-y divide-rule">
              {[
                { t: "Password", d: "Last changed 3 months ago", a: <Button size="sm" onClick={() => setPwOpen(true)}>Change</Button> },
                { t: "Transaction PIN", d: "Needed for every conversion, payout and card action", a: <Button size="sm" onClick={() => setPinOpen(true)}>Change</Button> },
                { t: "Authenticator app", d: twofa ? "Codes from your app are required at sign in" : "Add a second step to sign in", a: <Toggle checked={twofa} label="Authenticator app" onChange={(v) => (v ? setSetup2fa(true) : (setTwofa(false), toast({ title: "Two step sign in turned off", tone: "info" })))} /> },
                { t: "Withdraw only to whitelisted addresses", d: "Blocks crypto withdrawals to addresses you have not saved", a: <Toggle checked={wl} label="Whitelist only" onChange={(v) => { setWl(v); toast({ title: v ? "Whitelist only is on" : "Whitelist only is off", tone: "info" }); }} /> },
              ].map((r) => (
                <li key={r.t} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0"><p className="font-medium">{r.t}</p><p className="text-[13px] text-muted">{r.d}</p></div>
                  {r.a}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Anti-phishing phrase" description="We put this phrase in every email we send you.">
            <div className="flex max-w-md gap-2">
              <Input value={phrase} onChange={(e) => setPhrase(e.target.value)} aria-label="Anti-phishing phrase" />
              <Button variant="dark" onClick={() => toast({ title: "Phrase saved" })}>Save</Button>
            </div>
          </Panel>
          <Panel title="Devices" action={<Button size="sm" onClick={() => { setSessions((p) => p.filter((s) => s.current)); toast({ title: "Logged out of other devices", tone: "info" }); }}>Log out all others</Button>} pad={false}>
            <ul className="divide-y divide-rule">
              {sessions.map((s) => (
                <li key={s.id} className="flex items-center gap-4 px-5 py-4">
                  <span className="flex size-10 items-center justify-center rounded-full bg-paper-2"><Smartphone size={18} /></span>
                  <div className="min-w-0 flex-1"><p className="font-medium">{s.device} {s.current && <Badge tone="success">This device</Badge>}</p><p className="text-[13px] text-muted">{s.place}, {relTime(s.at)}</p></div>
                  {!s.current && <Button size="sm" onClick={() => { setSessions((p) => p.filter((x) => x.id !== s.id)); toast({ title: "Device logged out" }); }}>Log out</Button>}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      {tab === "notifications" && (
        <Panel title="Notifications" description="Choose where we reach you." className="max-w-3xl" pad={false}>
          <div className="grid grid-cols-[1fr_repeat(3,64px)] items-center gap-y-0 px-5 py-3 text-[13px] text-muted"><span /><span className="text-center">Email</span><span className="text-center">SMS</span><span className="text-center">Push</span></div>
          <ul className="divide-y divide-rule border-t border-rule">
            {Object.entries(prefs).map(([k, v]) => (
              <li key={k} className="grid grid-cols-[1fr_repeat(3,64px)] items-center px-5 py-4">
                <span className="text-sm font-medium">{k}</span>
                {v.map((on, i) => (
                  <span key={i} className="flex justify-center"><Toggle checked={on} label={`${k} by ${["email", "SMS", "push"][i]}`} onChange={(nv) => setPrefs((p) => ({ ...p, [k]: p[k].map((x, j) => (j === i ? nv : x)) as [boolean, boolean, boolean] }))} /></span>
                ))}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {tab === "limits" && (
        <Panel title={`Tier ${tier.tier}, ${tier.name}`} description="Today's use against your limits." className="max-w-2xl">
          <div className="space-y-6">
            {[["Daily", 1250000, tier.daily], ["Monthly", 9400000, tier.monthly]].map(([k, used, max]) => (
              <div key={String(k)}>
                <div className="mb-2 flex justify-between text-sm"><span className="font-medium">{k}</span><span className="num text-muted">{ngn(Number(used), 0)} of {ngn(Number(max), 0)}</span></div>
                <Progress value={Number(used) / Number(max)} />
              </div>
            ))}
            <Button variant="primary" href="/app/kyc">Raise my limits</Button>
          </div>
        </Panel>
      )}

      {tab === "account" && (
        <div className="grid max-w-2xl gap-6">
          <Panel title="Your data" description="Download everything we hold about you.">
            <Button onClick={() => { setExp(true); setTimeout(() => { setExp(false); toast({ title: "Export ready", body: "A download link was sent to your email." }); }, 1200); }} loading={exp}>Request data export</Button>
          </Panel>
          <Panel title="Close account" description="Withdraw all balances first. Cards are terminated and closing cannot be undone.">
            <Button variant="danger" onClick={() => setClose(true)}>Close my account</Button>
          </Panel>
        </div>
      )}

      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="Change password" footer={<><Button variant="ghost" onClick={() => setPwOpen(false)}>Cancel</Button><Button variant="dark" disabled={!pw.cur || strength(pw.next) < 3} onClick={() => { setPwOpen(false); setPw({ cur: "", next: "" }); toast({ title: "Password changed" }); }}>Update password</Button></>}>
        <div className="space-y-4">
          <Field label="Current password"><PasswordInput value={pw.cur} onChange={(v) => setPw({ ...pw, cur: v })} /></Field>
          <Field label="New password"><PasswordInput value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} autoComplete="new-password" /></Field>
          <StrengthMeter value={pw.next} />
        </div>
      </Modal>
      <Modal open={pinOpen} onClose={() => setPinOpen(false)} title="Change PIN" footer={<><Button variant="ghost" onClick={() => setPinOpen(false)}>Cancel</Button><Button variant="dark" disabled={pins.cur.length < 4 || pins.next.length < 4} onClick={() => { setPinOpen(false); setPins({ cur: "", next: "" }); toast({ title: "PIN changed" }); }}>Save PIN</Button></>}>
        <div className="space-y-4">
          <Field label="Current PIN"><OtpInput length={4} value={pins.cur} onChange={(v) => setPins({ ...pins, cur: v })} mask /></Field>
          <Field label="New PIN"><OtpInput length={4} value={pins.next} onChange={(v) => setPins({ ...pins, next: v })} mask /></Field>
        </div>
      </Modal>
      <Modal open={setup2fa} onClose={() => setSetup2fa(false)} title="Set up an authenticator" description="Scan this with Google Authenticator, 1Password or Authy." footer={<><Button variant="ghost" onClick={() => setSetup2fa(false)}>Cancel</Button><Button variant="dark" disabled={code.length < 6} onClick={() => { setTwofa(true); setSetup2fa(false); setCode(""); toast({ title: "Two step sign in is on" }); }}>Turn on</Button></>}>
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-xl bg-paper p-3"><QR value={`${BRAND.domain}-2fa-sample`} size={160} /></div>
          <KV className="w-full" rows={[{ k: "Setup key", v: <span className="font-mono text-[13px]">GLBF 4K7Q 2M9X</span> }]} />
          <Field label="Enter the 6 digit code" className="w-full"><OtpInput value={code} onChange={setCode} /></Field>
        </div>
      </Modal>
      <ConfirmModal open={close} onClose={() => setClose(false)} danger title="Close your account?" body="You still hold balances. Withdraw them before closing, or this request will be declined." confirmLabel="Request closure" onConfirm={() => toast({ title: "Closure request received", body: "Withdraw your balances first.", tone: "info" })} />
    </>
  );
}
