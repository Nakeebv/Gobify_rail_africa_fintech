import type { Tx } from "@/lib/data";
import { dateTime } from "@/lib/format";

export function downloadCsv(rows: Tx[], name: string) {
  const head = ["reference", "type", "status", "asset", "amount", "fee", "counterparty", "created"];
  const body = rows.map((t) => [t.ref, t.type, t.status, t.asset, t.amount, t.fee, `"${t.counterparty}"`, `"${dateTime(t.createdAt)}"`].join(","));
  const blob = new Blob([[head.join(","), ...body].join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
