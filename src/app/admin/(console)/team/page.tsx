"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { Avatar, Badge, Button, ConfirmModal, DataTable, Field, Input, Modal, PageHeader, Panel, Select, StatusBadge, useToast, type Column } from "@/components/ui";
import { ROLE_PERMS, TEAM } from "@/lib/data";
import { relTime } from "@/lib/format";

type Member = (typeof TEAM)[number];
const ROLES = ["Owner", "Operations", "Compliance", "Support"];
const MATRIX: Record<string, boolean[]> = {
  Owner: [true, true, true, true, true, true, true],
  Operations: [true, true, false, true, false, false, false],
  Compliance: [true, false, true, false, false, false, false],
  Support: [true, false, false, false, false, false, false],
};

export default function TeamPage() {
  const toast = useToast();
  const [team, setTeam] = useState<Member[]>(TEAM);
  const [invite, setInvite] = useState(false);
  const [f, setF] = useState({ name: "", email: "", role: "Support" });
  const [rm, setRm] = useState<Member | null>(null);
  const cols: Column<Member>[] = [
    { key: "n", header: "Member", render: (m) => <div className="flex items-center gap-3"><Avatar name={m.name} size={34} /><div><p className="font-medium">{m.name}</p><p className="text-[13px] text-muted">{m.email}</p></div></div> },
    { key: "r", header: "Role", render: (m) => m.role === "Owner" ? <Badge tone="dark">Owner</Badge> : <div className="w-40"><Select aria-label={`Role for ${m.name}`} value={m.role} onChange={(e) => { setTeam((p) => p.map((x) => (x.id === m.id ? { ...x, role: e.target.value } : x))); toast({ title: "Role changed", body: `${m.name} is now ${e.target.value}.` }); }} className="h-9">{ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}</Select></div> },
    { key: "s", header: "Status", render: (m) => <StatusBadge status={m.status} /> },
    { key: "t", header: "Two step", render: (m) => <Badge tone={m.twofa ? "success" : "warn"}>{m.twofa ? "On" : "Off"}</Badge> },
    { key: "l", header: "Last active", render: (m) => <span className="text-[13px] text-muted">{relTime(m.last)}</span> },
    { key: "a", header: "", align: "right", render: (m) => m.role === "Owner" ? null : <div className="flex justify-end gap-1.5">{m.status === "invited" && <Button size="sm" onClick={() => toast({ title: "Invite resent", body: m.email })}>Resend</Button>}<Button size="sm" variant="ghost" onClick={() => setRm(m)}>Remove</Button></div> },
  ];
  return (
    <>
      <PageHeader title="Team and roles" description="Who can do what in the console." actions={<Button variant="dark" icon={<Plus size={16} />} onClick={() => setInvite(true)}>Invite member</Button>} />
      <div className="space-y-6">
        <Panel pad={false}><DataTable columns={cols} rows={team} rowKey={(m) => m.id} /></Panel>
        <Panel title="Role permissions" pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b border-rule text-left text-[13px] text-muted"><th className="px-5 py-3 font-medium">Permission</th>{ROLES.map((r) => <th key={r} className="px-5 py-3 text-center font-medium">{r}</th>)}</tr></thead>
              <tbody>
                {ROLE_PERMS.map((p, i) => (
                  <tr key={p} className="border-b border-rule/70 last:border-0"><td className="px-5 py-3">{p}</td>{ROLES.map((r) => <td key={r} className="px-5 py-3 text-center">{MATRIX[r][i] ? <Check size={16} className="mx-auto text-success" aria-label="Allowed" /> : <span className="text-muted" aria-label="Not allowed">None</span>}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
      <Modal open={invite} onClose={() => setInvite(false)} title="Invite a team member" footer={<><Button variant="ghost" onClick={() => setInvite(false)}>Cancel</Button><Button variant="dark" disabled={!f.name || !/^\S+@\S+\.\S+$/.test(f.email)} onClick={() => { setTeam((p) => [...p, { id: `t${p.length + 1}`, name: f.name, email: f.email, role: f.role, status: "invited", last: new Date("2026-07-14T10:00:00Z").toISOString(), twofa: false }]); setInvite(false); toast({ title: "Invite sent", body: f.email }); setF({ name: "", email: "", role: "Support" }); }}>Send invite</Button></>}>
        <div className="space-y-4">
          <Field label="Full name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Work email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Role"><Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}</Select></Field>
        </div>
      </Modal>
      <ConfirmModal open={!!rm} onClose={() => setRm(null)} danger title={`Remove ${rm?.name ?? ""}?`} body="They lose access immediately. Their past actions stay in the audit log." confirmLabel="Remove" onConfirm={() => { setTeam((p) => p.filter((x) => x.id !== rm?.id)); toast({ title: "Member removed", tone: "info" }); }} />
    </>
  );
}
