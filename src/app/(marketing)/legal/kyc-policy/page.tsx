import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy/PolicyPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "KYC and Customer Due Diligence Policy",
  description:
    "Globify Global Know Your Customer and Customer Due Diligence Policy (GLOB-COM-KYC-001).",
};

export default function KycPolicyPage() {
  return <PolicyPage type="kyc" />;
}
