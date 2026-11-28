import { ProviderGate } from "@/components/ProviderGate";

export const dynamic = "force-dynamic";

/**
 * Saved recipients.
 *
 * The previous implementation of this screen rendered fabricated balances and,
 * on the receive page, a published sample address presented as the customer's
 * own. Both are worse than an empty state, so the screen now reports the real
 * capability status until the provider connection and its data are wired.
 *
 * The previous UI is preserved unreferenced at src/components/legacy/RecipientsUi.tsx
 * for the rebuild against real services; it is not routed and renders nothing.
 */
export default function Page() {
  return <ProviderGate capability="address.validate" feature="Saved recipients" />;
}
