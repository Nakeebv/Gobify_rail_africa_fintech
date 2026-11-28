"use client";

import type { ReactNode } from "react";
import { Stat, cn } from "@/components/ui";

/** A single ruled strip of figures. Avoids a grid of separate cards. */
export function StatStrip({ items, className }: { items: { label: string; value: ReactNode; hint?: ReactNode; delta?: string; tone?: "up" | "down" }[]; className?: string }) {
  return (
    <div className={cn("grid gap-px overflow-hidden rounded-panel border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4", className)}>
      {items.map((i) => (
        <div key={i.label} className="bg-surface p-5">
          <Stat {...i} />
        </div>
      ))}
    </div>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3 border-b border-rule p-4">{children}</div>;
}
