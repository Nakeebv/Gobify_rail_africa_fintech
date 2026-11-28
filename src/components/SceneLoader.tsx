"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { Logo } from "@/components/marks";

class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Placeholder() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <Logo size={56} />
    </div>
  );
}

const Scene = dynamic(() => import("@/components/Scene3D"), { ssr: false, loading: () => <Placeholder /> });

/** Client wrapper so any page can drop the three.js object in. Falls back to the wordmark if WebGL is unavailable. */
export function Scene3DView({ variant = "hero", className }: { variant?: "hero" | "coins"; className?: string }) {
  return (
    <div className={className} aria-hidden>
      <Boundary fallback={<Placeholder />}>
        <Scene variant={variant} />
      </Boundary>
    </div>
  );
}
