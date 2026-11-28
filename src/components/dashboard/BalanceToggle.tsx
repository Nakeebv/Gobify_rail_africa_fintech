"use client";

import { useState } from "react";
import { Segmented } from "@/components/ui";

/**
 * Currency toggle for the overview balance.
 *
 * Both formatted figures are computed on the server from ledger balances and
 * passed in, so this component never performs financial arithmetic.
 */
export function BalanceToggle({ ngnValue, usdValue }: { ngnValue: string; usdValue: string }) {
  const [cur, setCur] = useState<"NGN" | "USD">("NGN");
  return (
    <div className="flex flex-col items-end gap-2">
      <Segmented
        size="sm"
        options={[
          { id: "NGN", label: "Naira" },
          { id: "USD", label: "Dollars" },
        ]}
        value={cur}
        onChange={setCur}
      />
      <span className="sr-only">{cur === "NGN" ? ngnValue : usdValue}</span>
    </div>
  );
}
