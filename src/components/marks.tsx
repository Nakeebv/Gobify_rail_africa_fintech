"use client";

import { motion, useInView } from "framer-motion";
import { useRef, useMemo, type ReactNode } from "react";
import { cn } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { hash, seeded } from "@/lib/format";

/* Wordmark: a globe inside an orbit — "your world, one wallet". The orbit is the one accent spark. */
export function Logo({ className, tone = "ink", size = 26 }: { className?: string; tone?: "ink" | "paper"; size?: number }) {
  const c = tone === "ink" ? "text-ink" : "text-on-forest";
  const cut = tone === "ink" ? "var(--color-paper)" : "var(--color-forest)";
  return (
    <span className={cn("inline-flex items-center gap-2 font-display font-semibold tracking-tight", c, className)} style={{ fontSize: size * 0.78 }}>
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        {/* Orbit drawn first so the globe overlaps it and reads as a solid body. */}
        <ellipse cx="16" cy="16" rx="14.4" ry="5.6" fill="none" stroke="var(--color-accent)" strokeWidth="1.9" strokeLinecap="round" transform="rotate(-24 16 16)" />
        <circle cx="16" cy="16" r="9" fill="currentColor" />
        {/* Graticule, cut out of the globe in the page background colour. */}
        <path d="M7.2 16h17.6" stroke={cut} strokeWidth="1.1" strokeOpacity=".55" />
        <ellipse cx="16" cy="16" rx="4" ry="9" fill="none" stroke={cut} strokeWidth="1.1" strokeOpacity=".55" />
      </svg>
      {BRAND.name}
    </span>
  );
}

/* Label art. Every asset and chain gets one geometric mark so a row can be read at a glance. */
const assetColor: Record<string, string> = { USDT: "var(--color-usdt)", USDC: "var(--color-usdc)", NGN: "var(--color-ngn)", USD: "var(--color-usd)" };
export function AssetMark({ sym, size = 32 }: { sym: string; size?: number }) {
  const fill = assetColor[sym] ?? "var(--color-ink)";
  const glyph = sym === "NGN" ? "₦" : sym === "USD" ? "$" : sym === "USDT" ? "₮" : "$";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label={sym} role="img" className="shrink-0">
      <circle cx="16" cy="16" r="16" fill={fill} />
      <circle cx="16" cy="16" r="12.5" fill="none" stroke="var(--color-on-forest)" strokeOpacity=".35" strokeWidth="1" />
      <text x="16" y="21.4" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--color-on-forest)" fontFamily="var(--font-display)">
        {glyph}
      </text>
    </svg>
  );
}

const chainColor: Record<string, string> = {
  tron: "var(--color-chain-tron)",
  bsc: "var(--color-chain-bsc)",
  polygon: "var(--color-chain-polygon)",
  base: "var(--color-chain-base)",
  ethereum: "var(--color-chain-eth)",
  solana: "var(--color-chain-sol)",
};
export function ChainMark({ chain, size = 20 }: { chain: string; size?: number }) {
  const f = chainColor[chain] ?? "var(--color-ink-2)";
  const shapes: Record<string, ReactNode> = {
    tron: <path d="M16 4 28 11 18 28 16 14 4 8z" fill={f} />,
    bsc: <path d="M16 3 21 8 16 13 11 8zM8 11l5 5-5 5-5-5zM24 11l5 5-5 5-5-5zM16 19l5 5-5 5-5-5z" fill={f} />,
    polygon: <path d="M16 3 27 9.5v13L16 29 5 22.5v-13z" fill={f} />,
    base: (
      <>
        <circle cx="16" cy="16" r="13" fill={f} />
        <rect x="6" y="14.5" width="12" height="3" fill="var(--color-paper)" />
      </>
    ),
    ethereum: <path d="M16 3 26 16 16 22 6 16zM16 24l10-6-10 11-10-11z" fill={f} />,
    solana: <path d="M7 8h20l-3 5H4zM4 14h20l3 5H7zM7 20h20l-3 5H4z" fill={f} />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label={chain} className="shrink-0">
      {shapes[chain] ?? <circle cx="16" cy="16" r="12" fill={f} />}
    </svg>
  );
}

export function WalletMark({ sym, chain, size = 40 }: { sym: string; chain?: string; size?: number }) {
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <AssetMark sym={sym} size={size} />
      {chain && (
        <span className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full bg-surface p-[2px] ring-1 ring-rule">
          <ChainMark chain={chain} size={Math.round(size * 0.42)} />
        </span>
      )}
    </span>
  );
}

/* Deterministic QR-style matrix. Visual only, not scannable. */
export function QR({ value, size = 168 }: { value: string; size?: number }) {
  const N = 29;
  const cells = useMemo(() => {
    const rnd = seeded(hash(value));
    const m: boolean[][] = Array.from({ length: N }, () => Array.from({ length: N }, () => rnd() > 0.52));
    const finder = (ox: number, oy: number) => {
      for (let y = -1; y <= 7; y++)
        for (let x = -1; x <= 7; x++) {
          const X = ox + x;
          const Y = oy + y;
          if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
          const edge = x === 0 || x === 6 || y === 0 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          m[Y][X] = x >= 0 && x <= 6 && y >= 0 && y <= 6 && (edge || core);
        }
    };
    finder(0, 0);
    finder(N - 7, 0);
    finder(0, N - 7);
    return m;
  }, [value]);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} role="img" aria-label="Deposit address QR code" shapeRendering="crispEdges" className="text-ink">
      {cells.map((row, y) => row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null)))}
    </svg>
  );
}

/* Scroll reveal. Content stays visible without scripting (see noscript rule in layout). */
export function Reveal({ children, delay = 0, y = 18, className, as = "div" }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "li" | "section" }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const M = motion[as] as typeof motion.div;
  return (
    <M
      ref={ref}
      data-reveal
      initial={{ opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </M>
  );
}

/* Label art: a ruled tag used as the section marker on marketing pages (body face, sentence case). */
export function RailTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-ink-2">
      <svg width="28" height="10" viewBox="0 0 28 10" aria-hidden>
        <rect y="4" width="20" height="2" rx="1" fill="var(--color-ink)" />
        <rect x="22" y="2" width="6" height="6" rx="3" fill="var(--color-accent)" />
      </svg>
      {children}
    </span>
  );
}
