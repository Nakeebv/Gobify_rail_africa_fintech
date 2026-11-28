"use client";

import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { TxDetailView } from "@/components/txui";
import { Button, EmptyState, PageHeader, Panel } from "@/components/ui";
import { TXS } from "@/lib/data";

export default function TransferDetail() {
  const { id } = useParams<{ id: string }>();
  const tx = TXS.find((t) => t.id === id);
  if (!tx)
    return (
      <Panel>
        <EmptyState title="Transfer not found" action={<Button href="/app/transfers">Back to transfers</Button>} />
      </Panel>
    );
  return (
    <>
      <PageHeader back={<Button variant="ghost" size="sm" href="/app/transfers" icon={<ArrowLeft size={16} />}>Transfers</Button>} title="Transfer details" />
      <TxDetailView tx={tx} />
    </>
  );
}
