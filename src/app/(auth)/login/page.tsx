"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame, PasswordInput } from "@/components/auth";
import { Button, Checkbox, Field, Input } from "@/components/ui";
import { BRAND } from "@/lib/brand";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(`adaeze@sandbox.${BRAND.domain}`);
  const [pw, setPw] = useState("Sandbox#2026");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Enter a valid email address.");
    if (pw.length < 6) return setErr("Password must be at least 6 characters.");
    setErr("");
    setBusy(true);
    setTimeout(() => router.push("/verify?flow=login"), 700);
  };
  return (
    <AuthFrame
      title="Welcome back"
      subtitle="Log in to your wallets, cards and USD account."
      footer={
        <>
          New to {BRAND.name}?{" "}
          <Link href="/signup" className="font-medium text-ink underline underline-offset-4">
            Open an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Field label="Password" error={err}>
          <PasswordInput value={pw} onChange={setPw} invalid={!!err} />
        </Field>
        <div className="flex items-center justify-between">
          <Checkbox checked={remember} onChange={setRemember}>
            Keep me signed in on this device
          </Checkbox>
          <Link href="/forgot-password" className="shrink-0 text-sm font-medium text-ink-2 underline underline-offset-4 hover:text-ink">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" variant="dark" size="lg" full loading={busy}>
          Log in
        </Button>
      </form>
    </AuthFrame>
  );
}
