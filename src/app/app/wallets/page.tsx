import Link from "next/link";
import { redirect } from "next/navigation";
import { CopyButton, EmptyState, PageHeader, Panel } from "@/components/ui";
import { WalletMark } from "@/components/marks";
import { CreateAddressButton } from "@/components/wallet/CreateAddressButton";
import { getCurrentCustomer } from "@/lib/auth/session";
import { dec, toFixed } from "@/lib/decimal";
import { listWallets } from "@/modules/wallets/service";
import { ENABLED_CHAINS } from "@/modules/wallets/chains";

export const dynamic = "force-dynamic";

/**
 * Wallets list. Balances come from the ledger; an address is shown only when the
 * provider has issued one.
 */
export default async function WalletsPage() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

  const wallets = await listWallets(customer.id);
  const missing = ENABLED_CHAINS.filter(
    (chain) => !wallets.some((w) => w.blockchainSlug === chain && w.address),
  );

  return (
    <>
      <PageHeader
        title="Wallets"
        description="One wallet per network. Each address is issued by our settlement provider and belongs to you alone."
      />

      <div className="space-y-6">
        <Panel title="Your wallets" description={`${wallets.length} network${wallets.length === 1 ? "" : "s"}`} pad={false}>
          {wallets.length === 0 ? (
            <EmptyState
              title="No wallets yet"
              body="A wallet exists per network. None has been created for your account so far."
            />
          ) : (
            <ul className="divide-y divide-rule">
              {wallets.map((w) => {
                const balance = w.balances[0];
                return (
                  <li key={w.walletId} className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <WalletMark sym={balance?.assetSymbol ?? "USDT"} chain={w.blockchainSlug} size={42} />
                    <Link href={`/app/wallets/${w.walletId}`} className="min-w-[180px] flex-1">
                      <p className="font-medium capitalize hover:underline">
                        {w.blockchainSlug.replace(/-/g, " ")}
                      </p>
                      <p className="truncate font-mono text-[13px] text-muted">
                        {w.address ?? "No address issued"}
                      </p>
                    </Link>
                    <div className="text-right">
                      <p className="num font-display text-xl font-semibold">
                        {balance ? toFixed(dec(balance.available), 2) : "0.00"}
                        <span className="ml-1 text-[13px] font-normal text-muted">
                          {balance?.assetSymbol ?? ""}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {w.address && <CopyButton text={w.address} label="Copy address" />}
                      <Link href={`/app/wallets/${w.walletId}`}>
                        <span className="text-sm font-medium text-ink-2 underline underline-offset-4">Open</span>
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {missing.length > 0 && (
          <Panel
            title="Add a network"
            description="An address can only be created when the provider connection is live."
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {missing.map((chain) => (
                <CreateAddressButton key={chain} chain={chain} existing={false} />
              ))}
            </div>
          </Panel>
        )}

        <p className="text-[13px] text-muted">
          Balances are held in the internal ledger. A deposit is credited only after the required
          network confirmations and a compliance check.
        </p>
      </div>
    </>
  );
}
