import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/shell";
import { getCurrentStaff } from "@/lib/auth/session";

export default async function Layout({ children }: { children: ReactNode }) {
  // Authoritative gate for every console page.
  const member = await getCurrentStaff();
  if (!member) redirect("/admin/login");

  return <AdminShell>{children}</AdminShell>;
}
