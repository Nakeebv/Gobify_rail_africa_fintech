import Link from "next/link";
import { AuthFrame } from "@/components/auth";
import { Button, Notice } from "@/components/ui";

export const metadata = { title: "Reset your password" };

/**
 * Password reset requires an email provider, which is not configured.
 *
 * The previous build faked the send and then offered a button that jumped
 * straight to the reset form, which would let anyone reset any account. That
 * button is gone; this page is honest about the missing capability.
 */
export default function ForgotPage() {
  return (
    <AuthFrame
      title="Password reset is not enabled yet"
      subtitle="We are connecting transactional email. Until delivery is live, no reset link can be sent."
      footer={
        <Link href="/login" className="font-medium text-ink underline underline-offset-4">
          Back to log in
        </Link>
      }
    >
      <div className="space-y-4">
        <Notice tone="warn" title="Do not request a link">
          Any reset flow offered before email delivery exists would let anyone reset any account.
          That is why this screen does not accept an address.
        </Notice>
        <Button variant="dark" size="lg" full href="/login">
          Return to log in
        </Button>
      </div>
    </AuthFrame>
  );
}
