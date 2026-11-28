import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isUuid } from "@/lib/ids";
import { ArrowLeft } from "lucide-react";
import { QR, WalletMark } from "@/components/marks";
import { Button, CopyButton, EmptyState, KV, Notice, PageHeader, Panel } from "@/components/ui";
import { getCurrentCustomer } from "@/lib/auth/session";
import { dec, toFixed } from "@/lib/decimal";
import { listWallets } from "@/modules/wallets/service";
import { listCustomerTransactions } from "@/modules/transactions/service";
import { CHAIN_LABELS, type EnabledChain } from "@/modules/wallets/chains";

export const dynamic = "force-dynamic";

/**
 * Single wallet.
 *
 * Scoped to the signed-in customer. If no address has been issued the page says
 * so — it never shows a placeholder address, which is how funds get lost.
 */
export default async function WalletDetail({ params }: { params: Promise<{ id: string }> }) {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

  const { id } = await params;
  if (!isUuid(id)) notFound();
  const wallets = await listWallets(customer.id);
  const wallet = wallets.find((w) => w.walletId === id);
  if (!wallet) notFound();

  const txs = await listCustomerTransactions(customer.id, 50);
  const related = txs.filter((t) => t.blockchainSlug === wallet.blockchainSlug);
  const label = CHAIN_LABELS[wallet.blockchainSlug as EnabledChain] ?? wallet.blockchainSlug;

  return (
    <>
      <PageHeader
        back={
          <Button variant="ghost" size="sm" href="/app/wallets" icon={<ArrowLeft size={16} />}>
            Wallets
          </Button>
        }
        title={
          <span className="flex items-center gap-4">
            <WalletMark sym={wallet.balances[0]?.assetSymbol ?? "USDT"} chain={wallet.blockchainSlug} size={44} />
            {label}
          </span>
        }
        actions={
          <>
            <Button href="/app/convert" variant="dark">Convert</Button>
            <Button href="/app/withdraw">Withdraw</Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <Panel>
            <p className="text-sm text-muted">Balances on {label}</p>
            {wallet.balances.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No asset account has been opened on this network yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-rule">
                {wallet.balances.map((b) => (
                  <li key={b.assetSymbol} className="flex items-center justify-between py-3">
                    <span className="font-medium">{b.assetSymbol}</span>
                    <span className="num font-display text-lg font-semibold">
                      {toFixed(dec(b.available), 2)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Activity" pad={false}>
            {related.length === 0 ? (
              <EmptyState title="No activity on this network" body="Deposits and withdrawals appear here." />
            ) : (
              <ul className="divide-y divide-rule">
                {related.map((t) => (
                  <li key={t.id}>
                    <Link href={`/app/transfers/${t.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-paper">
                      <span className="font-mono text-[13px]">{t.reference}</span>
                      <span className="num text-sm">{toFixed(dec(t.amount), 2)} {t.assetSymbol}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Deposit address">
            {wallet.address ? (
              <div className="flex flex-col items-center">
                <div className="rounded-xl bg-paper p-3">
                  <QR value={wallet.address} size={160} />
                </div>
                <p className="mt-4 break-all text-center font-mono text-[13px]">{wallet.address}</p>
                <CopyButton text={wallet.address} label="Copy address" className="mt-2" />
              </div>
            ) : (
              <Notice tone="warn" title="No address issued yet">
                Addresses are issued by our settlement provider. Until one exists, this wallet cannot
                receive funds. Use the wallets page to request one.
              </Notice>
            )}
          </Panel>
          <Panel title="Network">
            <KV
              rows={[
                { k: "Network", v: label },
                { k: "Status", v: wallet.status },
                { k: "Address", v: wallet.address ? "Issued" : "Not issued" },
              ]}
            />
          </Panel>
        </div>
      </div>
    </>
  );
}
