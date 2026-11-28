"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Toolbar } from "@/components/admin";
import { Badge, Button, PageHeader, Panel, SearchInput, Tabs, cn, useToast } from "@/components/ui";
import { JOURNALS } from "@/lib/data";
import { dateTime, num } from "@/lib/format";

/* Trial balance in naira equivalent. Debits equal credits. */
const TB = [
  { group: "Assets", account: "Master wallets (all chains)", debit: 512730000, credit: 0 },
  { group: "Assets", account: "Naira payout float at Fincra", debit: 96420000, credit: 0 },
  { group: "Assets", account: "Liquidity at Yellow Card", debit: 63500000, credit: 0 },
  { group: "Expenses", account: "Provider and network fees", debit: 1950000, credit: 0 },
  { group: "Liabilities", account: "Customer crypto balances", debit: 0, credit: 481640000 },
  { group: "Liabilities", account: "Customer naira balances", debit: 0, credit: 154210000 },
  { group: "Liabilities", account: "Card balances held for customers", debit: 0, credit: 18880000 },
  { group: "Revenue", account: "Conversion spread", debit: 0, credit: 5812400 },
  { group: "Revenue", account: "Fees", debit: 0, credit: 612300 },
  { group: "Equity", account: "Owner capital", debit: 0, credit: 13445300 },
];

export default function LedgerPage() {
  const toast = useToast();
  const [tab, setTab] = useState("journal");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>("jr_5002");
  const rows = JOURNALS.filter((j) => (j.ref + j.memo + j.lines.map((l) => l.account).join(" ")).toLowerCase().includes(q.toLowerCase()));
  const dr = TB.reduce((s, r) => s + r.debit, 0);
  const cr = TB.reduce((s, r) => s + r.credit, 0);
  return (
    <>
      <PageHeader title="Ledger" description="Double-entry journals. Every movement debits one account and credits another." actions={<Button onClick={() => toast({ title: "Ledger exported", body: "journals-2026-07.csv" })}>Export journals</Button>} />
      <Panel pad={false}>
        <Tabs value={tab} onChange={setTab} className="px-3" tabs={[{ id: "journal", label: "Journal", count: JOURNALS.length }, { id: "trial", label: "Trial balance" }]} />
        {tab === "journal" && (
          <>
            <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Reference, memo or account" className="min-w-[260px] flex-1" /></Toolbar>
            <ul className="divide-y divide-rule">
              {rows.map((j) => {
                const d = j.lines.reduce((s, l) => s + (l.debit ?? 0), 0);
                const c = j.lines.reduce((s, l) => s + (l.credit ?? 0), 0);
                const balanced = Math.abs(d - c) < 1;
                const isOpen = open === j.id;
                return (
                  <li key={j.id}>
                    <button onClick={() => setOpen(isOpen ? null : j.id)} aria-expanded={isOpen} className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-paper">
                      <ChevronRight size={16} className={cn("shrink-0 text-muted transition-transform", isOpen && "rotate-90")} />
                      <div className="min-w-0 flex-1"><p className="font-medium">{j.memo}</p><p className="text-[13px] text-muted"><span className="font-mono">{j.id}</span> for <span className="font-mono">{j.ref}</span>, {dateTime(j.time)}</p></div>
                      <Badge tone={balanced ? "success" : "warn"}>{balanced ? "Balanced" : "Mixed currency"}</Badge>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                          <table className="mb-4 ml-12 mr-5 w-[calc(100%-4.25rem)] text-sm">
                            <thead><tr className="text-left text-[13px] text-muted"><th className="py-2 font-medium">Account</th><th className="py-2 text-right font-medium">Debit</th><th className="py-2 text-right font-medium">Credit</th></tr></thead>
                            <tbody>
                              {j.lines.map((l, i) => (
                                <tr key={i} className="border-t border-rule/70">
                                  <td className="py-2.5 font-mono text-[13px]">{l.account}</td>
                                  <td className="num py-2.5 text-right">{l.debit ? `${num(l.debit, 2)} ${l.currency}` : ""}</td>
                                  <td className="num py-2.5 text-right">{l.credit ? `${num(l.credit, 2)} ${l.currency}` : ""}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {tab === "trial" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b border-rule text-left text-[13px] text-muted"><th className="px-5 py-3 font-medium">Account</th><th className="px-5 py-3 text-right font-medium">Debit (₦)</th><th className="px-5 py-3 text-right font-medium">Credit (₦)</th></tr></thead>
              <tbody>
                {TB.map((r) => (
                  <tr key={r.account} className="border-b border-rule/70"><td className="px-5 py-3"><span className="font-medium">{r.account}</span> <span className="text-[13px] text-muted">{r.group}</span></td><td className="num px-5 py-3 text-right">{r.debit ? num(r.debit) : ""}</td><td className="num px-5 py-3 text-right">{r.credit ? num(r.credit) : ""}</td></tr>
                ))}
              </tbody>
              <tfoot><tr className="font-display font-semibold"><td className="px-5 py-4">Totals {dr === cr && <Badge tone="success" className="ml-2">Balanced</Badge>}</td><td className="num px-5 py-4 text-right">{num(dr)}</td><td className="num px-5 py-4 text-right">{num(cr)}</td></tr></tfoot>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
