"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AuthFrame, PasswordInput, StrengthMeter } from "@/components/auth";
import { Button, Checkbox, Field, Input, Notice } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { registerAction, type ActionState } from "@/lib/auth/actions";

export type PolicySummary = {
  id: string;
  policyCode: string;
  title: string;
  version: string;
  href: string;
};

type SignupProps = { aml: PolicySummary; kyc: PolicySummary };

export function SignupForm({ aml, kyc }: SignupProps) {
  const [state, formAction, pending] = useActionState<ActionState | null, FormData>(registerAction, null);
  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  // React resets a form after its action runs. Every field is held in state so a
  // validation error does not throw away what the user already typed.
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "" });
  const [agree, setAgree] = useState(false);
  // Two independent consents, unchecked by default. They are not bundled with
  // the terms checkbox and neither can preselect the other.
  const [acceptAml, setAcceptAml] = useState(false);
  const [acceptKyc, setAcceptKyc] = useState(false);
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

        <div className="space-y-3 rounded-ctl border border-rule bg-paper-2/60 p-4">
          <p className="text-[13px] font-medium text-ink">Compliance policies</p>

          <div>
            <Checkbox checked={acceptAml} onChange={setAcceptAml}>
              I have read and agree to the Globify Global{" "}
              <Link href="/legal/aml-policy" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline underline-offset-4">
                AML/CFT/CPF Policy
              </Link>{" "}
              (Version {aml.version}).
            </Checkbox>
            {errors.acceptAml && <p className="mt-1.5 pl-7 text-[13px] text-error">{errors.acceptAml}</p>}
          </div>

          <div>
            <Checkbox checked={acceptKyc} onChange={setAcceptKyc}>
              I have read and agree to the Globify Global{" "}
              <Link href="/legal/kyc-policy" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline underline-offset-4">
                KYC/CDD Policy
              </Link>{" "}
              (Version {kyc.version}).
            </Checkbox>
            {errors.acceptKyc && <p className="mt-1.5 pl-7 text-[13px] text-error">{errors.acceptKyc}</p>}
          </div>

          <input type="hidden" name="acceptAml" value={acceptAml ? "true" : "false"} />
          <input type="hidden" name="acceptKyc" value={acceptKyc ? "true" : "false"} />
          {/* Rendered version, so a stale form is refused rather than recorded. */}
          <input type="hidden" name="policyAmlVersion" value={aml.version} />
          <input type="hidden" name="policyKycVersion" value={kyc.version} />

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

          <p className="text-[12px] leading-relaxed text-muted">
            Accepting these policies does not grant a licence or regulatory approval, and does not
            guarantee that any particular service will be available.
          </p>
        </div>

        <Button type="submit" variant="primary" size="lg" full loading={pending} disabled={!agree || !acceptAml || !acceptKyc}>
          Create account
        </Button>

        <p className="text-center text-[13px] text-muted">
          Your legal name must match your ID. You can complete verification after signing up.
        </p>
      </form>
    </AuthFrame>
  );
}
