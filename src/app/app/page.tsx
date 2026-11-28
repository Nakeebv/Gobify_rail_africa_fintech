import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, ShieldCheck } from "lucide-react";
import { WalletMark } from "@/components/marks";
import { Badge, Button, EmptyState, Notice, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { getCurrentCustomer } from "@/lib/auth/session";
import { dec, toFixed } from "@/lib/decimal";
import { aggregateByAsset, listWallets } from "@/modules/wallets/service";
import { listCustomerTransactions } from "@/modules/transactions/service";
import { capabilityStatus, readProviderConfig } from "@/infrastructure/providers/blockradar";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * Customer overview.
 *
 * Every figure is derived from the ledger. When a customer has no funded wallet
 * the page says so instead of showing a sample balance — a plausible number is
 * worse than an empty state.
 */
export default async function Dashboard() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login");

  const [wallets, recent] = await Promise.all([
    listWallets(customer.id),
    listCustomerTransactions(customer.id, 6),
  ]);

  const totals = aggregateByAsset(wallets);
  const assetsHeld = Object.entries(totals).filter(([, v]) => dec(v).units > 0n);
  const funded = assetsHeld.length > 0;

  // No cross-asset total: summing USDT and USDC units would imply a rate we do
  // not have. The headline shows the largest single holding instead.
  const primary = assetsHeld.sort((a, b) => (dec(b[1]).units > dec(a[1]).units ? 1 : -1))[0];
  const providerConfig = readProviderConfig();
  const depositStatus = capabilityStatus("address.create", providerConfig);
  const providerConnected = depositStatus === "ready";

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${customer.firstName}`}
        description={funded ? "Your balances, straight from the ledger." : "Your account is ready. Fund a wallet to get started."}
        actions={
          <Badge tone={customer.kyc === "verified" ? "success" : "warn"}>
            {customer.kyc === "verified" ? `Tier ${customer.tier}` : "Verification pending"}
          </Badge>
        }
      />

      {!providerConnected && (
        <Notice
          tone="warn"
          title="Deposits open when the provider connection is enabled"
          action={<Button size="sm" href="/app/receive">What is needed</Button>}
        >
          Wallet addresses are issued by our settlement provider. No address has been issued yet, so
          nothing can be received into this account today.
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel className="overflow-hidden" pad={false}>
          <div className="bg-forest p-6 text-on-forest sm:p-8">
            <p className="text-sm text-on-forest-muted">Total balance</p>
            <p className="num mt-2 font-display text-[clamp(2.25rem,4.6vw,3.5rem)] font-semibold leading-none">
              {primary ? toFixed(dec(primary[1]), 2) : "0.00"}
              <span className="ml-2 text-[0.4em] font-medium text-on-forest-muted">
                {primary ? primary[0] : ""}
              </span>
            </p>
            <p className="mt-3 text-sm text-on-forest-muted">
              {funded
                ? assetsHeld.length > 1
                  ? `Largest holding shown. You hold ${assetsHeld.length} assets across ${wallets.length} wallets.`
                  : "Held across your wallets. Naira payouts are converted at payout time."
                : "No deposits yet. Balances appear here once funds are credited."}
            </p>
            <div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { href: "/app/receive", label: "Receive", icon: ArrowDownToLine },
                { href: "/app/convert", label: "Convert", icon: ArrowLeftRight },
                { href: "/app/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
                { href: "/app/kyc", label: "Verify", icon: ShieldCheck },
              ].map((a) => (
                <Link
                  key={a.href}
                  href={a.href}
                  className="flex items-center gap-2.5 rounded-ctl bg-forest-2 px-3.5 py-3 text-sm font-medium transition-colors hover:bg-forest-3"
                >
                  <a.icon size={18} className="text-accent" />
                  {a.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="grid gap-px bg-rule sm:grid-cols-3">
            {funded ? (
              assetsHeld.slice(0, 3).map(([asset, amount]) => (
                <div key={asset} className="bg-surface p-5">
                  <p className="text-[13px] text-muted">{asset} balance</p>
                  <p className="num mt-1.5 font-display text-[22px] font-semibold leading-none">
                    {toFixed(dec(amount), 2)}
                  </p>
                </div>
              ))
            ) : (
              <div className="bg-surface p-5 sm:col-span-3">
                <p className="text-[13px] text-muted">Balances</p>
                <p className="mt-1.5 text-[15px]">
                  Nothing funded yet.{" "}
                  <Link href="/app/receive" className="font-medium text-ink underline underline-offset-4">
                    How to receive
                  </Link>
                </p>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Wallets" description={`${wallets.length} network${wallets.length === 1 ? "" : "s"}`} pad={false}>
          {wallets.length === 0 ? (
            <EmptyState
              title="No wallets yet"
              body="A wallet is created per network. They appear once addresses are issued."
              action={<Button href="/app/wallets">Open wallets</Button>}
            />
          ) : (
            <ul className="divide-y divide-rule">
              {wallets.map((w) => {
                const balance = w.balances[0];
                return (
                  <li key={w.walletId}>
                    <Link
                      href={`/app/wallets/${w.walletId}`}
                      className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-paper"
                    >
                      <WalletMark sym={balance?.assetSymbol ?? "USDT"} chain={w.blockchainSlug} size={34} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium capitalize">{w.blockchainSlug.replace(/-/g, " ")}</p>
                        <p className="truncate text-[13px] text-muted">
                          {w.address ? `${w.address.slice(0, 10)}…${w.address.slice(-6)}` : "Address pending"}
                        </p>
                      </div>
                      <p className="num text-sm font-medium">
                        {balance ? toFixed(dec(balance.available), 2) : "0.00"}
                        <span className="ml-1 text-[13px] font-normal text-muted">{balance?.assetSymbol}</span>
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title="Recent activity"
        action={<Button size="sm" href="/app/transfers">View all</Button>}
        pad={false}
      >
        {recent.length === 0 ? (
          <EmptyState
            title="No transactions yet"
            body="Deposits, withdrawals and conversions will appear here with their full status history."
            action={<Button href="/app/receive">Receive funds</Button>}
          />
        ) : (
          <ul className="divide-y divide-rule">
            {recent.map((tx) => (
              <li key={tx.id}>
                <Link
                  href={`/app/transfers/${tx.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-paper"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium capitalize">{tx.type}</p>
                    <p className="truncate text-[13px] text-muted">
                      <span className="font-mono">{tx.reference}</span> · {dateTime(tx.createdAt.toISOString())}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="num text-sm font-medium">
                      {toFixed(dec(tx.amount), 2)} {tx.assetSymbol}
                    </p>
                    <StatusBadge status={tx.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid gap-6 sm:grid-cols-2">
        <Panel title="Verification" description={customer.kyc === "verified" ? "Identity confirmed" : "Required before limits open"}>
          <p className="text-sm text-ink-2">
            {customer.kyc === "verified"
              ? `You are on Tier ${customer.tier}. Higher tiers raise daily and monthly limits.`
              : "Submit your identity document to unlock withdrawals and higher limits."}
          </p>
          <Button className="mt-4" variant="dark" href="/app/kyc">
            {customer.kyc === "verified" ? "View limits" : "Start verification"}
          </Button>
        </Panel>
        <Panel title="Provider status" description="Settlement and address issuing">
          <div className="flex items-center gap-3">
            <Badge tone={providerConnected ? "success" : "warn"}>
              {providerConnected ? "Connected" : depositStatus.replace(/_/g, " ")}
            </Badge>
            <span className="text-[13px] text-muted">{providerConfig.environment}</span>
          </div>
          <p className="mt-3 text-[13px] text-muted">
            {providerConnected
              ? "Deposits, withdrawals and payouts are available."
              : "The connection is built but switched off in this environment. Nothing can move until credentials and approval are in place."}
          </p>
        </Panel>
      </div>
    </div>
  );
}
