# Globify — Build Status

**Last updated:** 2026-11-28
**Phase:** 2 of 5 (foundation) — foundation complete, product modules not started
**Tests:** 13 invariant + 6 HTTP webhook + 10 browser checks, all passing

---

## What now exists

### Runnable project

| Item | Before | Now |
|---|---|---|
| `node_modules` | absent | installed (447 packages) |
| Lockfile | none | `package-lock.json` committed |
| Git | none | initialised, 6 commits, baseline first |
| `.env.example` | none | documents every variable |
| `next build` | untested | green |
| `tsc --noEmit` | untested | green |
| Tests | none | 3 suites |

Credentials for local review are printed by `npx tsx src/db/seed.ts`.

### Database — 17 tables, migrated

`customers`, `sessions`, `staff`, `staff_sessions`, `blockchains`, `assets`,
`master_wallets`, `deposit_addresses`, `ledger_accounts`, `journal_entries`,
`journal_lines`, `transactions`, `transaction_events`, `webhook_events`,
`recipients`, `quotes`, `audit_logs`.

Money is `numeric` and surfaced as strings. No table stores a mutable balance.

**Invariants enforced by Postgres, not just by code:**

- `journal_lines_one_sided` — a line is a debit *xor* a credit
- `journal_lines_non_negative`
- `transactions_amount_positive`
- unique `journal_entries.source_key` — idempotency
- unique `webhook_events.dedupe_key` — replay safety
- unique `(customer, chain)` on `deposit_addresses`

### Authentication — real

Registration, login, logout, console sign-in. scrypt hashing with per-hash salt.
Session tokens are stored only as SHA-256; the raw token is an httpOnly cookie.
Login compares against a dummy hash when the account is absent so response time
does not leak which emails exist.

Middleware does an optimistic cookie check. **The authoritative gate is a DB
join in the protected layouts** — a forged cookie is redirected, and that is
assert-tested rather than assumed.

Three fake flows were removed rather than left in place:

| Was | Now |
|---|---|
| `/verify` accepted any 6 digits | states SMS is not connected and refuses a code |
| `/forgot-password` offered a direct jump to reset | states email is not connected |
| `/reset-password` set a password with no token | requires a token; refuses without one |

### Blockradar client

Server-only, per-chain keys from env, only documented endpoints. Rejects any
path that is not `/v1` or `/v2`. 20 s timeout, 3 attempts with exponential
backoff and jitter on 429/5xx only — 4xx is our bug and is not retried. A
missing key surfaces as configuration state, not a crash.

### Webhooks

HMAC-SHA512 over the raw body, constant-time compare, trying each configured
wallet key. The delivery is claimed by a unique dedupe key **before** any
handler runs, so a replay cannot post twice. Always 200 once stored, because a
non-200 makes Blockradar retry for ~2h 35m. Unsigned deliveries are stored as
evidence and never processed.

### Ledger

Balanced-per-currency assertion before any write; idempotent on `sourceKey`;
entry and lines in one transaction. Verified behaviour:

- unsigned deposit → 401, balance unchanged
- signed deposit → credited exactly once
- identical replay → duplicate, balance unchanged
- tampered body → 401, balance unchanged
- unconfirmed deposit → stored, not credited
- sanctioned deposit → stored, not credited

### Brand

Globify wordmark (a G whose crossbar is the accent spark, legible at 16 px),
favicon, metadata, OG. `src/lib/brand.ts` is the single source of truth — name,
company, domain, emails, reference prefix (`GLB-`). Zero occurrences of the old
name remain.

Hero rebuilt: the plug-on-a-cable (the old "plug in" metaphor) is deleted and
replaced with a glass globe, one accent orbit and three asset coins.

### Scope honesty

Cards and the USD account have no Blockradar backing and are out of scope per
spec §13. They are no longer sold in navigation. Both sections stayed on the
landing page but are labelled **Planned** and drained of colour; both in-app
routes carry a warning banner and the sidebar marks them **Soon**. A new
"Supported assets" section states the real matrix, including that Tron and BNB
Smart Chain cannot pay out to a bank yet.

---

## What is still simulated — unchanged from the audit

Everything below still reads from `src/lib/data.ts`. **No customer sees a real
balance yet, and the app says so in its copy but not yet in its layout.**

| Area | State |
|---|---|
| `/app` dashboard | static balances, hardcoded "Tuesday 14 July" |
| `/app/wallets`, `/app/receive` | static addresses; the fabricated-address and sample-address bugs remain |
| `/app/convert`, `/app/withdraw` | local state only |
| `/app/transfers`, `/app/recipients` | static |
| `/admin/*` (20 pages) | static; now behind real staff auth |

This is deliberate sequencing, not an oversight: the flows are being rebuilt on
top of the ledger in Phase 3, and replacing the data one page at a time before
the ledger is wired would mean building the same page twice.

---

## Next: Phase 3

Ordered so each step is verifiable before the next depends on it.

1. **Catalogue sync** — pull `GET /v1/assets` and `/v1/blockchains` into the
   `assets`/`blockchains` tables; replace `CHAINS`, `SUPPORTED_ASSETS` and
   `ALL_NETWORKS` in `data.ts` with a server-side read. Add a `sync` script and
   a `/admin/providers` action that reports real sync time.
2. **Wallet provisioning** — create a real deposit address per customer per
   chain via `POST /v1/wallets/{id}/addresses`, with `metadata.customerId`.
   Removes the fabricated-address bug and the sample-address fallback.
3. **Receive** — real address, real QR (`qrcode` is installed), pending vs
   confirmed from the ledger, driven by `deposit.*` webhooks already handled.
4. **Unified transactions** — `/app/transfers` and both detail pages read the
   `transactions` table.
5. **Send** — `GET /v1/addresses/validate` → `POST .../withdraw/network-fee` →
   PIN → `POST .../withdraw` → `withdraw.*`. Fixes the EVM cross-network bug.
6. **NGN off-ramp** — one flow: assets → rates session → payment methods →
   requirements → resolve → quote → execute → `offramp.*`. Replaces the
   two-step convert-then-withdraw model that Blockradar does not have.
7. **Recipients, then swap.**

## Blocked on you

| # | Decision | Blocks |
|---|---|---|
| 1 | NGN corridor: launch on Ethereum/Base/Polygon, or hold for Tron? | step 6 |
| 2 | Confirm cards and USD account are parked | already parked, reversible |
| 3 | KYC provider for BVN/NIN | `/app/kyc`, tier gates |
| 4 | Confirmed domain and legal entity (RC number) | `BRAND.domain`, legal copy |
| 5 | Blockradar keys + wallet ids for each chain | live catalogue sync, steps 2–7 |
| 6 | Use Blockradar `customerId` for fiat flows? | step 6 |
| 7 | Target hosting / whether Redis is required | background jobs |

Steps 1–5 can be built and tested against testnet without answers to 1, 3, 4, 6
or 7; step 6 needs decision 1, and live keys are needed for anything beyond
mocks.

---

## How to run

```bash
cp .env.example .env.local          # fill DATABASE_URL and keys
npm install
npx drizzle-kit migrate
npx tsx src/db/seed.ts              # prints review credentials

npm run dev                         # http://localhost:3000
npm run build && npm run typecheck
npx tsx scripts/verify-core.ts      # ledger + webhook invariants
npx tsx scripts/verify-webhook.ts   # HTTP webhook safety (server must be up)
node scripts/smoke-auth.mjs         # browser auth flow (Chrome)
```
