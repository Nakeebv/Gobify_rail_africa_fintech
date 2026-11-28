import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/marks";
import { Scene3DView } from "@/components/SceneLoader";
import { BRAND } from "@/lib/brand";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <Link href="/" aria-label={`${BRAND.name} home`} className="w-fit">
          <Logo size={30} />
        </Link>
        <div className="flex flex-1 items-center justify-center py-12">{children}</div>
        <p className="text-[13px] text-muted">Sandbox build. No real money moves.</p>
      </div>
      <aside className="relative hidden overflow-hidden bg-forest lg:block">
        <div className="rule-grid absolute inset-0 opacity-[0.08]" aria-hidden />
        <Scene3DView variant="coins" className="absolute inset-x-0 top-[8%] h-[62%]" />
        <div className="absolute inset-x-12 bottom-14 text-on-forest">
          <p className="max-w-sm font-display text-3xl font-semibold leading-tight">Every deposit has a name on it, and every naira is accounted for.</p>
        </div>
      </aside>
    </div>
  );
}
