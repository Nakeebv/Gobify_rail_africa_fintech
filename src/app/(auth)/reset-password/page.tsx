"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame, PasswordInput, StrengthMeter, strength } from "@/components/auth";
import { Button, Field, useToast } from "@/components/ui";

export default function ResetPage() {
  const router = useRouter();
  const toast = useToast();
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [err, setErr] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (strength(pw) < 3) return setErr("Choose a stronger password.");
    if (pw !== again) return setErr("The two passwords do not match.");
    toast({ title: "Password updated", body: "Log in with your new password." });
    router.push("/login");
  };
  return (
    <AuthFrame title="Choose a new password" subtitle="You will be logged out of every other device.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="New password">
          <PasswordInput value={pw} onChange={setPw} autoComplete="new-password" />
        </Field>
        <StrengthMeter value={pw} />
        <Field label="Repeat password" error={err}>
          <PasswordInput value={again} onChange={setAgain} autoComplete="new-password" invalid={!!err} />
        </Field>
        <Button type="submit" variant="dark" size="lg" full>
          Update password
        </Button>
      </form>
    </AuthFrame>
  );
}
