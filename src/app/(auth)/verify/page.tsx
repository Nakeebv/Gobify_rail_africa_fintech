import Link from "next/link";
import { AuthFrame } from "@/components/auth";
import { Button, Notice } from "@/components/ui";

export const metadata = { title: "Verify your phone" };

/**
 * Phone verification is not implemented.
 *
 * The previous build accepted any six digits and then redirected into the app,
 * which is worse than no verification: it reports a check that never happened.
 * Until an SMS provider is connected, this page states that plainly instead of
 * simulating success.
 */
export default function VerifyPage() {
  return (
    <AuthFrame
      title="Phone verification is not enabled yet"
      subtitle="We are connecting an SMS provider. Your account is created, but the phone check will appear here once delivery is live."
      footer={
        <Link href="/login" className="font-medium text-ink underline underline-offset-4">
          Back to log in
        </Link>
      }
    >
      <div className="space-y-4">
        <Notice tone="warn" title="No code has been sent">
          This build does not send SMS. Nothing is being verified on this screen, so it does not
          accept a code.
        </Notice>
        <Button variant="dark" size="lg" full href="/app">
          Continue without phone verification
        </Button>
        <p className="text-[13px] text-muted">
          Accounts without a verified phone number stay on Tier 0 limits and cannot withdraw.
        </p>
      </div>
    </AuthFrame>
  );
}
