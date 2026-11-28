"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AuthFrame, PasswordInput } from "@/components/auth";
import { Button, Field, Input, Notice } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { loginAction, type ActionState } from "@/lib/auth/actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<ActionState | null, FormData>(loginAction, null);
  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  // React resets a form after its action runs, which would wipe both fields on a
  // failed sign-in. Values are held in state so a rejected attempt keeps them.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <AuthFrame
      title="Welcome back"
      subtitle="Log in to your wallets and transactions."
      footer={
        <>
          New to {BRAND.name}?{" "}
          <Link href="/signup" className="font-medium text-ink underline underline-offset-4">
            Open an account
          </Link>
        </>
      }
    >
      <form action={formAction} className="space-y-5" noValidate>
        {state && !state.ok && !state.errors && <Notice tone="error">{state.message}</Notice>}

        <Field label="Email" error={errors.email}>
          <Input
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
            required
            invalid={Boolean(errors.email)}
          />
        </Field>

        <Field label="Password" error={errors.password ?? (state && !state.ok ? state.message : undefined)}>
          <PasswordInput name="password" value={password} onChange={setPassword} autoComplete="current-password" />
        </Field>

        <div className="flex items-center justify-end">
          <Link href="/forgot-password" className="text-sm font-medium text-ink-2 underline underline-offset-4 hover:text-ink">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="dark" size="lg" full loading={pending}>
          Log in
        </Button>
      </form>
    </AuthFrame>
  );
}
