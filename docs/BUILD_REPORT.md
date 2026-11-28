# Globify — Build Report

**Date:** 2026-11-28
**Branch:** `build/globify-platform`
**Tests:** 51 automated checks passing (22 domain · 13 financial invariants · 6 webhook HTTP · 10 browser)
**Build:** `next build` and `tsc --noEmit` clean

> **Status in one line:** the application and internal backend foundation are in place and
> running against a real database. Provider credentials and live financial operations are
> deliberately deferred. Several screens are still wired to fixtures and are listed in §9 —
> I am not claiming those are done.

---

## 1. Repository architecture

```
src/
  app/
    (auth)/             login, signup, verify, forgot/reset  (real auth, honest gaps)
    (marketing)/        landing, pricing, security, help, legal
    app/                customer app: overview, wallets, transfers, + gated screens
    admin/              20 console pages (still fixture-backed, see §9)
    api/health/         liveness + database readiness
    api/webhooks/blockradar/  signed webhook receiver
  components/
    ui.tsx              design system primitives (unchanged)
    marks.tsx           wordmark, asset/chain marks, QR
    shell.tsx           app + admin shells (now session-driven)
    dashboard/          small client islands
    wallet/             address-creation island
    legacy/             previous UI, unreferenced (see §10)
    ProviderGate.tsx    capability-aware "not available" state
  infrastructure/
    providers/blockradar/
      client.ts          transport (built, unused while disabled)
      adapter.ts         typed provider contract + DisabledProvider
      capabilities.ts    27-capability registry and config validation
      types.ts           request/response models, doc-sourced
      webhook-verification.ts  HMAC-SHA512, constant-time
  lib/
    auth/               password (scrypt), session, actions
    ledger/             double-entry posting, balances
    decimal.ts          BigInt fixed-point money
    webhooks/           business handlers
    brand.ts  validation.ts  format.ts  csv.ts
  modules/
    wallets/            service, actions (provider seam), chains
    transactions/       service, state machine
  db/
    schema.ts           42 tables
    index.ts            lazy pool
    seed.ts  load-env.ts
drizzle/                3 migrations
scripts/                7 verification scripts
docs/                   audit, capability map, this report
```

**Preserved as required:** the design system, typography, colour tokens, layout, navigation,
animations, spacing and responsive behaviour are unchanged. The only visual change is the brand
mark and the hero object (documented in the audit), plus honest states where fabricated data
used to be.

---

## 2. Database

**42 tables** across 3 additive migrations. No table was dropped or renamed.

| Group | Tables |
|---|---|
| Identity | `customers`, `user_profiles`, `sessions`, `authentication_tokens`, `staff`, `staff_sessions` |
| Wallets | `wallets`, `wallet_asset_accounts`, `deposit_addresses`, `master_wallets` |
| Catalogue | `blockchains`, `assets` |
| Money in | `deposits` |
| Money out | `withdrawals`, `fiat_payouts`, `virtual_accounts` |
| Conversion | `conversions`, `exchange_quotes`, `quotes` |
| Bank rails | `bank_accounts`, `bank_beneficiaries` |
| Ledger | `ledger_accounts`, `journal_entries`, `journal_lines`, `ledger_holds`, `transaction_fees` |
| Transactions | `transactions`, `transaction_events` |
| Compliance | `kyc_records`, `aml_screenings`, `compliance_checks`, `user_limits` |
| Provider | `provider_requests`, `provider_reconciliations`, `provider_breaks`, `webhook_events` |
| Ops | `notifications`, `audit_logs`, `admin_roles`, `admin_permissions`, `system_settings` |

**Naming note:** the specification names some tables differently (`users`/`users_profiles`,
`ledger_transactions`/`ledger_entries`, `ledger_accounts`/`ledger_entries`, `bank_beneficiaries`).
Existing names were kept to avoid a destructive rename of tested code; the mapping is:

| Spec name | Actual |
|---|---|
| `users` | `customers` |
| `ledger_transactions` | `journal_entries` |
| `ledger_entries` | `journal_lines` |
| `admin_users` | `staff` |
| `wallet_addresses` | `deposit_addresses` |

### Database-enforced invariants

| Constraint | Guarantees |
|---|---|
| `journal_lines_one_sided` | a line is a debit **xor** a credit |
| `journal_lines_non_negative` | no negative amounts |
| `transactions_amount_positive` | no zero or negative transaction |
| `journal_entries.source_key` unique | idempotent posting |
| `webhook_events.dedupe_key` unique | replay safety |
| `deposit_addresses (customer, chain)` unique | one address per chain |
| `wallet_asset_accounts (wallet, asset)` unique | one account per asset |

---

## 3. Ledger design

**Source of truth.** Balances are derived from `journal_lines`; no table stores a mutable balance.

**Accounts** are coded strings, e.g.:

```
assets:clearing:USDC:POLYGON
liabilities:customer:<uuid>:USDC:polygon
revenue:fees:payout
```

The chain is part of the liability code because USDT on Tron and USDT on Polygon are different
assets — collapsing them would make a balance unattributable to an address.

**Posting guarantees**

1. Debits must equal credits **per currency** before any write.
2. Entry and lines are inserted in one transaction.
3. Idempotent on `source_key`: a replay returns the existing entry and posts nothing.
4. A rejected journal is never stored (asserted in tests).

**Money representation.** `numeric(38,18)` in Postgres; `BigInt` fixed-point at scale 18 in
TypeScript. Division truncates explicitly; formatting rounds half away from zero. No `number`
touches an amount. A test proves `0.1 + 0.2` is exactly `0.3` through this path.

**A real bug this caught.** `balancesByCode` initially did `Number(row.debit)`, destroying
precision past ~15 significant digits. The 18-decimal round-trip test failed and the function was
rewritten to use exact decimal arithmetic.

**Holds.** `ledger_holds` reserves funds without posting. Available balance = ledger balance −
unreleased holds. Holds are deliberately absent from the ledger so a reservation cannot be
mistaken for money that moved.

---

## 4. Backend inventory

### API routes (HTTP)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | liveness + database readiness (503 when DB is down) |
| POST | `/api/webhooks/blockradar` | signed provider webhook receiver |

Everything else is a **server action**, invoked from the UI:

| Action | Module | Purpose |
|---|---|---|
| `registerAction` | auth | create customer, start session |
| `loginAction` | auth | verify password, start session |
| `logoutAction` | auth | revoke session, clear cookie |
| `staffLoginAction` | auth | console sign-in |
| `staffLogoutAction` | auth | console sign-out |
| `createWalletAddressAction` | wallets | **provider seam** — issues a deposit address |

### Domain services

| Module | Exports |
|---|---|
| `modules/wallets` | `ensureWallet`, `ensureWalletAsset`, `listWallets`, `balancesByAccountId`, `aggregateByAsset`, `hasSufficientBalance`, `availableAfterHolds`, `customerAssetCode` |
| `modules/transactions` | `createTransaction`, `transitionTransaction`, `listCustomerTransactions`, `getCustomerTransaction`, `listAllTransactions`, `transactionCounts`, `canTransition`, `generateReference` |
| `lib/ledger` | `ensureAccount`, `postJournal`, `accountBalance`, `balancesByCode` |
| `lib/auth` | `hashSecret`, `verifySecret`, session lifecycle, guards |
| `lib/webhooks` | `handleWebhook` (deposit crediting) |
| `infrastructure/providers/blockradar` | adapter, capability registry, types, verification |

---

## 5. Provider adapter

`BlockradarProvider` is the only surface services may call. No component imports the transport
client; no HTTP path appears outside the adapter.

**State today:** `getProvider()` returns `DisabledProvider`, which refuses every operation with a
`ProviderUnavailableError` naming the capability and the reason. This is the deliberate shape of a
deferred integration: the seam is complete, the calls are off.

**Capability registry** answers, for each of 27 capabilities, whether it is `ready`, `disabled`,
`requires_approval`, `not_configured` or `unsupported`. That single function drives both the
customer-facing gates and the admin view, so the product cannot promise something the provider
cannot do.

**Enabling the integration** is one line in `adapter.ts` (return an `HttpProvider` instead) plus
credentials, because every caller already speaks the interface.

Full detail: [`BLOCKRADAR_CAPABILITY_MAP.md`](./BLOCKRADAR_CAPABILITY_MAP.md).

---

## 6. Webhook architecture

```
POST /api/webhooks/blockradar
   │  read raw body (signature is over the bytes, not the parsed object)
   ├─ parse → malformed? 400
   ├─ verify HMAC-SHA512 across every configured key, constant time
   │     └─ fail → store as evidence, return 401, never process
   ├─ claim delivery by unique dedupe key
   │     └─ already claimed → 200 { duplicate: true }, no handler
   ├─ run handler (idempotent, keyed on provider transaction id)
   ├─ record processedAt / error
   └─ always 200 once stored  (non-200 triggers ~2h35m of retries)
```

**Why 200 on handler failure:** the delivery is durably stored and the row is the work queue.
Returning 500 would cause a retry storm while the underlying bug is being fixed.

**Deposit crediting rules.** A deposit credits only when all hold:

- `confirmed === true`
- `status === "SUCCESS"`
- `amlScreening.status === "success"` (or absent)
- the receiving address maps to a known customer

Anything else is stored and left pending. Verified by test: unconfirmed and sanctioned deposits are
recorded but never credit.

---

## 7. Security

| Control | Implementation |
|---|---|
| Password hashing | scrypt (N=16384, r=8, p=1), per-hash salt, parameters stored with the digest |
| Session tokens | 32 random bytes; only SHA-256 stored; httpOnly, sameSite=lax, secure in production |
| Session revocation | row update, so "log out other devices" works |
| Login enumeration | dummy-hash comparison when the account is absent |
| Route protection | middleware does an optimistic cookie check; **the authoritative gate is a DB join in the protected layouts** |
| Forged cookie | redirected — assert-tested, not assumed |
| Customer isolation | transaction and wallet queries filter on `customerId`; a guessed URL 404s |
| Provider secrets | server-only modules; `server-only` marker on secret-bearing files; nothing in the client bundle |
| Webhook authenticity | HMAC-SHA512, constant-time compare, all keys tried |
| Replay/duplicates | unique dedupe key claimed before processing |
| Audit trail | `audit_logs` on registration, staff sign-in, address creation, transaction transitions |
| Error responses | no stack traces or provider bodies returned to clients |
| Reset tokens | reset without a token is refused — the previous build was an account-takeover form |

**Not yet implemented:** rate limiting, CSRF tokens (server actions are origin-checked by Next, but
a dedicated token layer is not built), TOTP enrolment, and account lockout. These are listed as
production blockers in §11.

---

## 8. Customer functionality

| Screen | State |
|---|---|
| Overview `/app` | **Real.** Balances from the ledger, transactions from the table, honest empty states, provider status panel |
| Wallets `/app/wallets` | **Real.** Ledger balances, real address state, working address-creation seam |
| Wallet detail `/app/wallets/[id]` | **Real.** Scoped to the customer, no placeholder address |
| Transfers `/app/transfers` | **Real.** Table with reference, type, network, status, amount |
| Transfer detail `/app/transfers/[id]` | **Real.** Full status history, customer-scoped |
| Receive `/app/receive` | **Gated.** Reports the real capability status; the previous sample-address screen is gone |
| Convert `/app/convert` | **Gated.** Awaiting swap capability |
| Withdraw `/app/withdraw` | **Gated.** Awaiting withdrawal capability |
| Recipients `/app/recipients` | **Gated.** Awaiting address validation |
| Verification `/app/kyc` | Fixture-backed (no KYC provider) |
| Settings `/app/settings` | Partly real (session, logout, devices pending); password change not wired |
| Notifications | Fixture-backed |
| Support | Fixture-backed |
| Cards / USD account | **Parked and labelled Soon** — no provider support |

---

## 9. Admin functionality

All 20 console routes are behind real staff authentication and RBAC-ready sessions, but the data
on them is still the audit-time fixtures. Nothing in the console writes to the database yet.

**This is the largest remaining gap** and is Phase 9 work. Specifically still fixture-backed:
overview, users, wallets, deposits, withdrawals, payouts, conversions, ledger, KYC, compliance,
limits, webhooks, providers, reconciliation, audit, roles, settings.

What *is* real in the console: authentication, session, logout, and the layout gate.

---

## 10. Deleted or replaced functionality

| Removed | Reason |
|---|---|
| `/verify` OTP acceptance | accepted any six digits and reported success |
| `/reset-password` form | set a password with no token — account takeover |
| `/forgot-password` "open reset link" button | bypassed the entire reset flow |
| Plug-on-a-cable hero | previous brand's metaphor |
| Fabricated wallet addresses (`0x` + `Date.now()`) | produced addresses the customer does not control |
| Four money screens | rendered fabricated balances; preserved unreferenced in `src/components/legacy/` |

Nothing was deleted without a record; git history retains every version.

---

## 11. Test report

| Suite | Checks | Covers |
|---|---|---|
| `scripts/verify-core.ts` | 13 | unbalanced journals rejected, cross-currency rejection, idempotent replay, DB constraints, signature accept/reject/tamper/missing, dedupe keys |
| `scripts/verify-webhook.ts` | 6 | unsigned → 401, signed credits once, replay no double credit, tamper refused, unconfirmed and sanctioned not credited |
| `scripts/verify-domain.ts` | 22 | decimal exactness, division by zero, precision limits, rounding, state machine legal/illegal, cross-customer isolation, capability statuses, provider refusal, wallet idempotency, 18-decimal round trip |
| `scripts/smoke-auth.mjs` | 10 | real browser: redirect, wrong password, login, RBAC boundary, logout, staff login, branding, zero console errors |
| `scripts/check-links.mjs` | 13 | every app route returns 200 |

**Failure paths exercised:** duplicate delivery, tampered body, missing signature, unconfirmed
deposit, sanctioned deposit, invalid state transition, insufficient/invalid input, division by zero,
cross-customer read, provider disabled.

**Not covered:** email delivery, SMS, KYC provider, and every provider operation (no credentials).

---

## 12. Build and deployment

```bash
cp .env.example .env.local          # fill DATABASE_URL, SESSION_SECRET
npm install
npx drizzle-kit migrate             # 3 migrations, additive
npx tsx src/db/seed.ts              # prints review credentials

npm run dev                         # http://localhost:3000
npm run build
npm run typecheck

# verification
npx tsx scripts/verify-core.ts
npx tsx scripts/verify-webhook.ts   # server must be running
npx tsx scripts/verify-domain.ts
node scripts/smoke-auth.mjs         # Chrome required
node scripts/check-links.mjs
```

**Requirements:** Node 20+, Postgres 14+, Chrome for the browser suite.
**Schema target:** ES2022 (BigInt for money).

---

## 13. Awaiting provider credentials or approval

| Item | Needs |
|---|---|
| Any deposit address | `BLOCKRADAR_API_KEY_*` + `BLOCKRADAR_WALLET_ID_*` + `BLOCKRADAR_MODE=sandbox` |
| Catalogue sync (assets, networks, rates) | same |
| Crypto withdrawals | same, plus `withdrawal.*` capability |
| Conversions | same, plus `swap.*` |
| **NGN payouts** | KYB approval per corridor, then `BLOCKRADAR_FIAT_CORRIDOR_APPROVED=true` |
| **NGN deposits** | KYB **plus** support-requested virtual-account activation |
| AML screening | credentials (no approval documented) |
| Mainnet | KYB, signed agreement, live keys |
| KYC (BVN/NIN) | a separate identity provider — Blockradar does not verify Nigerian identity |
| Email delivery | any transactional email provider |
| SMS | any SMS provider |

---

## 14. Production blockers

1. **Admin console is not wired to the database.** Phase 9.
2. **No rate limiting or account lockout.** A brute-force defence is required before exposure.
3. **No CSRF token layer.** Server actions rely on Next's origin checks alone.
4. **No TOTP enrolment**, so "two-step required" copy is not yet enforced.
5. **KYC is fixture-backed.** Tier gates are displayed but not enforced server-side.
6. **Catalogue is not synced.** `data.ts` still holds a hardcoded asset/network list that must be
   replaced by the `assets`/`blockchains` tables before launch.
7. **No background job runner.** Webhook processing is synchronous; retries are rows, not a queue.
8. **Reconciliation is schema-only.** No run has been implemented.
9. **Not production-tested against the provider.** No claim of readiness is made.

---

## 15. What I would do next, in order

1. **Catalogue sync** — pull `GET /v1/assets` and `/v1/blockchains` into the tables; delete the
   hardcoded lists. This unblocks every remaining money screen.
2. **Deposits end-to-end** — address issue → webhook → credit → visible balance, against sandbox.
3. **Withdrawals and conversions** — validate, quote, hold, submit, settle.
4. **NGN payout** — the single atomic corridor flow, replacing the two-step convert-then-withdraw
   model.
5. **Admin console on real data** — the largest block of remaining work.
6. **Security hardening** — rate limits, lockout, TOTP, CSRF.
7. **Reconciliation** — daily run comparing ledger to provider balances.
