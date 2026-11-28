import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { UserShell } from "@/components/shell";
import { getCurrentCustomer } from "@/lib/auth/session";

export default async function Layout({ children }: { children: ReactNode }) {
  // Authoritative gate: middleware only checked that a cookie exists.
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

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
