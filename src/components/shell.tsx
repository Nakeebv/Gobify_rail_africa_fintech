"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Bell,
  BookOpenCheck,
  CreditCard,
  FileClock,
  Gauge,
  Landmark,
  LifeBuoy,
  ListOrdered,
  LogOut,
  Menu,
  Network,
  Scale,
  Scroll,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Wallet,
  Webhook,
  X,
  Banknote,
  KeyRound,
  UserCog,
  UserRound,
  Zap,
  Plug,
  Home,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Avatar, Badge, Button, Modal, Notice, Popover, cn, useToast } from "@/components/ui";
import { Logo } from "@/components/marks";
import { NOTIFS, KYC_CASES, BREAKS } from "@/lib/data";
import { ngn, relTime } from "@/lib/format";
import { BRAND } from "@/lib/brand";
import { logoutAction, staffLogoutAction } from "@/lib/auth/actions";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: string; exact?: boolean; soon?: boolean };
type NavGroup = { title?: string; items: NavItem[] };

const USER_NAV: NavGroup[] = [
  { items: [{ href: "/app", label: "Overview", icon: Home, exact: true }] },
  {
    title: "Money",
    items: [
      { href: "/app/wallets", label: "Wallets", icon: Wallet },
      { href: "/app/receive", label: "Receive", icon: ArrowDownToLine },
      { href: "/app/convert", label: "Convert", icon: ArrowLeftRight },
      { href: "/app/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
      { href: "/app/transfers", label: "Transfers", icon: ListOrdered },
      { href: "/app/recipients", label: "Recipients", icon: Users },
    ],
  },
  {
    title: "Spend",
    items: [
      { href: "/app/cards", label: "Cards", icon: CreditCard, soon: true },
      { href: "/app/usd-account", label: "USD account", icon: Landmark, soon: true },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/app/kyc", label: "Verification", icon: ShieldCheck },
      { href: "/app/settings", label: "Settings", icon: Settings },
      { href: "/app/support", label: "Support", icon: LifeBuoy },
    ],
  },
];

const ADMIN_NAV: NavGroup[] = [
  { items: [{ href: "/admin", label: "Overview", icon: Gauge, exact: true }] },
  {
    title: "Operations",
    items: [
      { href: "/admin/transfers", label: "Transfers", icon: ArrowLeftRight },
      { href: "/admin/payouts", label: "Naira payouts", icon: Banknote },
      { href: "/admin/reconciliation", label: "Reconciliation", icon: Scale, badge: String(BREAKS.filter((b) => b.status === "open" || b.status === "escalated").length) },
      { href: "/admin/ledger", label: "Ledger", icon: BookOpenCheck },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/kyc", label: "KYC review", icon: UserRound, badge: String(KYC_CASES.filter((k) => k.status === "pending" || k.status === "review").length) },
      { href: "/admin/compliance", label: "Compliance", icon: ShieldAlert },
    ],
  },
  {
    title: "Infrastructure",
    items: [
      { href: "/admin/wallets", label: "Master wallets", icon: KeyRound },
      { href: "/admin/cards", label: "Cards program", icon: CreditCard },
      { href: "/admin/providers", label: "Providers", icon: Network },
      { href: "/admin/webhooks", label: "Webhooks", icon: Webhook },
    ],
  },
  {
    title: "Configuration",
    items: [
      { href: "/admin/rates", label: "Rates and limits", icon: SlidersHorizontal },
      { href: "/admin/team", label: "Team and roles", icon: UserCog },
      { href: "/admin/audit", label: "Audit log", icon: FileClock },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

function isActive(path: string, it: NavItem) {
  return it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");
}

function SideNav({ groups, dark, onNavigate }: { groups: NavGroup[]; dark?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="thin-scroll flex-1 space-y-5 overflow-y-auto px-3 pb-6" aria-label="Main">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.title && <p className={cn("mb-1.5 px-3 text-[13px]", dark ? "text-on-forest-muted" : "text-muted")}>{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const active = isActive(path, it);
              const Icon = it.icon;
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-ctl px-3 py-2 text-[14px] font-medium transition-colors",
                      dark ? (active ? "text-on-forest" : "text-on-forest-muted hover:text-on-forest") : active ? "text-ink" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {active && <motion.span layoutId={dark ? "nav-admin" : "nav-user"} className={cn("absolute inset-0 rounded-ctl", dark ? "bg-forest-2" : "bg-paper-3")} transition={{ type: "spring", stiffness: 500, damping: 42 }} />}
                    {!active && <span className={cn("absolute inset-0 rounded-ctl opacity-0 transition-opacity hover:opacity-100", dark ? "bg-forest-2/50" : "bg-paper-2")} />}
                    <Icon size={18} className="relative" />
                    <span className="relative flex-1">{it.label}</span>
                    {it.soon && (
                      <span className="relative rounded-full border border-rule px-1.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                        Soon
                      </span>
                    )}
                    {it.badge && it.badge !== "0" && <span className="relative rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-ink">{it.badge}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function CommandPalette({ open, onClose, groups }: { open: boolean; onClose: () => void; groups: NavGroup[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const items = useMemo(() => groups.flatMap((g) => g.items).filter((i) => i.label.toLowerCase().includes(q.toLowerCase())), [groups, q]);
  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
    }
  }, [open]);
  const go = (href: string) => {
    onClose();
    router.push(href);
  };
  return (
    <Modal open={open} onClose={onClose} title="Jump to" size="sm">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setIdx((i) => Math.min(i + 1, items.length - 1));
            if (e.key === "ArrowUp") setIdx((i) => Math.max(i - 1, 0));
            if (e.key === "Enter" && items[idx]) go(items[idx].href);
          }}
          placeholder="Type a page name"
          aria-label="Search pages"
          className="h-11 w-full rounded-ctl border border-rule bg-surface pl-9 pr-3 text-[15px] focus:border-ink focus:outline-none"
        />
      </div>
      <ul className="mt-3 max-h-72 space-y-0.5 overflow-y-auto">
        {items.map((i, n) => (
          <li key={i.href}>
            <button onClick={() => go(i.href)} onMouseEnter={() => setIdx(n)} className={cn("flex w-full items-center gap-3 rounded-ctl px-3 py-2.5 text-left text-sm", n === idx ? "bg-paper-2" : "")}>
              <i.icon size={16} className="text-muted" />
              {i.label}
            </button>
          </li>
        ))}
        {!items.length && <li className="px-3 py-6 text-center text-sm text-muted">No page matches that.</li>}
      </ul>
    </Modal>
  );
}

function useHotkey(cb: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        cb();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [cb]);
}

function Bells() {
  const [items, setItems] = useState(NOTIFS);
  const unread = items.filter((n) => n.unread).length;
  return (
    <Popover
      width={360}
      trigger={({ toggle }) => (
        <button onClick={toggle} aria-label={`Notifications, ${unread} unread`} className="relative rounded-full p-2.5 text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink">
          <Bell size={19} />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-ink">{unread}</span>}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-rule px-4 py-3">
            <p className="font-display font-semibold">Notifications</p>
            <button className="text-[13px] font-medium text-ink-2 hover:text-ink" onClick={() => setItems((p) => p.map((n) => ({ ...n, unread: false })))}>
              Mark all read
            </button>
          </div>
          <ul className="max-h-80 divide-y divide-rule overflow-y-auto">
            {items.slice(0, 5).map((n) => (
              <li key={n.id} className="flex gap-3 px-4 py-3">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.unread ? "bg-accent" : "bg-transparent")} />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="mt-0.5 text-[13px] text-muted">{n.body}</p>
                  <p className="mt-1 text-xs text-muted">{relTime(n.at)}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/app/notifications" onClick={close} className="block border-t border-rule px-4 py-3 text-center text-sm font-medium text-ink-2 hover:bg-paper">
            See all notifications
          </Link>
        </div>
      )}
    </Popover>
  );
}

/* ------------------------------------------------------------ user shell */
export type ShellCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  tier: number;
};

export function UserShell({ children, customer }: { children: ReactNode; customer: ShellCustomer }) {
  const displayName = `${customer.firstName} ${customer.lastName}`.trim();
  const initialsSource = displayName;
  const [mobile, setMobile] = useState(false);
  const [cmd, setCmd] = useState(false);
  const path = usePathname();
  useHotkey(() => setCmd((o) => !o));
  useEffect(() => setMobile(false), [path]);
  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-rule bg-paper lg:flex">
        <div className="px-6 pb-6 pt-6">
          <Link href="/app" aria-label={`${BRAND.name} home`}>
            <Logo />
          </Link>
        </div>
        <SideNav groups={USER_NAV} />
        <div className="border-t border-rule p-3">
          <Link href="/app/kyc" className="flex items-center justify-between rounded-ctl px-3 py-2.5 text-sm hover:bg-paper-2">
            <span className="text-ink-2">Verification</span>
            <Badge tone={customer.tier > 0 ? "success" : "neutral"}>Tier {customer.tier}</Badge>
          </Link>
        </div>
      </aside>

      <AnimatePresence>
        {mobile && (
          <div className="fixed inset-0 z-[350] lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-y-0 left-0 flex w-72 flex-col bg-paper pt-5">
              <div className="mb-5 flex items-center justify-between px-6">
                <Logo />
                <button onClick={() => setMobile(false)} aria-label="Close menu" className="rounded-full p-2 hover:bg-paper-2">
                  <X size={18} />
                </button>
              </div>
              <SideNav groups={USER_NAV} onNavigate={() => setMobile(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="min-w-0">
        <header className="sticky top-0 z-[250] flex h-16 items-center gap-3 border-b border-rule bg-paper px-4 sm:px-8">
          <button onClick={() => setMobile(true)} aria-label="Open menu" className="rounded-full p-2 hover:bg-paper-2 lg:hidden">
            <Menu size={20} />
          </button>
          <button onClick={() => setCmd(true)} className="flex h-10 min-w-0 max-w-sm flex-1 items-center gap-2.5 rounded-ctl border border-rule bg-surface px-3 text-left text-sm text-muted transition-colors hover:border-paper-3">
            <Search size={16} />
            <span className="flex-1 truncate">Jump to a page</span>
            <kbd className="hidden rounded border border-rule bg-paper px-1.5 text-xs sm:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
            <Link href="/app/convert" className="hidden items-center gap-2 rounded-full border border-rule bg-surface px-3.5 py-1.5 text-[13px] transition-colors hover:bg-paper-2 md:flex">
              <span className="text-muted">Rates</span>
              <span className="font-medium">Live with provider</span>
            </Link>
            <Bells />
            <Popover
              width={260}
              trigger={({ toggle }) => (
                <button onClick={toggle} aria-label="Account menu" className="rounded-full p-0.5 ring-offset-2 ring-offset-paper transition-shadow hover:ring-2 hover:ring-rule">
                  <Avatar name={initialsSource} size={36} tone="accent" />
                </button>
              )}
            >
              {(close) => (
                <div>
                  <div className="border-b border-rule px-4 py-3.5">
                    <p className="font-display font-semibold">{displayName}</p>
                    <p className="truncate text-[13px] text-muted">{customer.email}</p>
                  </div>
                  <ul className="p-1.5 text-sm">
                    {[
                      { href: "/app/settings", label: "Settings", icon: Settings },
                      { href: "/app/kyc", label: "Verification", icon: ShieldCheck },
                      { href: "/app/support", label: "Support", icon: LifeBuoy },
                    ].map((m) => (
                      <li key={m.href}>
                        <Link href={m.href} onClick={close} className="flex items-center gap-3 rounded-ctl px-3 py-2 hover:bg-paper-2">
                          <m.icon size={16} className="text-muted" />
                          {m.label}
                        </Link>
                      </li>
                    ))}
                    <li className="mt-1 border-t border-rule pt-1">
                      <form action={logoutAction}>
                        <button
                          type="submit"
                          className="flex w-full items-center gap-3 rounded-ctl px-3 py-2 text-left text-error hover:bg-error-soft"
                        >
                          <LogOut size={16} />
                          Log out
                        </button>
                      </form>
                    </li>
                  </ul>
                </div>
              )}
            </Popover>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
      <CommandPalette open={cmd} onClose={() => setCmd(false)} groups={USER_NAV} />
    </div>
  );
}

/* ----------------------------------------------------------- admin shell */
export function AdminShell({ children }: { children: ReactNode }) {
  const [mobile, setMobile] = useState(false);
  const [cmd, setCmd] = useState(false);
  const [env, setEnv] = useState<"test" | "live">("test");
  const [envModal, setEnvModal] = useState(false);
  const path = usePathname();
  const toast = useToast();
  useHotkey(() => setCmd((o) => !o));
  useEffect(() => setMobile(false), [path]);

  const side = (onNav?: () => void) => (
    <>
      <div className="flex items-center justify-between px-6 pb-5 pt-6">
        <Link href="/admin" aria-label="Admin home" className="flex items-center gap-2">
          <Logo tone="paper" />
        </Link>
      </div>
      <p className="mx-6 mb-4 inline-flex w-fit items-center gap-1.5 rounded-md bg-forest-2 px-2 py-1 text-[12px] text-on-forest-muted">
        <Plug size={12} /> Admin console
      </p>
      <SideNav groups={ADMIN_NAV} dark onNavigate={onNav} />
      <div className="border-t border-forest-3/50 p-4 text-[13px] text-on-forest-muted">
        <p>Sandbox data. No real money moves.</p>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[268px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-forest text-on-forest lg:flex">{side()}</aside>
      <AnimatePresence>
        {mobile && (
          <div className="fixed inset-0 z-[350] lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-y-0 left-0 flex w-72 flex-col bg-forest text-on-forest">
              {side(() => setMobile(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="min-w-0">
        <header className="sticky top-0 z-[250] flex h-16 items-center gap-3 border-b border-rule bg-paper px-4 sm:px-8">
          <button onClick={() => setMobile(true)} aria-label="Open menu" className="rounded-full p-2 hover:bg-paper-2 lg:hidden">
            <Menu size={20} />
          </button>
          <button onClick={() => setCmd(true)} className="flex h-10 min-w-0 max-w-sm flex-1 items-center gap-2.5 rounded-ctl border border-rule bg-surface px-3 text-left text-sm text-muted hover:border-paper-3">
            <Search size={16} />
            <span className="flex-1 truncate">Jump to a page</span>
            <kbd className="hidden rounded border border-rule bg-paper px-1.5 text-xs sm:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setEnvModal(true)}
              className={cn("flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors", env === "test" ? "bg-warn-soft text-warn hover:opacity-90" : "bg-success-soft text-success hover:opacity-90")}
            >
              <Zap size={14} />
              {env === "test" ? "Test mode" : "Live mode"}
            </button>
            <Link href="/admin/compliance" aria-label="Open alerts" className="relative rounded-full p-2.5 text-ink-2 hover:bg-paper-2">
              <ShieldAlert size={19} />
              <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-error text-[10px] font-bold text-paper">2</span>
            </Link>
            <Popover
              width={250}
              trigger={({ toggle }) => (
                <button onClick={toggle} aria-label="Admin menu" className="rounded-full p-0.5 hover:ring-2 hover:ring-rule">
                  <Avatar name="Kemi Adebayo" size={36} />
                </button>
              )}
            >
              {(close) => (
                <div>
                  <div className="border-b border-rule px-4 py-3.5">
                    <p className="font-display font-semibold">Kemi Adebayo</p>
                    <p className="text-[13px] text-muted">Operations</p>
                  </div>
                  <ul className="p-1.5 text-sm">
                    <li>
                      <Link href="/admin/team" onClick={close} className="flex items-center gap-3 rounded-ctl px-3 py-2 hover:bg-paper-2">
                        <UserCog size={16} className="text-muted" />
                        Team and roles
                      </Link>
                    </li>
                    <li>
                      <Link href="/admin/settings" onClick={close} className="flex items-center gap-3 rounded-ctl px-3 py-2 hover:bg-paper-2">
                        <Settings size={16} className="text-muted" />
                        Settings
                      </Link>
                    </li>
                    <li className="mt-1 border-t border-rule pt-1">
                      <form action={staffLogoutAction}>
                        <button
                          type="submit"
                          className="flex w-full items-center gap-3 rounded-ctl px-3 py-2 text-left text-error hover:bg-error-soft"
                        >
                          <LogOut size={16} />
                          Log out
                        </button>
                      </form>
                    </li>
                  </ul>
                </div>
              )}
            </Popover>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-8 sm:py-10">
          {env === "test" && (
            <div className="mb-6">
              <Notice tone="warn" title="You are on test mode (testnet)." action={<Button size="sm" onClick={() => setEnvModal(true)}>Switch to live</Button>}>
                Switch to live mode (mainnet) once the vendor checklist is complete.
              </Notice>
            </div>
          )}
          {children}
        </main>
      </div>
      <CommandPalette open={cmd} onClose={() => setCmd(false)} groups={ADMIN_NAV} />
      <Modal
        open={envModal}
        onClose={() => setEnvModal(false)}
        title={env === "test" ? "Switch to live mode?" : "Switch back to test mode?"}
        description={env === "test" ? "Live mode uses mainnet wallets and moves real money." : "Test mode uses testnets. No real funds move."}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEnvModal(false)}>
              Cancel
            </Button>
            <Button
              variant="dark"
              onClick={() => {
                const next = env === "test" ? "live" : "test";
                setEnv(next);
                setEnvModal(false);
                toast({ title: `Now on ${next} mode`, tone: "info" });
              }}
            >
              {env === "test" ? "Switch to live" : "Switch to test"}
            </Button>
          </>
        }
      >
        {env === "test" ? (
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-2">
            <li>Five vendor checklist items are still open, including key custody and gas billing.</li>
            <li>Use a separate live API key and verify webhook signatures.</li>
            <li>Create live master wallets only after the key recovery process is confirmed.</li>
          </ul>
        ) : (
          <p className="text-sm text-ink-2">Pending live transfers stay in the live ledger. You can switch back at any time.</p>
        )}
      </Modal>
    </div>
  );
}
