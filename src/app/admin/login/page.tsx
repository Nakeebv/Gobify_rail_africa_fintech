"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { PasswordInput } from "@/components/auth";
import { Logo } from "@/components/marks";
import { Button, Field, Input, Notice } from "@/components/ui";
import { staffLoginAction, type ActionState } from "@/lib/auth/actions";

export default function AdminLogin() {
  const [state, formAction, pending] = useActionState<ActionState | null, FormData>(staffLoginAction, null);
  const errors = state && !state.ok ? (state.errors ?? {}) : {};
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="flex min-h-screen items-center justify-center bg-forest px-5 py-10">
      <div className="rule-grid pointer-events-none fixed inset-0 opacity-[0.07]" aria-hidden />
      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 flex justify-center">
          <Logo tone="paper" size={32} />
        </div>
        <div className="rounded-[22px] bg-surface p-8 shadow-pop">
          <h1 className="text-[28px] font-semibold leading-tight">Team sign in</h1>
          <p className="mt-1.5 text-sm text-muted">
            Admin console for operations, compliance and support. Access is role based.
          </p>

          <form action={formAction} className="mt-7 space-y-5" noValidate>
            {state && !state.ok && !state.errors && <Notice tone="error">{state.message}</Notice>}

            <Field label="Work email" error={errors.email}>
              <Input type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required invalid={Boolean(errors.email)} />
            </Field>

            <Field label="Password" error={errors.password ?? (state && !state.ok ? state.message : undefined)}>
              <PasswordInput name="password" value={password} onChange={setPassword} autoComplete="current-password" />
            </Field>

            <Button type="submit" variant="dark" size="lg" full loading={pending}>
              Sign in
            </Button>
          </form>

          <p className="mt-5 text-[13px] text-muted">
            Two-step verification is required once an authenticator is enrolled on your account.
          </p>
        </div>
        <p className="mt-6 text-center text-sm text-on-forest-muted">
          Not on the team?{" "}
          <Link href="/login" className="text-on-forest underline underline-offset-4">
            Customer log in
          </Link>
        </p>
      </div>
    </div>
  );
}
