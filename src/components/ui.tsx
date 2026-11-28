"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Copy, Loader2, Search, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { initials } from "@/lib/format";

export const cn = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

/* ------------------------------------------------------------------ toast */
type ToastTone = "success" | "error" | "info";
type ToastItem = { id: number; title: string; body?: string; tone: ToastTone };
const ToastCtx = createContext<(t: Omit<ToastItem, "id" | "tone"> & { tone?: ToastTone }) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((t: Omit<ToastItem, "id" | "tone"> & { tone?: ToastTone }) => {
    const id = Date.now() + Math.random();
    setItems((p) => [...p, { id, tone: t.tone ?? "success", title: t.title, body: t.body }]);
    setTimeout(() => setItems((p) => p.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[500] flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex gap-3 rounded-panel bg-ink p-3.5 text-paper shadow-pop"
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                  t.tone === "success" && "bg-success text-paper",
                  t.tone === "error" && "bg-error text-paper",
                  t.tone === "info" && "bg-info text-paper",
                )}
              >
                {t.tone === "error" ? <X size={12} /> : <Check size={12} />}
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-medium">{t.title}</p>
                {t.body && <p className="mt-0.5 text-[13px] text-paper/70">{t.body}</p>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* ----------------------------------------------------------------- button */
type BtnProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  variant?: "primary" | "dark" | "secondary" | "ghost" | "danger" | "light";
  size?: "sm" | "md" | "lg";
  href?: string;
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
  full?: boolean;
  children?: ReactNode;
};

const btnVariants = {
  primary: "bg-accent text-accent-ink hover:bg-accent-strong",
  dark: "bg-ink text-paper hover:bg-ink-2",
  light: "bg-on-forest text-ink hover:bg-paper-3",
  secondary: "border border-rule bg-surface text-ink hover:bg-paper-2",
  ghost: "text-ink-2 hover:bg-paper-2 hover:text-ink",
  danger: "bg-error text-paper hover:opacity-90",
};
const btnSizes = { sm: "h-8 px-3 text-[13px] gap-1.5", md: "h-10 px-4 text-sm gap-2", lg: "h-12 px-6 text-[15px] gap-2" };

export function Button({ variant = "secondary", size = "md", href, icon, iconRight, loading, full, className, children, disabled, ...rest }: BtnProps) {
  const cls = cn(
    "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-ctl font-medium transition-[background-color,color,transform,opacity,border-color] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
    btnVariants[variant],
    btnSizes[size],
    full && "w-full",
    className,
  );
  const inner = (
    <>
      {loading ? <Loader2 size={16} className="animate-spin" /> : icon}
      {children}
      {iconRight}
    </>
  );
  if (href && !disabled) {
    return (
      <Link href={href} className={cls} onClick={rest.onClick as never}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" {...rest} disabled={disabled || loading} className={cls}>
      {inner}
    </button>
  );
}

/* ------------------------------------------------------------------ badge */
export type Tone = "neutral" | "success" | "warn" | "error" | "info" | "accent" | "dark";
const toneCls: Record<Tone, string> = {
  neutral: "bg-paper-2 text-ink-2",
  success: "bg-success-soft text-success",
  warn: "bg-warn-soft text-warn",
  error: "bg-error-soft text-error",
  info: "bg-info-soft text-info",
  accent: "bg-accent-soft text-accent-ink",
  dark: "bg-ink text-paper",
};
export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", toneCls[tone], className)}>{children}</span>;
}

const statusTone: Record<string, Tone> = {
  completed: "success",
  settled: "success",
  matched: "success",
  active: "success",
  approved: "success",
  verified: "success",
  healthy: "success",
  resolved: "success",
  delivered: "success",
  open: "info",
  pending: "warn",
  processing: "info",
  confirming: "info",
  review: "warn",
  "in review": "warn",
  investigating: "warn",
  degraded: "warn",
  frozen: "info",
  failed: "error",
  rejected: "error",
  reversed: "neutral",
  suspended: "error",
  break: "error",
  unmatched: "error",
  down: "error",
  critical: "error",
  high: "error",
  medium: "warn",
  low: "neutral",
  "written off": "neutral",
  escalated: "warn",
  invited: "info",
  disabled: "neutral",
};
export function StatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, " ");
  return <Badge tone={statusTone[status] ?? statusTone[label] ?? "neutral"}>{label.charAt(0).toUpperCase() + label.slice(1)}</Badge>;
}

/* ----------------------------------------------------------------- layout */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  pad = true,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return (
    <section className={cn("rounded-panel border border-rule bg-surface", className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="font-display text-[17px] font-semibold leading-tight">{title}</h2>}
            {description && <p className="mt-1 text-[13px] text-muted">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={cn(pad && "p-5")}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions, back }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="mb-6">
      {back && <div className="mb-3">{back}</div>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-semibold leading-tight sm:text-[32px]">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </motion.div>
  );
}

export function Stat({ label, value, hint, delta, tone, className }: { label: string; value: ReactNode; hint?: ReactNode; delta?: string; tone?: "up" | "down"; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[13px] text-muted">{label}</p>
      <p className="num mt-1.5 truncate font-display text-[26px] font-semibold leading-none">{value}</p>
      <p className="mt-2 flex items-center gap-2 text-[13px] text-muted">
        {delta && <span className={cn("font-medium", tone === "down" ? "text-error" : "text-success")}>{delta}</span>}
        {hint}
      </p>
    </div>
  );
}

export function EmptyState({ title, body, action, art }: { title: string; body?: string; action?: ReactNode; art?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {art}
      <p className="mt-3 font-display text-lg font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Progress({ value, tone = "accent" }: { value: number; tone?: "accent" | "success" | "ink" }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-3" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className={cn("h-full origin-left rounded-full", tone === "accent" && "bg-accent", tone === "success" && "bg-success", tone === "ink" && "bg-ink")}
        initial={false}
        animate={{ scaleX: Math.max(0, Math.min(1, value)) }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  );
}

export function Avatar({ name, size = 36, tone = "forest" }: { name: string; size?: number; tone?: "forest" | "accent" | "paper" }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold",
        tone === "forest" && "bg-forest text-on-forest",
        tone === "accent" && "bg-accent text-accent-ink",
        tone === "paper" && "bg-paper-3 text-ink",
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------------------ forms */
export function Field({ label, hint, error, children, className }: { label?: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      {label && <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>}
      {children}
      {error ? <span className="mt-1.5 block text-[13px] text-error">{error}</span> : hint ? <span className="mt-1.5 block text-[13px] text-muted">{hint}</span> : null}
    </label>
  );
}

const ctl = "h-11 w-full rounded-ctl border border-rule bg-surface px-3.5 text-[15px] text-ink placeholder:text-muted/70 transition-[border-color,box-shadow] duration-150 hover:border-paper-3 focus:border-ink focus:outline-none focus-visible:outline-none focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--color-accent)_35%,transparent)] disabled:bg-paper-2 disabled:text-muted";

export function Input({ className, invalid, ...p }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...p} className={cn(ctl, invalid && "border-error", className)} />;
}
export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cn(ctl, "h-auto min-h-24 py-2.5", className)} />;
}
export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...p} className={cn(ctl, "appearance-none pr-9", className)}>
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search", className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={cn(ctl, "h-10 pl-9")} />
    </div>
  );
}

export function AmountInput({ value, onChange, unit, max, placeholder = "0.00", onMax }: { value: string; onChange: (v: string) => void; unit: ReactNode; max?: number; placeholder?: string; onMax?: () => void }) {
  return (
    <div className="relative">
      <input
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        aria-label="Amount"
        onChange={(e) => {
          const v = e.target.value.replace(/[^0-9.]/g, "");
          if ((v.match(/\./g) || []).length > 1) return;
          onChange(v);
        }}
        className={cn(ctl, "num h-14 pr-32 font-display text-2xl font-semibold")}
      />
      <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
        {max !== undefined && (
          <button type="button" onClick={onMax} className="rounded-md bg-paper-2 px-2 py-1 text-xs font-medium text-ink-2 hover:bg-paper-3">
            Max
          </button>
        )}
        <span className="text-sm font-medium text-ink-2">{unit}</span>
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200", checked ? "bg-success" : "bg-paper-3")}
    >
      <motion.span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-surface shadow-sm" animate={{ x: checked ? 20 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 34 }} />
    </button>
  );
}

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-ink-2/40 bg-surface text-paper transition-colors peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
        {checked && <Check size={12} strokeWidth={3} />}
      </span>
      <span>{children}</span>
    </label>
  );
}

export function OtpInput({ length = 6, value, onChange, mask, autoFocus }: { length?: number; value: string; onChange: (v: string) => void; mask?: boolean; autoFocus?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const chars = Array.from({ length }, (_, i) => value[i] ?? "");
  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);
  return (
    <div className="flex gap-2" role="group" aria-label="One-time code">
      {chars.map((c, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={c}
          inputMode="numeric"
          type={mask ? "password" : "text"}
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "").slice(-1);
            const next = value.split("");
            next[i] = d;
            const joined = Array.from({ length }, (_, k) => next[k] ?? "").join("").slice(0, length);
            onChange(joined.replace(/\s/g, ""));
            if (d && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !chars[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
            if (t) {
              e.preventDefault();
              onChange(t);
              refs.current[Math.min(t.length, length - 1)]?.focus();
            }
          }}
          className="num h-14 min-w-0 flex-1 rounded-ctl border border-rule bg-surface text-center font-display text-2xl font-semibold transition-[border-color,box-shadow] focus:border-ink focus:outline-none focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--color-accent)_35%,transparent)]"
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ nav widgets */
export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  const uid = useId();
  return (
    <div role="tablist" className={cn("flex gap-1 overflow-x-auto border-b border-rule thin-scroll", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn("relative shrink-0 px-3.5 py-2.5 text-sm font-medium transition-colors", value === t.id ? "text-ink" : "text-muted hover:text-ink")}
        >
          <span className="flex items-center gap-2">
            {t.label}
            {t.count !== undefined && <span className="rounded-full bg-paper-3 px-1.5 text-[11px] text-ink-2">{t.count}</span>}
          </span>
          {value === t.id && <motion.span layoutId={`tab-${uid}`} className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, size = "md", full }: { options: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; size?: "sm" | "md"; full?: boolean }) {
  const uid = useId();
  return (
    <div role="radiogroup" className={cn("inline-flex rounded-ctl bg-paper-2 p-1", full && "flex w-full")}>
      {options.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn("relative rounded-[7px] font-medium transition-colors", full && "flex-1", size === "sm" ? "px-3 py-1 text-[13px]" : "px-4 py-1.5 text-sm", value === o.id ? "text-ink" : "text-muted hover:text-ink")}
        >
          {value === o.id && <motion.span layoutId={`seg-${uid}`} className="absolute inset-0 rounded-[7px] bg-surface shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Popover({ trigger, children, align = "right", width = 320 }: { trigger: (s: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: "left" | "right"; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            style={{ width }}
            className={cn("absolute top-full z-[200] mt-2 max-w-[92vw] overflow-hidden rounded-panel border border-rule bg-surface shadow-pop", align === "right" ? "right-0" : "left-0")}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* --------------------------------------------------------------- overlays */
function useOverlay(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, description, children, footer, size = "md" }: { open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg" }) {
  useOverlay(open, onClose);
  const w = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" }[size];
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[400] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined}>
          <motion.div className="absolute inset-0 bg-ink/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className={cn("relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[20px] bg-surface shadow-pop sm:rounded-[20px]", w)}
          >
            <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-5">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold leading-tight">{title}</h2>
                {description && <p className="mt-1 text-sm text-muted">{description}</p>}
              </div>
              <button onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 rounded-full p-2 text-muted transition-colors hover:bg-paper-2 hover:text-ink">
                <X size={18} />
              </button>
            </div>
            <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-2">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-rule bg-paper px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({ open, onClose, title, description, children, footer, width = 480 }: { open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode; width?: number }) {
  useOverlay(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[400]" role="dialog" aria-modal="true">
          <motion.div className="absolute inset-0 bg-ink/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            style={{ maxWidth: width }}
            className="absolute inset-y-0 right-0 flex w-full flex-col bg-surface shadow-pop"
          >
            <div className="flex items-start justify-between gap-4 border-b border-rule px-6 py-5">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold leading-tight">{title}</h2>
                {description && <p className="mt-1 text-sm text-muted">{description}</p>}
              </div>
              <button onClick={onClose} aria-label="Close" className="-mr-2 rounded-full p-2 text-muted hover:bg-paper-2 hover:text-ink">
                <X size={18} />
              </button>
            </div>
            <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-rule bg-paper px-6 py-4">{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Four digit transaction PIN. Any four digits pass in this prototype. */
export function PinModal({ open, onClose, onConfirm, title = "Confirm with your PIN", description = "Enter your 4 digit transaction PIN to authorise this." }: { open: boolean; onClose: () => void; onConfirm: () => void; title?: string; description?: string }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) {
      setPin("");
      setBusy(false);
    }
  }, [open]);
  const submit = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      onConfirm();
    }, 900);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="dark" disabled={pin.length < 4} loading={busy} onClick={submit}>
            Authorise
          </Button>
        </>
      }
    >
      <OtpInput length={4} value={pin} onChange={setPin} mask autoFocus />
      <p className="mt-3 text-[13px] text-muted">In this sandbox any four digits work.</p>
    </Modal>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, body, confirmLabel = "Confirm", danger }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: ReactNode; confirmLabel?: string; danger?: boolean }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={danger ? "danger" : "dark"}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm text-ink-2">{body}</div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ table */
export type Column<T> = { key: string; header: string; align?: "right" | "left"; className?: string; render: (r: T) => ReactNode };

export function DataTable<T>({ columns, rows, rowKey, onRowClick, empty, dense }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; onRowClick?: (r: T) => void; empty?: ReactNode; dense?: boolean }) {
  if (!rows.length) return <>{empty ?? <EmptyState title="Nothing here yet" />}</>;
  return (
    <div className="thin-scroll overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-rule">
            {columns.map((c) => (
              <th key={c.key} className={cn("whitespace-nowrap px-5 py-2.5 text-[13px] font-medium text-muted", c.align === "right" && "text-right", c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={rowKey(r)}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={onRowClick ? (e) => e.key === "Enter" && onRowClick(r) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              className={cn("border-b border-rule/70 last:border-0 transition-colors", onRowClick && "cursor-pointer hover:bg-paper focus-visible:bg-paper")}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn("px-5 align-middle", dense ? "py-2.5" : "py-3.5", c.align === "right" && "text-right", c.className)}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KV({ rows, className }: { rows: { k: string; v: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-rule", className)}>
      {rows.map((r) => (
        <div key={r.k} className="flex items-start justify-between gap-6 py-3 text-sm">
          <dt className="shrink-0 text-muted">{r.k}</dt>
          <dd className="min-w-0 break-words text-right font-medium">{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Timeline({ items }: { items: { title: string; time?: string; note?: string; state: "done" | "current" | "todo" | "failed" }[] }) {
  return (
    <ol className="relative">
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
          {i < items.length - 1 && <span className={cn("absolute left-[11px] top-6 h-[calc(100%-12px)] w-px", it.state === "done" ? "bg-ink" : "bg-rule")} />}
          <span
            className={cn(
              "relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2",
              it.state === "done" && "border-ink bg-ink text-paper",
              it.state === "current" && "border-accent bg-accent-soft",
              it.state === "todo" && "border-rule bg-surface",
              it.state === "failed" && "border-error bg-error text-paper",
            )}
          >
            {it.state === "done" && <Check size={13} strokeWidth={3} />}
            {it.state === "failed" && <X size={13} strokeWidth={3} />}
            {it.state === "current" && <Loader2 size={12} className="animate-spin text-accent-strong" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className={cn("text-sm font-medium", it.state === "todo" && "text-muted")}>{it.title}</p>
            {it.note && <p className="mt-0.5 text-[13px] text-muted">{it.note}</p>}
            {it.time && <p className="num mt-0.5 text-xs text-muted">{it.time}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function CopyButton({ text, label = "Copy", className, compact }: { text: string; label?: string; className?: string; compact?: boolean }) {
  const [done, setDone] = useState(false);
  const toast = useToast();
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => {
        navigator.clipboard?.writeText(text).catch(() => {});
        setDone(true);
        toast({ title: "Copied to clipboard", body: text.length > 40 ? `${text.slice(0, 18)}...${text.slice(-8)}` : text });
        setTimeout(() => setDone(false), 1600);
      }}
      className={cn("inline-flex items-center gap-1.5 rounded-md text-[13px] font-medium text-ink-2 transition-colors hover:text-ink", compact ? "p-1" : "px-2 py-1 hover:bg-paper-2", className)}
    >
      {done ? <Check size={14} className="text-success" /> : <Copy size={14} />}
      {!compact && (done ? "Copied" : label)}
    </button>
  );
}

export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2 text-[13px]">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={cn("flex size-6 items-center justify-center rounded-full text-xs font-semibold transition-colors", i < current ? "bg-ink text-paper" : i === current ? "bg-accent text-accent-ink" : "bg-paper-3 text-muted")}>{i < current ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
          <span className={cn("hidden sm:inline", i === current ? "font-medium text-ink" : "text-muted")}>{s}</span>
          {i < steps.length - 1 && <span className="h-px w-5 bg-rule sm:w-8" />}
        </li>
      ))}
    </ol>
  );
}

export function Disclosure({ q, a, defaultOpen }: { q: string; a: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="border-b border-rule">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-6 py-5 text-left font-display text-[17px] font-medium">
        {q}
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.25 }} className="shrink-0 text-muted">
          <ChevronDown size={18} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            <div className="max-w-2xl pb-5 text-[15px] leading-relaxed text-ink-2">{a}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Notice({ tone = "info", title, children, action }: { tone?: "info" | "warn" | "error" | "success"; title?: string; children?: ReactNode; action?: ReactNode }) {
  const map = { info: "bg-info-soft text-info", warn: "bg-warn-soft text-warn", error: "bg-error-soft text-error", success: "bg-success-soft text-success" };
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 rounded-ctl px-4 py-3 text-sm", map[tone])}>
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn("text-ink-2", title && "mt-0.5")}>{children}</div>}
      </div>
      {action}
    </div>
  );
}
