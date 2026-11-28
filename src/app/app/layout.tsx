import type { ReactNode } from "react";
import { UserShell } from "@/components/shell";

export default function Layout({ children }: { children: ReactNode }) {
  return <UserShell>{children}</UserShell>;
}
