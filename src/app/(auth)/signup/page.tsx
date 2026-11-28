import { redirect } from "next/navigation";
import { SignupForm, type PolicySummary } from "@/components/auth/SignupForm";
import { getActivePolicies } from "@/modules/policies/service";

export const dynamic = "force-dynamic";

/**
 * Registration.
 *
 * The page resolves the active policy versions on the server and passes them to
 * the form, so the text a customer agrees to is always a published document.
 * If either policy is not published, registration is not offered at all rather
 * than silently accepting nothing.
 */
export default async function SignupPage() {
  const { aml, kyc } = await getActivePolicies();

  if (!aml || !kyc) {
    return (
      <div className="w-full max-w-[420px]">
        <h1 className="text-[34px] font-semibold leading-tight">Registration is unavailable</h1>
        <p className="mt-2 text-[15px] text-muted">
          The compliance policies that must be accepted before opening an account are not currently
          published. Please try again later or contact support.
        </p>
      </div>
    );
  }

  const toSummary = (policy: typeof aml, href: string): PolicySummary => ({
    id: policy.id,
    policyCode: policy.policyCode,
    title: policy.title,
    version: policy.version,
    href,
  });

  return <SignupForm aml={toSummary(aml, "/legal/aml-policy")} kyc={toSummary(kyc, "/legal/kyc-policy")} />;
}
