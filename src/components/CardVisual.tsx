"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Snowflake, Wifi } from "lucide-react";
import type { PointerEvent } from "react";
import { cn } from "@/components/ui";
import { BRAND } from "@/lib/brand";

/** Virtual card with pointer tilt. Face colour is chosen by `skin`; the billing region is printed in the corner. */
export function CardVisual({ holder, last4, expiry, region, skin = "forest", frozen, reveal, pan, cvv, className }: { holder: string; last4: string; expiry: string; region: "US" | "NG"; skin?: "forest" | "accent" | "paper"; frozen?: boolean; reveal?: boolean; pan?: string; cvv?: string; className?: string }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [9, -9]), { stiffness: 220, damping: 22 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-12, 12]), { stiffness: 220, damping: 22 });
  const glare = useTransform(mx, [-0.5, 0.5], ["20%", "80%"]);
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const skins = {
    forest: "bg-forest text-on-forest",
    accent: "bg-accent text-accent-ink",
    paper: "bg-paper-3 text-ink",
  };
  return (
    <div style={{ perspective: 900 }} className={cn("w-full max-w-[380px]", className)}>
      <motion.div
        onPointerMove={onMove}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
        }}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className={cn("relative aspect-[1.586] w-full overflow-hidden rounded-[20px] p-5 shadow-lift", skins[skin])}
      >
        <svg className="absolute inset-0 size-full opacity-[0.16]" viewBox="0 0 380 240" preserveAspectRatio="none" aria-hidden>
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M-20 ${30 + i * 28} C 100 ${i * 20}, 240 ${90 + i * 18}, 400 ${20 + i * 26}`} stroke="currentColor" fill="none" strokeWidth="1" />
          ))}
        </svg>
        <motion.div className="absolute inset-0 opacity-30" style={{ background: "linear-gradient(105deg, transparent 35%, color-mix(in oklch, var(--color-paper) 45%, transparent) 50%, transparent 65%)", backgroundPositionX: glare }} aria-hidden />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="font-display text-lg font-semibold">{BRAND.name}</span>
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-current/40 px-1.5 py-0.5 text-[11px] font-medium">{region === "US" ? "US billing" : "NG billing"}</span>
              <Wifi size={18} className="rotate-90" />
            </div>
          </div>
          <div>
            <div className="mb-3 h-7 w-10 rounded-md bg-brass/80" aria-hidden />
            <p className="num font-mono text-[17px] tracking-[0.12em]">{reveal && pan ? pan : `•••• •••• •••• ${last4}`}</p>
            <div className="mt-2 flex items-end justify-between text-[12px]">
              <div>
                <p className="opacity-70">Cardholder</p>
                <p className="text-[14px] font-medium">{holder}</p>
              </div>
              <div className="text-right">
                <p className="opacity-70">{reveal && cvv ? `CVV ${cvv}` : "Expires"}</p>
                <p className="num text-[14px] font-medium">{expiry}</p>
              </div>
            </div>
          </div>
        </div>
        {frozen && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink/55 text-paper">
            <Snowflake size={20} />
            <span className="font-display text-lg font-semibold">Card frozen</span>
          </div>
        )}
      </motion.div>
    </div>
  );
}
