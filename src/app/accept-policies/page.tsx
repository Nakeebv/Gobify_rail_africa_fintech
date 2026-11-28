import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/marks";
import { AcceptPoliciesForm } from "@/components/policy/AcceptPoliciesForm";
import { getCurrentCustomer } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { acceptanceStatus } from "@/modules/policies/service";

export const dynamic = "force-dynamic";

export const metadata = { title: "Accept updated policies" };

/**
 * Blocking acceptance screen for customers with an outstanding requirement.
 *
 * Deliberately outside /app so the gate there can redirect here without looping.
 * The customer may read both policies and log out; every financial capability
 * stays closed until acceptance is recorded.
 */
export default async function AcceptPoliciesPage() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

  const status = await acceptanceStatus(customer.id);
  if (status.satisfied) redirect("/app");

  const pending = [status.aml, status.kyc]
    .filter((s) => s.policy && !s.accepted)
    .map((s) => ({
      type: s.policy!.type,
      version: s.policy!.version,
      title: s.policy!.title,
      href: s.policy!.type === "aml" ? "/legal/aml-policy" : "/legal/kyc-policy",
    }));

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-rule">
        <div className="wrap flex h-[72px] items-center justify-between">
          <Link href="/" aria-label="Globify home">
            <Logo />
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="text-sm font-medium text-ink-2 underline underline-offset-4">
              Log out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-14">
        <p className="text-[13px] font-medium uppercase tracking-wide text-muted">Action required</p>
        <h1 className="mt-2 text-[32px] font-semibold leading-tight">
          Please review and accept our updated policies
        </h1>
        <p className="mt-3 text-[15px] text-ink-2">
          Hello {customer.firstName}. Before you can continue using Globify, you need to accept the
          compliance policies below. You can read both in full first, and you can log out at any
          time.
        </p>

        <div className="mt-8">
          <AcceptPoliciesForm>{pending}</AcceptPoliciesForm>
        </div>

        <p className="mt-8 text-[13px] leading-relaxed text-muted">
          Accounts that have not accepted the current policies cannot move funds, convert or
          withdraw. Acceptance records the version and a content hash, so the exact text agreed to
          can be produced later.
        </p>
      </main>
    </div>
  );
}
