"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AuthFrame, PasswordInput, StrengthMeter } from "@/components/auth";
import { Button, Checkbox, Field, Input, Notice } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { registerAction, type ActionState } from "@/lib/auth/actions";

export default function SignupPage() {
  const [state, formAction, pending] = useActionState<ActionState | null, FormData>(registerAction, null);
  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  // React resets a form after its action runs. Every field is held in state so a
  // validation error does not throw away what the user already typed.
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "" });
  const [agree, setAgree] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <AuthFrame
      title="Open your account"
      subtitle="Two minutes now. Verification comes next."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-ink underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      <form action={formAction} className="space-y-4" noValidate>
        {state && !state.ok && !state.errors && <Notice tone="error">{state.message}</Notice>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" error={errors.firstName}>
            <Input
              name="firstName"
              value={form.firstName}
              onChange={(e) => set("firstName")(e.target.value)}
              autoComplete="given-name"
              placeholder="Adaeze"
              invalid={Boolean(errors.firstName)}
              required
            />
          </Field>
          <Field label="Last name" error={errors.lastName}>
            <Input
              name="lastName"
              value={form.lastName}
              onChange={(e) => set("lastName")(e.target.value)}
              autoComplete="family-name"
              placeholder="Okonkwo"
              invalid={Boolean(errors.lastName)}
              required
            />
          </Field>
        </div>

        <Field label="Email" error={errors.email}>
          <Input
            type="email"
            name="email"
            value={form.email}
            onChange={(e) => set("email")(e.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
            invalid={Boolean(errors.email)}
            required
          />
        </Field>

        <Field label="Phone number" error={errors.phone}>
          <Input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={(e) => set("phone")(e.target.value)}
            autoComplete="tel"
            placeholder="0803 555 0142"
            invalid={Boolean(errors.phone)}
            required
          />
        </Field>

        <Field label="Password" error={errors.password}>
          <PasswordInput
            name="password"
            value={form.password}
            onChange={set("password")}
            autoComplete="new-password"
            invalid={Boolean(errors.password)}
          />
        </Field>
        <StrengthMeter value={form.password} />

        <div>
          <Checkbox checked={agree} onChange={setAgree}>
            I agree to the{" "}
            <Link href="/legal/terms" className="font-medium text-ink underline underline-offset-4">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/legal/privacy" className="font-medium text-ink underline underline-offset-4">
              Privacy policy
            </Link>
            .
          </Checkbox>
          <input type="hidden" name="acceptedTerms" value={agree ? "true" : "false"} />
        </div>

        <Button type="submit" variant="primary" size="lg" full loading={pending} disabled={!agree}>
          Create account
        </Button>

        <p className="text-center text-[13px] text-muted">
          Your legal name must match your ID. You can complete verification after signing up.
        </p>
      </form>
    </AuthFrame>
  );
}
