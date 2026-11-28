import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { UserShell } from "@/components/shell";
import { getCurrentCustomer } from "@/lib/auth/session";
import { acceptanceStatus } from "@/modules/policies/service";

export default async function Layout({ children }: { children: ReactNode }) {
  // Authoritative gate: middleware only checked that a cookie exists.
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

  // Regulatory gate: no financial capability until the current policies are
  // accepted. Reading policies and logging out happen outside this layout.
  const policies = await acceptanceStatus(customer.id);
  if (!policies.satisfied) redirect("/accept-policies");

  return (
    <UserShell
      customer={{
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        tier: customer.tier,
      }}
    >
      {children}
    </UserShell>
  );
}
