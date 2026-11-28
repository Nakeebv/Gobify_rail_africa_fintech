"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordInput } from "@/components/auth";
import { Logo } from "@/components/marks";
import { Button, Field, Input, OtpInput } from "@/components/ui";

export default function AdminLogin() {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1>(0);
  const [email, setEmail] = useState("kemi@yangaplug.com");
  const [pw, setPw] = useState("Operations#2026");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const go = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      if (step === 0) setStep(1);
      else router.push("/admin");
    }, 700);
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-forest px-5 py-10">
      <div className="rule-grid pointer-events-none fixed inset-0 opacity-[0.07]" aria-hidden />
      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 flex justify-center">
          <Logo tone="paper" size={32} />
        </div>
        <div className="rounded-[22px] bg-surface p-8 shadow-pop">
          <h1 className="text-[28px] font-semibold leading-tight">{step === 0 ? "Team sign in" : "Enter your code"}</h1>
          <p className="mt-1.5 text-sm text-muted">{step === 0 ? "Admin console for operations, compliance and support." : "Open your authenticator app and type the 6 digit code. Any 6 digits work in the sandbox."}</p>
          <form
            className="mt-7 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (step === 1 && code.length < 6) return;
              go();
            }}
          >
            {step === 0 ? (
              <>
                <Field label="Work email">
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </Field>
                <Field label="Password">
                  <PasswordInput value={pw} onChange={setPw} />
                </Field>
              </>
            ) : (
              <OtpInput value={code} onChange={setCode} autoFocus />
            )}
            <Button type="submit" variant="dark" size="lg" full loading={busy} disabled={step === 1 && code.length < 6}>
              {step === 0 ? "Continue" : "Sign in"}
            </Button>
          </form>
          {step === 1 && (
            <button onClick={() => setStep(0)} className="mt-4 text-sm font-medium text-ink-2 underline underline-offset-4">
              Use a different account
            </button>
          )}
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
