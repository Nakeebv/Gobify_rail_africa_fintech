"use client";

import { motion } from "framer-motion";
import { useId, useMemo, useState } from "react";
import { cn } from "@/components/ui";

function scale(values: number[], w: number, h: number, pad = 6) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values.map((v, i) => [(i / Math.max(values.length - 1, 1)) * w, h - pad - ((v - min) / span) * (h - pad * 2)] as const);
}

function smooth(pts: readonly (readonly [number, number])[]) {
  return pts.reduce((d, [x, y], i, a) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = a[i - 1];
    const cx = (px + x) / 2;
    return `${d} C${cx},${py} ${cx},${y} ${x},${y}`;
  }, "");
}

export function Sparkline({ values, className, stroke = "var(--color-ink)" }: { values: number[]; className?: string; stroke?: string }) {
  const w = 120;
  const h = 36;
  const d = useMemo(() => smooth(scale(values, w, h)), [values]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-9 w-28", className)} aria-hidden>
      <motion.path d={d} fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
    </svg>
  );
}

export function AreaChart({ values, labels, height = 220, format = (n: number) => String(n) }: { values: number[]; labels: string[]; height?: number; format?: (n: number) => string }) {
  const id = useId();
  const w = 720;
  const [hover, setHover] = useState<number | null>(null);
  const pts = useMemo(() => scale(values, w, height, 18), [values, height]);
  const line = smooth(pts);
  const area = `${line} L${w},${height} L0,${height} Z`;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${height}`} className="h-auto w-full overflow-visible" role="img" aria-label="Chart of values over time" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={`${id}-g`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2={w} y1={height * g} y2={height * g} stroke="var(--color-rule)" strokeDasharray="2 5" />
        ))}
        <motion.path d={area} fill={`url(#${id}-g)`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.2 }} />
        <motion.path d={line} fill="none" stroke="var(--color-accent-strong)" strokeWidth="2.4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }} />
        {pts.map(([x, y], i) => (
          <g key={i}>
            <rect x={x - w / values.length / 2} y="0" width={w / values.length} height={height} fill="transparent" onMouseEnter={() => setHover(i)} />
            {hover === i && (
              <>
                <line x1={x} x2={x} y1="0" y2={height} stroke="var(--color-ink)" strokeOpacity=".25" />
                <circle cx={x} cy={y} r="5" fill="var(--color-surface)" stroke="var(--color-accent-strong)" strokeWidth="2.5" />
              </>
            )}
          </g>
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-xs text-muted">
        {labels.map((l, i) => (
          <span key={i} className={cn(labels.length > 8 && i % 2 === 1 && "hidden sm:inline")}>
            {l}
          </span>
        ))}
      </div>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-md bg-ink px-2.5 py-1.5 text-xs text-paper shadow-pop" style={{ left: `${(pts[hover][0] / w) * 100}%`, transform: "translateX(-50%)" }}>
          <span className="num font-medium">{format(values[hover])}</span>
          <span className="ml-2 text-paper/60">{labels[hover]}</span>
        </div>
      )}
    </div>
  );
}

export function BarChart({ values, labels, height = 180, highlight }: { values: number[]; labels: string[]; height?: number; highlight?: number }) {
  const max = Math.max(...values, 1);
  return (
    <div>
      <div className="flex items-end gap-2" style={{ height }}>
        {values.map((v, i) => (
          <div key={i} className="flex h-full min-w-0 flex-1 items-end">
            <motion.div
              className={cn("w-full origin-bottom rounded-t-md", i === highlight ? "bg-accent" : "bg-forest-2")}
              style={{ height: `${(v / max) * 100}%` }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.6, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
              title={`${labels[i]}: ${v}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 text-xs text-muted">
        {labels.map((l, i) => (
          <span key={i} className="min-w-0 flex-1 truncate text-center">
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Donut({ parts, size = 132 }: { parts: { label: string; value: number; color: string }[]; size?: number }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const r = 48;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="Allocation">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-paper-2)" strokeWidth="14" />
        {parts.map((p) => {
          const len = (p.value / total) * c;
          const el = (
            <motion.circle
              key={p.label}
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke={p.color}
              strokeWidth="14"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-acc}
              transform="rotate(-90 60 60)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: acc / c }}
            />
          );
          acc += len;
          return el;
        })}
      </svg>
      <ul className="space-y-1.5 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="size-2.5 rounded-[3px]" style={{ background: p.color }} />
            <span className="text-ink-2">{p.label}</span>
            <span className="num ml-auto pl-3 font-medium">{Math.round((p.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
