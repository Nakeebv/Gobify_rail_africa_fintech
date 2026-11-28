import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/shell";
import { getCurrentStaff } from "@/lib/auth/session";
import { readProviderConfig } from "@/infrastructure/providers/blockradar";

export default async function Layout({ children }: { children: ReactNode }) {
  // Authoritative gate for every console page.
  const member = await getCurrentStaff();
  if (!member) redirect("/admin/login");

  const provider = readProviderConfig();
  const providerMode =
    provider.mode === "live" ? "live" : provider.mode === "sandbox" ? "sandbox" : "disabled";

  return (
    <AdminShell providerMode={providerMode} environment={provider.environment}>
      {children}
    </AdminShell>
  );
}
