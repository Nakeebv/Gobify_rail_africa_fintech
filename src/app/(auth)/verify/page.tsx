"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AuthFrame } from "@/components/auth";
import { Button, OtpInput, useToast } from "@/components/ui";

function Verify() {
  const router = useRouter();
  const flow = useSearchParams().get("flow") ?? "login";
  const toast = useToast();
  const [code, setCode] = useState("");
  const [left, setLeft] = useState(30);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const submit = () => {
    if (code.length < 6) return setErr("Enter the 6 digit code.");
    setErr("");
    setBusy(true);
    setTimeout(() => router.push(flow === "signup" ? "/onboarding" : "/app"), 700);
  };
  return (
    <AuthFrame title="Check your phone" subtitle="We sent a 6 digit code to 0803 *** 0142. Any 6 digits work in the sandbox.">
      <OtpInput value={code} onChange={setCode} autoFocus />
      {err && <p className="mt-2 text-[13px] text-error">{err}</p>}
      <Button variant="dark" size="lg" full className="mt-6" loading={busy} onClick={submit}>
        Verify and continue
      </Button>
      <p className="mt-5 text-sm text-muted">
        {left > 0 ? (
          <>Resend code in {left}s</>
        ) : (
          <button
            className="font-medium text-ink underline underline-offset-4"
            onClick={() => {
              setLeft(30);
              toast({ title: "New code sent", body: "Check your SMS inbox." });
            }}
          >
            Resend code
          </button>
        )}
      </p>
    </AuthFrame>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <Verify />
    </Suspense>
  );
}
