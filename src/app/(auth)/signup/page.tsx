"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame, PasswordInput, StrengthMeter, strength } from "@/components/auth";
import { Button, Checkbox, Field, Input } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", phone: "", pw: "", ref: "" });
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().split(" ").length < 2) er.name = "Enter your first and last name as on your ID.";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = "Enter a valid email address.";
    if (!/^(\+?234|0)[789][01]\d{8}$/.test(f.phone.replace(/\s/g, ""))) er.phone = "Use a Nigerian number, for example 0803 555 0142.";
    if (strength(f.pw) < 3) er.pw = "Password is too weak.";
    if (!agree) er.agree = "Accept the terms to continue.";
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setTimeout(() => router.push("/verify?flow=signup"), 700);
  };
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
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Full name" error={errs.name}>
          <Input value={f.name} onChange={(e) => set("name")(e.target.value)} autoComplete="name" placeholder="As it appears on your ID" invalid={!!errs.name} />
        </Field>
        <Field label="Email" error={errs.email}>
          <Input type="email" value={f.email} onChange={(e) => set("email")(e.target.value)} autoComplete="email" placeholder="you@example.com" invalid={!!errs.email} />
        </Field>
        <Field label="Phone number" error={errs.phone}>
          <Input type="tel" value={f.phone} onChange={(e) => set("phone")(e.target.value)} autoComplete="tel" placeholder="0803 555 0142" invalid={!!errs.phone} />
        </Field>
        <Field label="Password" error={errs.pw}>
          <PasswordInput value={f.pw} onChange={set("pw")} autoComplete="new-password" invalid={!!errs.pw} />
        </Field>
        <StrengthMeter value={f.pw} />
        <Field label="Referral code (optional)">
          <Input value={f.ref} onChange={(e) => set("ref")(e.target.value.toUpperCase())} placeholder="YANGA-XXXX" />
        </Field>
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
          {errs.agree && <p className="mt-1.5 text-[13px] text-error">{errs.agree}</p>}
        </div>
        <Button type="submit" variant="primary" size="lg" full loading={busy}>
          Create account
        </Button>
      </form>
    </AuthFrame>
  );
}
