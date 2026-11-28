import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy/PolicyPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AML, CFT and CPF Policy",
  description:
    "Globify Global Anti-Money Laundering, Counter-Terrorist Financing and Counter-Proliferation Financing Policy (GLOB-COM-AML-001).",
};

export default function AmlPolicyPage() {
  return <PolicyPage type="aml" />;
}
