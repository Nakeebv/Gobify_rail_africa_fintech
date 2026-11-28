"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthFrame } from "@/components/auth";
import { Button, Field, Input } from "@/components/ui";

export default function ForgotPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setSent(true);
    }, 700);
  };
  return (
    <AuthFrame
      title={sent ? "Check your inbox" : "Reset your password"}
      subtitle={sent ? `If ${email || "that address"} has an account, a reset link is on its way.` : "Enter your email and we will send a reset link."}
      footer={
        <Link href="/login" className="font-medium text-ink underline underline-offset-4">
          Back to log in
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-3">
          <Button variant="dark" size="lg" full href="/reset-password">
            Open the reset link (sandbox)
          </Button>
          <Button variant="secondary" size="lg" full onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </Field>
          <Button type="submit" variant="dark" size="lg" full loading={busy}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}
