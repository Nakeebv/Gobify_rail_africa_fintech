import Link from "next/link";
import { AuthFrame } from "@/components/auth";
import { Button, Notice } from "@/components/ui";

export const metadata = { title: "Choose a new password" };

/**
 * A reset form without a single-use token is an account-takeover form.
 *
 * The previous version accepted any new password here with no token, so anyone
 * who reached the URL could set a password on an account they did not own. This
 * page now requires a token and refuses without one; tokens will be issued by
 * the reset flow once email delivery exists.
 */
export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <AuthFrame
        title="This reset link is not valid"
        subtitle="A reset link must carry a single-use token. Nothing can be changed on this screen."
        footer={
          <Link href="/login" className="font-medium text-ink underline underline-offset-4">
            Back to log in
          </Link>
        }
      >
        <div className="space-y-4">
          <Notice tone="error" title="No token present">
            Password changes without a verified token are refused, because otherwise anyone holding
            this URL could change an account they do not own.
          </Notice>
          <Button variant="dark" size="lg" full href="/login">
            Return to log in
          </Button>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title="Password reset is not enabled yet"
      subtitle="Transactional email is not connected, so no tokens have been issued."
      footer={
        <Link href="/login" className="font-medium text-ink underline underline-offset-4">
          Back to log in
        </Link>
      }
    >
      <Notice tone="warn" title="Token verification is not implemented">
        Do not accept a token until the issuing side exists and the token can be verified and
        consumed atomically.
      </Notice>
    </AuthFrame>
  );
}
