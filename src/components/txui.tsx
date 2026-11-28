"use client";

import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Banknote, CreditCard, Landmark, Layers, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Badge, Button, ConfirmModal, DataTable, Field, KV, Modal, Notice, Panel, StatusBadge, Textarea, Timeline, CopyButton, cn, useToast, type Column } from "@/components/ui";
import { CHAINS, SELL_SPREAD, TX_LABEL, USERS, type Tx, type TxType } from "@/lib/data";
import { crypto, dateTime, ngn, shortAddr, usd, hash } from "@/lib/format";

const ICONS: Record<TxType, LucideIcon> = { deposit: ArrowDownToLine, convert: ArrowLeftRight, ngn_payout: Banknote, crypto_withdrawal: ArrowUpFromLine, card_funding: CreditCard, usd_deposit: Landmark, sweep: Layers };

export function TxIcon({ type, size = 36 }: { type: TxType; size?: number }) {
  const I = ICONS[type];
  const tone = type === "deposit" || type === "usd_deposit" ? "bg-success-soft text-success" : type === "convert" ? "bg-accent-soft text-accent-ink" : "bg-paper-2 text-ink-2";
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full", tone)} style={{ width: size, height: size }}>
      <I size={size * 0.45} />
    </span>
  );
}

export function amountOf(t: Tx): { text: string; dir: "in" | "out" | "flat"; sub?: string } {
  const fmt = t.asset === "NGN" ? ngn(t.amount) : t.asset === "USD" ? usd(t.amount) : crypto(t.amount, t.asset);
  switch (t.type) {
    case "deposit":
    case "usd_deposit":
      return { text: `+${fmt}`, dir: "in" };
    case "convert":
      return { text: `-${fmt}`, dir: "out", sub: `+${ngn(t.ngnValue * (1 - SELL_SPREAD))}` };
    case "sweep":
      return { text: fmt, dir: "flat" };
    default:
      return { text: `-${fmt}`, dir: "out" };
  }
}

export function txColumns(admin?: boolean): Column<Tx>[] {
  const cols: Column<Tx>[] = [
    {
      key: "tx",
      header: "Transaction",
      render: (t) => (
        <div className="flex min-w-0 items-center gap-3">
          <TxIcon type={t.type} />
          <div className="min-w-0">
            <p className="truncate font-medium">{TX_LABEL[t.type]}</p>
            <p className="truncate text-[13px] text-muted">{t.counterparty}</p>
          </div>
        </div>
      ),
    },
  ];
  if (admin)
    cols.push({
      key: "user",
      header: "Customer",
      render: (t) => <span className="whitespace-nowrap">{USERS.find((u) => u.id === t.userId)?.name ?? t.userId}</span>,
    });
  cols.push(
    { key: "net", header: "Network", render: (t) => <span className="text-ink-2">{t.chain ? CHAINS[t.chain].name : "Bank rail"}</span> },
    { key: "status", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
    { key: "date", header: "Date", render: (t) => <span className="num whitespace-nowrap text-[13px] text-muted">{dateTime(t.createdAt)}</span> },
    {
      key: "amt",
      header: "Amount",
      align: "right",
      render: (t) => {
        const a = amountOf(t);
        return (
          <div className="whitespace-nowrap">
            <p className={cn("num font-medium", a.dir === "in" && "text-success")}>{a.text}</p>
            {a.sub && <p className="num text-[13px] text-success">{a.sub}</p>}
          </div>
        );
      },
    },
  );
  return cols;
}

export function TxTable({ rows, base, admin, empty }: { rows: Tx[]; base: string; admin?: boolean; empty?: React.ReactNode }) {
  const router = useRouter();
  return <DataTable columns={txColumns(admin)} rows={rows} rowKey={(t) => t.id} onRowClick={(t) => router.push(`${base}/${t.id}`)} empty={empty} />;
}

type Step = { title: string; note?: string };
const FLOWS: Record<TxType, Step[]> = {
  deposit: [{ title: "Detected on the network" }, { title: "Network confirmations" }, { title: "Screening check" }, { title: "Credited to wallet" }],
  convert: [{ title: "Quote locked" }, { title: "Asset debited" }, { title: "Liquidity settled" }, { title: "Naira credited" }],
  ngn_payout: [{ title: "Naira debited" }, { title: "Sent to payout partner" }, { title: "Accepted by the bank" }, { title: "Received" }],
  crypto_withdrawal: [{ title: "PIN authorised" }, { title: "Screening check" }, { title: "Broadcast to the network" }, { title: "Confirmed on chain" }],
  card_funding: [{ title: "Balance debited" }, { title: "Sent to card issuer" }, { title: "Card funded" }],
  usd_deposit: [{ title: "Payment received by partner bank" }, { title: "Screening check" }, { title: "Credited to USD account" }],
  sweep: [{ title: "Gas checked" }, { title: "Sweep broadcast" }, { title: "Arrived in master wallet" }],
};

export function timelineFor(t: Tx) {
  const steps = FLOWS[t.type];
  const last = steps.length - 1;
  const at = (iso: string, k: number) => dateTime(new Date(new Date(iso).getTime() + k * 45000).toISOString());
  let current = last;
  if (t.status === "pending") current = 0;
  if (t.status === "confirming") current = 1;
  if (t.status === "processing") current = t.type === "ngn_payout" ? 1 : 2;
  if (t.status === "review") current = t.type === "deposit" || t.type === "usd_deposit" ? 2 : 1;
  if (t.status === "failed") current = t.type === "ngn_payout" ? 2 : t.type === "crypto_withdrawal" ? 1 : 1;
  const out = steps.map((s, i) => {
    let state: "done" | "current" | "todo" | "failed" = "todo";
    let note = s.note;
    if (t.status === "completed" || t.status === "reversed") state = "done";
    else if (i < current) state = "done";
    else if (i === current) state = t.status === "failed" ? "failed" : "current";
    if (i === current && t.note) note = t.note;
    return { title: s.title, note, state, time: state === "done" || state === "failed" ? at(t.createdAt, i) : undefined };
  });
  if (t.status === "failed" && (t.type === "ngn_payout" || t.type === "crypto_withdrawal")) out.push({ title: "Returned to your balance", state: "done", note: undefined, time: at(t.createdAt, 6) });
  if (t.status === "reversed") out.push({ title: "Returned to your wallet", state: "done", note: t.note, time: at(t.createdAt, 8) });
  return out;
}

export function TxDetailView({ tx, admin }: { tx: Tx; admin?: boolean }) {
  const toast = useToast();
  const [report, setReport] = useState(false);
  const [confirm, setConfirm] = useState<null | "retry" | "reverse" | "hold" | "release">(null);
  const [status, setStatus] = useState(tx.status);
  const t = { ...tx, status };
  const a = amountOf(t);
  const user = USERS.find((u) => u.id === t.userId);
  const hasHash = t.type === "deposit" || t.type === "crypto_withdrawal" || t.type === "sweep";
  const txHash = `0x${hash(t.id).toString(16).padStart(8, "0")}${hash(t.ref).toString(16).padStart(8, "0")}${hash(t.counterparty).toString(16).padStart(8, "0")}`;
  const rows = [
    { k: "Reference", v: <span className="inline-flex items-center gap-1 font-mono text-[13px]">{t.ref}<CopyButton text={t.ref} compact label="Copy reference" /></span> },
    { k: "Type", v: TX_LABEL[t.type] },
    { k: "Network", v: t.chain ? `${CHAINS[t.chain].name} (${CHAINS[t.chain].std})` : "Bank rail" },
    { k: "Counterparty", v: t.counterparty },
    { k: "Fee", v: t.asset === "NGN" ? ngn(t.fee) : t.asset === "USD" ? usd(t.fee) : crypto(t.fee, t.asset === "USDT" || t.asset === "USDC" ? t.asset : "USD") },
    { k: "Value in naira", v: ngn(t.ngnValue) },
    { k: "Created", v: dateTime(t.createdAt) },
    ...(hasHash ? [{ k: "Transaction hash", v: <span className="inline-flex items-center gap-1 font-mono text-[13px]">{shortAddr(txHash, 10, 8)}<CopyButton text={txHash} compact label="Copy hash" /></span> }] : []),
    ...(admin && user ? [{ k: "Customer", v: user.name }] : []),
  ];
  const update = (s: Tx["status"], title: string) => {
    setStatus(s);
    toast({ title, body: `${t.ref} is now ${s}.` });
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="space-y-6">
        <Panel pad={false}>
          <div className="flex flex-wrap items-center gap-5 p-6">
            <TxIcon type={t.type} size={56} />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted">{TX_LABEL[t.type]}</p>
              <p className={cn("num font-display text-[34px] font-semibold leading-tight", a.dir === "in" && "text-success")}>{a.text}</p>
              {a.sub && <p className="num text-[15px] font-medium text-success">{a.sub} received</p>}
            </div>
            <StatusBadge status={t.status} />
          </div>
          <div className="border-t border-rule px-6">
            <KV rows={rows} />
          </div>
        </Panel>
        {t.status === "failed" && <Notice tone="error" title="This transfer failed">{t.note ?? "The provider declined it."} Funds were returned to your balance.</Notice>}
        {t.status === "review" && <Notice tone="warn" title="Held for review">A compliance officer is checking this transfer. It usually takes under an hour.</Notice>}
      </div>
      <div className="space-y-6">
        <Panel title="Progress">
          <Timeline items={timelineFor(t)} />
        </Panel>
        <Panel title={admin ? "Operator actions" : "Actions"}>
          <div className="flex flex-col gap-2">
            {!admin && (
              <>
                <Button onClick={() => { toast({ title: "Receipt downloaded", body: `${t.ref}.pdf` }); }}>Download receipt</Button>
                <Button onClick={() => setReport(true)}>Report a problem</Button>
                {t.status === "failed" && <Button variant="dark" onClick={() => update("pending", "Retry started")}>Try again</Button>}
              </>
            )}
            {admin && (
              <>
                {(t.status === "failed" || t.status === "processing") && <Button variant="dark" onClick={() => setConfirm("retry")}>Retry with provider</Button>}
                {t.status === "review" && <Button variant="dark" onClick={() => setConfirm("release")}>Release hold</Button>}
                {t.status !== "review" && t.status !== "completed" && t.status !== "reversed" && <Button onClick={() => setConfirm("hold")}>Place on hold</Button>}
                {t.status !== "reversed" && <Button variant="danger" onClick={() => setConfirm("reverse")}>Reverse to customer</Button>}
                <Button onClick={() => toast({ title: "Opened in ledger", body: `Journal for ${t.ref}`, tone: "info" })}>View ledger entries</Button>
                <Button href="/admin/reconciliation">Check reconciliation</Button>
              </>
            )}
          </div>
        </Panel>
      </div>
      <Modal
        open={report}
        onClose={() => setReport(false)}
        title="Report a problem"
        description={`About ${t.ref}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setReport(false)}>Cancel</Button>
            <Button variant="dark" onClick={() => { setReport(false); toast({ title: "Ticket opened", body: "Support will reply within one working day." }); }}>Send to support</Button>
          </>
        }
      >
        <Field label="What went wrong?">
          <Textarea placeholder="Tell us what you expected and what happened." />
        </Field>
      </Modal>
      <ConfirmModal open={confirm === "retry"} onClose={() => setConfirm(null)} title="Retry with provider?" body="A new attempt reuses the same idempotency key, so the customer cannot be paid twice." confirmLabel="Retry" onConfirm={() => update("processing", "Retry queued")} />
      <ConfirmModal open={confirm === "release"} onClose={() => setConfirm(null)} title="Release the hold?" body="Funds will be credited and the customer is notified." confirmLabel="Release" onConfirm={() => update("completed", "Hold released")} />
      <ConfirmModal open={confirm === "hold"} onClose={() => setConfirm(null)} title="Place on hold?" body="The transfer pauses until a reviewer releases it." confirmLabel="Hold" onConfirm={() => update("review", "Placed on hold")} />
      <ConfirmModal open={confirm === "reverse"} onClose={() => setConfirm(null)} title="Reverse this transfer?" body="This books a reversing journal and credits the customer. It cannot be undone." danger confirmLabel="Reverse" onConfirm={() => update("reversed", "Transfer reversed")} />
    </div>
  );
}

export { Badge };
