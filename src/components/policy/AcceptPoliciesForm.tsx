"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button, Checkbox, Notice } from "@/components/ui";
import { acceptPoliciesAction, type AcceptResult } from "@/modules/policies/actions";

export type PendingPolicy = {
  type: "aml" | "kyc";
  version: string;
  title: string;
  href: string;
};

const LABEL: Record<"aml" | "kyc", string> = {
  aml: "Globify Global AML/CFT/CPF Policy",
  kyc: "Globify Global KYC/CDD Policy",
};

/**
 * Two independent consents, unchecked by default.
 *
 * The version is rendered into a hidden field so a stale form is refused; the
 * server ignores it for the record and uses the registry's active version.
 */
export function AcceptPoliciesForm({ children: pending }: { children: PendingPolicy[] }) {
  const [state, formAction, isPending] = useActionState<AcceptResult | null, FormData>(acceptPoliciesAction, null);
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  const aml = pending.find((p) => p.type === "aml");
  const kyc = pending.find((p) => p.type === "kyc");
  const allAccepted = pending.every((p) => accepted[p.type]);

  return (
    <form action={formAction} className="space-y-6">
      {state && !state.ok && <Notice tone="error">{state.message}</Notice>}

      {pending.map((policy) => (
        <div key={policy.type} className="rounded-panel border border-rule bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold">{LABEL[policy.type]}</p>
              <p className="mt-1 text-[13px] text-muted">Version {policy.version}</p>
            </div>
            <Link
              href={policy.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Read the full policy
            </Link>
          </div>

          <div className="mt-4">
            <Checkbox
              checked={accepted[policy.type] ?? false}
              onChange={(v) => setAccepted((prev) => ({ ...prev, [policy.type]: v }))}
            >
              I have read and agree to the {LABEL[policy.type]} (Version {policy.version}).
            </Checkbox>
            {errors[`accept${policy.type === "aml" ? "Aml" : "Kyc"}`] && (
              <p className="mt-1.5 pl-7 text-[13px] text-error">
                {errors[`accept${policy.type === "aml" ? "Aml" : "Kyc"}`]}
              </p>
            )}
          </div>

          <input type="hidden" name={`accept${policy.type === "aml" ? "Aml" : "Kyc"}`} value={accepted[policy.type] ? "true" : "false"} />
          <input type="hidden" name={`policy${policy.type === "aml" ? "Aml" : "Kyc"}Version`} value={policy.version} />
        </div>
      ))}

      <Button type="submit" variant="dark" size="lg" full loading={isPending} disabled={!allAccepted}>
        Accept and continue
      </Button>

      <p className="text-center text-[12px] text-muted">
        Acceptance is recorded with the policy version, a content hash and a server timestamp.
      </p>
    </form>
  );
}
