"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Input, Progress, cn } from "@/components/ui";

export function AuthFrame({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="w-full max-w-[420px]">
      <h1 className="text-[34px] font-semibold leading-tight">{title}</h1>
      {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
      <div className="mt-8">{children}</div>
      {footer && <div className="mt-8 text-sm text-muted">{footer}</div>}
    </div>
  );
}

export function PasswordInput({ value, onChange, placeholder = "Password", autoComplete = "current-password", invalid }: { value: string; onChange: (v: string) => void; placeholder?: string; autoComplete?: string; invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} invalid={invalid} className="pr-11" />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

export function StrengthMeter({ value }: { value: string }) {
  const s = strength(value);
  const labels = ["Too short", "Weak", "Fair", "Good", "Strong"];
  return (
    <div className="mt-2.5">
      <Progress value={value ? Math.max(s, 0.5) / 4 : 0} tone={s >= 3 ? "success" : "accent"} />
      <p className={cn("mt-1.5 text-[13px]", s >= 3 ? "text-success" : "text-muted")}>{value ? labels[s] : "Use 8 or more characters with a number and a symbol"}</p>
    </div>
  );
}
