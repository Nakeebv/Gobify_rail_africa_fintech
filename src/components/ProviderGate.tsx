import Link from "next/link";
import { Badge, Button, Notice, Panel } from "@/components/ui";
import { capabilityReport, readProviderConfig, type CapabilityId } from "@/infrastructure/providers/blockradar";

const STATUS_COPY: Record<string, { tone: "warn" | "info" | "error"; label: string; body: string }> = {
  disabled: {
    tone: "warn",
    label: "Switched off",
    body: "The provider connection is built but disabled in this environment. No request can be sent, so this screen shows no figures rather than sample ones.",
  },
  requires_approval: {
    tone: "warn",
    label: "Awaiting approval",
    body: "This corridor needs approval from the settlement provider before it can be used. It cannot be granted from inside Globify.",
  },
  not_configured: {
    tone: "warn",
    label: "No credentials",
    body: "No provider credentials are present for any network, so no operation can be attempted.",
  },
  unsupported: {
    tone: "error",
    label: "Not supported",
    body: "The provider does not offer this capability. It is not a matter of configuration.",
  },
};

/**
 * Renders a capability-aware "not available" state.
 *
 * Any screen that would otherwise show invented financial data is wrapped in
 * this, so the product states what is true instead of what would look complete.
 */
export function ProviderGate({ capability, feature }: { capability: CapabilityId; feature: string }) {
  const config = readProviderConfig();
  const report = capabilityReport(config);
  const entry = report.find((r) => r.id === capability);
  const status = entry?.status ?? "unsupported";
  const copy = STATUS_COPY[status] ?? STATUS_COPY.unsupported;

  return (
    <div className="space-y-6">
      <Panel title={`${feature} is not available yet`} action={<Badge tone={copy.tone}>{copy.label}</Badge>}>
        <p className="text-[15px] text-ink-2">{copy.body}</p>
        <div className="mt-5">
          <Notice tone={copy.tone} title="No funds can move from this screen">
            {status === "requires_approval"
              ? "Nothing here is a temporary error: the provider must approve this corridor for the business."
              : "Once the integration phase is complete and credentials are in place, this screen becomes live with no further changes to the product."}
          </Notice>
        </div>
        <dl className="mt-5 divide-y divide-rule text-sm">
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">Capability</dt>
            <dd className="font-medium">{entry?.label ?? capability}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">Documented endpoint</dt>
            <dd className="break-all text-right font-mono text-[12.5px]">{entry?.endpoint ?? "none"}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">Environment</dt>
            <dd className="font-medium capitalize">{config.environment}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">Networks with credentials</dt>
            <dd className="font-medium">{config.chainsWithCredentials.length || "none"}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="dark" href="/app">Back to overview</Button>
          <Button href="/app/wallets">View wallets</Button>
          <Link href="/help" className="self-center text-sm font-medium text-ink-2 underline underline-offset-4">
            Ask support
          </Link>
        </div>
      </Panel>
    </div>
  );
}
