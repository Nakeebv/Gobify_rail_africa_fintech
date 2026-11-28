"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button, Notice } from "@/components/ui";
import { createWalletAddressAction } from "@/modules/wallets/actions";
import { CHAIN_LABELS, type EnabledChain } from "@/modules/wallets/chains";

/**
 * Requests a deposit address for one chain.
 *
 * Shows the provider's actual refusal verbatim instead of a generic error, and
 * never renders a placeholder address as if it were usable.
 */
export function CreateAddressButton({ chain, existing }: { chain: EnabledChain; existing: boolean }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const run = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await createWalletAddressAction(chain);
      if (result.ok) setCreated(result.address);
      else setMessage(result.reason);
    });
  };

  if (created) {
    return (
      <div className="rounded-ctl bg-paper-2 p-4">
        <p className="text-[13px] text-muted">Address issued on {CHAIN_LABELS[chain]}</p>
        <p className="mt-1 break-all font-mono text-[13px]">{created}</p>
      </div>
    );
  }

  if (existing) return null;

  return (
    <div>
      <Button size="sm" icon={<Plus size={14} />} loading={pending} onClick={run}>
        Create on {CHAIN_LABELS[chain]}
      </Button>
      {message && (
        <div className="mt-3">
          <Notice tone="warn" title="Address not issued">
            {message}
          </Notice>
        </div>
      )}
    </div>
  );
}
