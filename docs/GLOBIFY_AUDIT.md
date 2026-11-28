# Globify — Phase 1 Audit

**Status:** Audit only. No code has been modified.
**Prepared against:** Globify Master Product Restructuring & Implementation Specification (Phase 1).
**Repository:** `blockradar-wallet-ui-development copy`
**Audit date:** 2026-11-28
**Authoritative external source:** `https://docs.blockradar.co/` (crawled in full: `llms-full.txt`, 1.06 MB / 201 API pages + 40 guide pages).

---

## 0. Method and evidence base

| Evidence | How obtained |
|---|---|
| Route inventory | Enumerated every `page.tsx`, `layout.tsx`, `route.ts` under `src/app` |
| Link integrity | Static extraction of all `href` / `router.push` targets, resolved against the route table |
| Feature behaviour | Full read of all 48 pages, 13 components, 3 libs, 2 db files (7,489 lines) |
| Blockradar capabilities | Official docs downloaded as markdown (`llms.txt` index + 30 guide pages + 20 API operation pages with embedded OpenAPI) |
| Build viability | Toolchain check: `node_modules` absent, no lockfile, no `.env`, no git |

**Files inspected (all of them):** `package.json`, `next.config.ts`, `tsconfig.json`, `drizzle.config.json`, `eslint.config.mjs`, `postcss.config.mjs`, `src/app/globals.css`, `src/app/layout.tsx`, all 5 layouts, all 48 pages, `src/app/api/health/route.ts`, `src/lib/{data,format,csv}.ts`, `src/db/{index,schema}.ts`, `src/components/{ui,shell,marks,marketing,landing,auth,admin,charts,txui,CardVisual,Scene3D,SceneLoader,providers}.tsx`.

---

## Executive summary — the ten findings that matter

1. **There is no backend.** 48 pages, 1 API route (`/api/health`), zero Blockradar calls, zero authentication, zero persisted writes. Every balance, transfer and status change lives in React component state and disappears on reload. `src/db/schema.ts` is `export {}` — Drizzle has no tables.
2. **The project cannot currently build or run.** No `node_modules`, no lockfile, no `.env`, no `.env.example`, and no git repository. `src/db/index.ts` throws at import time when `DATABASE_URL` is unset, which is the only thing the single API route touches.
3. **The flagship rail does not exist in Blockradar.** The product is built around USDT on Tron, but the documented NGN corridor covers **Ethereum, Base and Polygon only** — for both USDC and USDT. Tron is absent from the NGN payout table.
4. **NGN is modelled wrongly.** The app has a holdable naira balance and a two-step *convert → withdraw*. Blockradar's OffRamp is a **single atomic flow** (session → quote → execute → `offramp.*` webhooks) that pays a bank account directly. There is no NGN balance to hold.
5. **Cards and USD accounts have no Blockradar backing and are explicitly out of scope** per spec §13. Fourteen routes (customer + admin) rest on this.
6. **Deposit addresses are fabricated in the frontend** (`/app/wallets` builds `0x` + `Date.now()` hex). `/app/receive` falls back to a hardcoded sample address when a wallet does not exist. Both violate spec §6F and §16.6.
7. **Address validation accepts a wrong EVM network.** All EVM chains share one regex source, so the cross-network warning never fires between Ethereum, BSC, Polygon, Base.
8. **BTC cannot be received.** Docs: payouts only — "there are no Bitcoin wallets or deposit addresses, so you cannot receive BTC."
9. **31 Yangaplug brand strings across 11 files**, plus the `YP-` reference prefix in generated data, plus page metadata and the plug wordmark. Complete rebrand surface is mapped in §6.
10. **Zero tests, zero error boundaries,** no `error.tsx`, `not-found.tsx` or `loading.tsx` anywhere.

---

## 1. Complete existing route inventory

**48 pages · 5 layouts · 1 API route · 13 shared components.**

Rendering column: `C` = `"use client"` (44 pages), `S` = server component (4 pages).

### 1.1 Public / marketing — group `(marketing)`

| # | Route | File | R | Purpose | Nav entry |
|---|---|---|---|---|---|
| 1 | `/` | `(marketing)/page.tsx` | S | Landing: hero, rate calculator, how-it-works, card demo, USD panel, security rows, FAQ, CTA | Logo + nav |
| 2 | `/pricing` | `(marketing)/pricing/page.tsx` | S | Spread tiers, payout/card fees, network fee table | Nav |
| 3 | `/security` | `(marketing)/security/page.tsx` | S | Four static trust sections | Nav |
| 4 | `/help` | `(marketing)/help/page.tsx` | C | FAQ search + contact form | Footer |
| 5 | `/legal/[doc]` | `(marketing)/legal/[doc]/page.tsx` | S | `terms`, `privacy`, `risk` — 3 static docs, `generateStaticParams` | Footer |

### 1.2 Authentication — group `(auth)`

| # | Route | File | R | Purpose | Nav entry |
|---|---|---|---|---|---|
| 6 | `/login` | `(auth)/login/page.tsx` | C | Email + password → `/verify?flow=login` | Nav, footer |
| 7 | `/signup` | `(auth)/signup/page.tsx` | C | Name, email, phone, password, referral → `/verify?flow=signup` | Nav, footer |
| 8 | `/forgot-password` | `(auth)/forgot-password/page.tsx` | C | Email → "sent" state | Login link |
| 9 | `/reset-password` | `(auth)/reset-password/page.tsx` | C | New password + confirm → `/login` | Sandbox link only |
| 10 | `/verify` | `(auth)/verify/page.tsx` | C | 6-digit OTP; `flow` query → `/app` or `/onboarding` | Post-login/signup |
| 11 | `/onboarding` | `onboarding/page.tsx` | C | 5 steps: BVN/NIN → selfie → address → PIN → done | Post-signup |

### 1.3 Customer app — `/app` (17 pages)

| # | Route | File | R | Purpose | Nav entry |
|---|---|---|---|---|---|
| 12 | `/app` | `app/page.tsx` | C | Overview: total balance, quick actions, rate card, wallets, allocation donut, card, recent tx, upgrade banner | Overview |
| 13 | `/app/wallets` | `app/wallets/page.tsx` | C | Naira panel + crypto wallet list + "Add wallet" + "Add naira" | Wallets |
| 14 | `/app/wallets/[id]` | `app/wallets/[id]/page.tsx` | C | Balance, activity, deposit address, QR, network facts | From wallets list |
| 15 | `/app/receive` | `app/receive/page.tsx` | C | Asset/network picker, address + QR, simulated deposit tracker | Receive |
| 16 | `/app/convert` | `app/convert/page.tsx` | C | Sell/buy, 45s quote ring, review → PIN → local balance mutation | Convert |
| 17 | `/app/withdraw` | `app/withdraw/page.tsx` | C | Two tabs: NGN to bank, crypto to wallet | Withdraw |
| 18 | `/app/transfers` | `app/transfers/page.tsx` | C | Filterable list, CSV export, "Show more" | Transfers |
| 19 | `/app/transfers/[id]` | `app/transfers/[id]/page.tsx` | C | Detail + timeline + receipt/report actions | From list |
| 20 | `/app/recipients` | `app/recipients/page.tsx` | C | Bank + crypto tab lists, add/delete, whitelist toggle | Recipients |
| 21 | `/app/cards` | `app/cards/page.tsx` | C | Card grid, freeze toggles, balances | Cards |
| 22 | `/app/cards/new` | `app/cards/new/page.tsx` | C | 3-step wizard: address → details → review → PIN | From cards |
| 23 | `/app/cards/[id]` | `app/cards/[id]/page.tsx` | C | Reveal PAN/CVV, fund, limit, terminate, activity | From cards |
| 24 | `/app/usd-account` | `app/usd-account/page.tsx` | C | Fake account details, convert, wire, statements, limits | USD account |
| 25 | `/app/kyc` | `app/kyc/page.tsx` | C | Tier cards, checklist, Tier 3 upload modal | Verification |
| 26 | `/app/settings` | `app/settings/page.tsx` | C | 5 tabs: profile, security, notifications, limits, account | Settings + avatar |
| 27 | `/app/notifications` | `app/notifications/page.tsx` | C | Notification list with unread filter | Bell → "See all" |
| 28 | `/app/support` | `app/support/page.tsx` | C | FAQ accordion, ticket list, chat/callback | Support + avatar |

### 1.4 Admin — `/admin` (20 pages)

| # | Route | File | R | Purpose | Nav entry |
|---|---|---|---|---|---|
| 29 | `/admin/login` | `admin/login/page.tsx` | C | Email → OTP → `/admin` (2 steps) | Footer "Team sign in" |
| 30 | `/admin` | `admin/(console)/page.tsx` | C | Stat strip, volume chart, attention list, revenue bars, provider health, latest tx, balance checks | Overview |
| 31 | `/admin/transfers` | `admin/(console)/transfers/page.tsx` | C | Tabs, bulk select, CSV, retry | Transfers |
| 32 | `/admin/transfers/[id]` | `admin/(console)/transfers/[id]/page.tsx` | C | Operator actions: retry, hold, release, reverse | From list |
| 33 | `/admin/payouts` | `admin/(console)/payouts/page.tsx` | C | Payout queue, retry, mark paid, reverse | Naira payouts |
| 34 | `/admin/reconciliation` | `admin/(console)/reconciliation/page.tsx` | C | Balance checks, daily runs, "Run now", statement upload | Reconciliation |
| 35 | `/admin/reconciliation/[id]` | `admin/(console)/reconciliation/[id]/page.tsx` | C | Break list + drawer: assign, escalate, match, write off | From runs |
| 36 | `/admin/ledger` | `admin/(console)/ledger/page.tsx` | C | Journal accordion + trial balance | Ledger |
| 37 | `/admin/users` | `admin/(console)/users/page.tsx` | C | Customer table, 3 filters, export | Users |
| 38 | `/admin/users/[id]` | `admin/(console)/users/[id]/page.tsx` | C | Profile, transfers, child addresses, notes, suspend, tier | From list |
| 39 | `/admin/kyc` | `admin/(console)/kyc/page.tsx` | C | Queue + document stand-in + checks + approve/reject | KYC review |
| 40 | `/admin/compliance` | `admin/(console)/compliance/page.tsx` | C | AML alerts, rules editor, screening lists, drawer | Compliance |
| 41 | `/admin/wallets` | `admin/(console)/wallets/page.tsx` | C | Master wallet cards, create modal, sweep, gas, addresses | Master wallets |
| 42 | `/admin/cards` | `admin/(console)/cards/page.tsx` | C | Programs, issued cards, pricing | Cards program |
| 43 | `/admin/providers` | `admin/(console)/providers/page.tsx` | C | Six providers, connection test, go-live checklist, risk notes | Providers |
| 44 | `/admin/webhooks` | `admin/(console)/webhooks/page.tsx` | C | Delivery log, payload drawer, replay, send test | Webhooks |
| 45 | `/admin/rates` | `admin/(console)/rates/page.tsx` | C | Spreads, tiers, limits, pause switch | Rates and limits |
| 46 | `/admin/team` | `admin/(console)/team/page.tsx` | C | Members, roles, permission matrix, invite | Team and roles |
| 47 | `/admin/audit` | `admin/(console)/audit/page.tsx` | C | Audit table with actor filter | Audit log |
| 48 | `/admin/settings` | `admin/(console)/settings/page.tsx` | C | API keys, webhook endpoint, IP allowlist, security, business, alerts | Settings |

### 1.5 API

| Route | File | Purpose |
|---|---|---|
| `GET /api/health` | `api/health/route.ts` | `select 1` against Postgres; returns `{ok}` |

**Link integrity: PASS.** Every internal `href` and `router.push` target resolves to a real route (verified statically, including dynamic segments). There are no dead links — the failures in §3 are dead *actions*, not dead *links*.

---

## 2. Feature-by-feature functionality audit

Legend — **WORKS**: behaves as labelled and survives navigation. **LOCAL**: real interaction, component state only, lost on reload. **FAKE**: simulated with `setTimeout`/toast. **MISSING**: no implementation. **BROKEN**: contains a defect.

### 2.1 Marketing

| Feature | Status | Evidence |
|---|---|---|
| Landing hero + 3D scene | WORKS | `Scene3DView` is dynamically imported, WebGL-guarded, `aria-hidden` |
| Rate calculator | WORKS (display) | Real arithmetic from `MARKET` constants; every number is invented |
| Card region toggle + card visual | WORKS | Pure presentation |
| USD account panel | WORKS (display) | `USD_ACCOUNT` constants |
| FAQ accordions | WORKS | `Disclosure` |
| Pricing tables | WORKS (display) | Reads `SPREAD_TIERS`, `CHAINS` |
| Help search | WORKS | Client-side filter over 11 items |
| Help contact form | FAKE | `toast` + `form.reset()`; nothing sent |
| Legal docs | WORKS (static) | 3 docs; carries its own "Draft for legal review" notice |

### 2.2 Authentication

| Feature | Status | Evidence |
|---|---|---|
| Login | FAKE | `setTimeout(700)` → `/verify`; any email/password passes |
| Signup | FAKE | Validates shape only; `setTimeout(700)` → `/verify`; no account created |
| OTP verify | FAKE | Any 6 digits → `/app` or `/onboarding`; countdown/resend real |
| Forgot password | FAKE | `setTimeout` → "sent"; exposes a direct "Open the reset link (sandbox)" button |
| Reset password | FAKE | Validates strength/match, toasts, pushes `/login`; nothing changes |
| Session / logout | MISSING | "Log out" is a `<Link href="/login">`; no session exists |
| Route protection | MISSING | `/app` and `/admin` are directly reachable |

### 2.3 Onboarding / KYC

| Feature | Status | Evidence |
|---|---|---|
| BVN/NIN lookup | FAKE | 11-digit regex, then `setTimeout(1100)` → hardcoded "ADAEZE OKONKWO" |
| Liveness check | FAKE | Timer walks 3 prompts, then success |
| Address step | LOCAL | Never stored |
| File upload | FAKE | Captures filename only; the file is never read |
| PIN setup | FAKE | Validated locally, never persisted |
| Tier display | WORKS (display) | `TIERS` + `ME.tier = 2` |
| Tier 3 submission | LOCAL + BROKEN | `checks` array hardcodes `ok: tier3 === "review" ? false : false` — proof of address can never tick, even after upload |

### 2.4 Money movement

| Feature | Status | Evidence |
|---|---|---|
| Wallet list | WORKS (display) | `WALLETS` constant |
| Add wallet | BROKEN | Fabricates an address client-side; writes to page state; new wallet 404s on its detail page |
| Wallet detail | WORKS (display) | Static lookup; `EmptyState` for unknown id |
| Receive + QR | BROKEN | `w?.address ?? c.example` — shows a **sample address as yours** when no wallet exists (e.g. USDC on BSC) |
| QR code | FAKE | Deterministic PRNG matrix, explicitly "Visual only, not scannable" |
| Deposit tracker | FAKE | Interval animation; credits no balance |
| Convert (both directions) | BROKEN | Quote maths real, execution mutates component state; success screen shows a **hardcoded seed reference** (`MY_TXS[1]`) |
| Quote expiry | WORKS | 45s ring + refresh gate |
| NGN withdrawal | FAKE + BROKEN | Account-name lookup derived from last digit of account number; payout persists nowhere; success screen auto-advances on a timer |
| Crypto withdrawal | FAKE | Address regex real (see §3 for the EVM defect); PIN fake; no submission |
| Recipients | LOCAL | Add/delete/whitelist work in state; **not shared** with `/app/withdraw`, which reads the static `BANK_RECIPIENTS` |
| Transfers list + filters | WORKS | Real filtering over `MY_TXS` (31 rows) |
| CSV export | WORKS | Genuine client-side Blob download |
| Transfer detail | LOCAL | Status changes held in component state; not reflected in the list |
| Timeline | FAKE | Derived from status + synthetic timestamps |

### 2.5 Cards / USD account (out of scope per spec §13)

| Feature | Status | Evidence |
|---|---|---|
| Card list, freeze | LOCAL | `frozen` map in page state |
| Create card wizard | BROKEN | Creates nothing; success screen links to `/app/cards/c_4417` — a *different, pre-existing* card |
| Reveal PAN/CVV | FAKE | PIN modal then shows constants from `data.ts` |
| Fund / change limit / terminate | LOCAL | Mutates page state; terminate pushes away but card remains in `CARDS` |
| Card activity | WORKS (display) | Shared `CARD_TXS` across all cards |
| USD account details | WORKS (display) | `USD_ACCOUNT` |
| USD convert / wire | LOCAL | Mutates `bal`; both `toast` and subtract |
| Statements | FAKE | Toast only |

### 2.6 Account & admin

| Feature | Status | Evidence |
|---|---|---|
| Notifications | LOCAL | Mark-read in two independent states (bell popover vs page) |
| Support tickets | LOCAL | New ticket appended to page state only |
| Settings (all 5 tabs) | LOCAL | Toasts; 2FA QR is the fake matrix; data export and close-account are toasts |
| Admin auth | FAKE | Two steps, any credentials, any 6 digits |
| Admin tables/filters | WORKS | Real filtering, sorting-by-eye, CSV where offered |
| Admin state changes | LOCAL | Retry, mark paid, reverse, hold, suspend, approve, freeze, replay — all page state |
| Env switch (test/live) | FAKE | Toggles a banner and a badge; data is unchanged |
| Reconciliation "Run now" | FAKE | `setTimeout(1800)` appends a synthetic run |
| Statement upload | FAKE | Filename only |
| Ledger | WORKS (display) | Hand-written journals; trial balance hardcoded and balanced by construction; `TRIAL_BALANCE` in `data.ts` is **dead** |
| Webhooks replay | LOCAL | Mutates the row; claims "handled once" |
| API keys | FAKE | Hardcoded `sk_test_…` string in a client component |
| Team / audit / rates | LOCAL | Toasts and page state |

**Score:** of 48 routes, **9** are genuinely functional as labelled (all read-only displays or pure client-side filtering), **13** are local-state prototypes, **17** are simulated, **9** contain defects. **0** persist data.

---

## 3. Dead buttons, broken forms and disconnected workflows

### 3.1 Dead / no-op controls (severity: H = blocks a financial claim, M = misleads, L = cosmetic)

| ID | Location | Control | Behaviour | Sev |
|---|---|---|---|---|
| DB-01 | `/admin` header | Test ↔ Live mode | Changes a banner only | H |
| DB-02 | `/admin/settings` | Save / Rotate key / Rotate secret / Save allowlist | Toast only | H |
| DB-03 | `/admin/settings` | Test API key | Real-looking secret hardcoded in client bundle | H |
| DB-04 | `/admin/providers` | Test connection | `setTimeout` then "signature check passed" | H |
| DB-05 | `/admin/providers` | Request live access | Enabled only when all 7 boxes ticked; then a toast | M |
| DB-06 | `/admin/reconciliation` | Upload statement → Start matching | Filename captured; nothing parsed | M |
| DB-07 | `/admin/reconciliation` | Run now | Fabricates a run with 187 matched items | H |
| DB-08 | `/admin/reconciliation/[id]` | Export report / Sign off run | Toasts | M |
| DB-09 | `/admin/reconciliation/[id]` | Take it / Escalate / Resolve / Match / Write off | Mutate a local array | M |
| DB-10 | `/admin/webhooks` | Replay event | Sets code 200 locally, claims idempotency | H |
| DB-11 | `/admin/webhooks` | Send test event | Appends a fake delivery | M |
| DB-12 | `/admin/transfers` | Retry failed (bulk) | Local status override | H |
| DB-13 | `/admin/transfers/[id]` | Retry / Hold / Release / Reverse | Local status; no ledger effect | H |
| DB-14 | `/admin/payouts` | Retry / Mark paid / Reverse / Top up float | Local status or toast | H |
| DB-15 | `/admin/wallets` | New master wallet | Adds a card with a fake id | H |
| DB-16 | `/admin/wallets` | Sweep → Sweep N addresses | Adds balances to a local object | H |
| DB-17 | `/admin/wallets` | Top up gas | Adds a decimal to a local field | H |
| DB-18 | `/admin/wallets` | Generate address | Toast only | H |
| DB-19 | `/admin/users/[id]` | Suspend / Reinstate / Force logout / Reset PIN / Change tier | Local or toast | M |
| DB-20 | `/admin/kyc` | Approve / Reject / Ask for more | Local array | H |
| DB-21 | `/admin/compliance` | Dismiss / Open case / Freeze and escalate | Local array; does not freeze the user | H |
| DB-22 | `/admin/compliance` | Save rules / Refresh lists / Generate monthly report | Toasts | M |
| DB-23 | `/admin/rates` | Save changes | Toast | H |
| DB-24 | `/admin/rates` | Pause conversions | Toggles a notice on this page only | H |
| DB-25 | `/admin/team` | Invite / Resend / Remove / role select | Local array | M |
| DB-26 | `/admin/audit` | Export log | Toast | L |
| DB-27 | `/admin/cards` | Freeze / Unfreeze / program toggles / Save pricing | Local or toast | M |
| DB-28 | `/app/settings` | Save profile / Change password / Change PIN / 2FA / whitelist-only / devices / anti-phishing / data export / close account | All local or toast | H |
| DB-29 | `/app/usd-account` | Statements / Convert / Send wire | Toast or local balance | H |
| DB-30 | `/app/cards/[id]` | Terminate card | Toast + navigate; card survives | M |
| DB-31 | `/app/cards` freeze | Freeze toggle | Page state; resets on reload | M |
| DB-32 | `/app/kyc` | Submit Tier 3 | Never ticks the checklist item | M |
| DB-33 | `/app/support` | Live chat / Call back | Toasts | L |
| DB-34 | `/app/receive` | Share | Copies to clipboard but says "Share sheet opened" | L |
| DB-35 | `/app/transfers/[id]` | Download receipt | Toast claiming a PDF | M |
| DB-36 | `/app/transfers/[id]` | Report a problem → Send to support | Toast; no ticket created (the ticket list is elsewhere) | M |
| DB-37 | `/app/notifications` vs header bell | Mark all read | Two independent states; they disagree | L |
| DB-38 | `/help` | Send message | Toast + reset | L |

### 3.2 Broken forms and validation defects

| ID | Location | Defect |
|---|---|---|
| BR-01 | `/app/withdraw` (crypto) | **Network check bypass.** `CHAINS[other].test.source === c.test.source` is true for all five EVM chains (they share the `EVM` regex). A BSC address entered on a Polygon wallet validates as "Valid BEP20 address on BNB Smart Chain" — no warning. Only Tron↔EVM and Solana mismatches are caught. |
| BR-02 | `/app/receive` | Falls back to `c.example` — a published sample address — and presents it as the user's deposit address. |
| BR-03 | `/app/wallets` | Generates `0x` + `Date.now().toString(16).repeat(5).slice(0,40)`. Not a valid derived address; not a wallet the user controls. |
| BR-04 | `/app/wallets` → detail | Created wallet id (`w_usdt_base`) is absent from the `WALLETS` constant, so `/app/wallets/[id]` immediately renders "Wallet not found". |
| BR-05 | `/app/cards/new` | Card number `6620` is preview-only; "Reveal card details" links to `c_4417`. |
| BR-06 | `/app/cards/new` | `router.prefetch` is called inside the PIN confirm callback — prefetching on submit, not on intent. |
| BR-07 | `/app/kyc` | `ok: tier3 === "review" ? false : false` — tautology; the branch is dead. |
| BR-08 | `/app/kyc` | Tier 3 modal is titled "Upgrade to Tier 3" regardless of trigger; source-of-funds select is required but unvalidated. |
| BR-09 | `/app/withdraw` (NGN) | Name enquiry derives the beneficiary from `LOOKUP_NAMES[Number(acct[9]) % 5]`. The same account number always yields the same fake name. |
| BR-10 | `/app/withdraw` (NGN) | `to` is `${bank} ${acct}` but is rendered under the label "Bank" in the review modal while the name sits beside it — label/value mismatch. |
| BR-11 | `/app/convert` | Buy-direction spread is hardcoded `0.012` instead of `BUY_SPREAD`; `BUY_SPREAD` is therefore dead. Divergence risk if pricing changes. |
| BR-12 | `/app/convert` | Success "Reference" and "View receipt" both use `MY_TXS[1]` — a seed conversion for a different amount. |
| BR-13 | `/app/convert` | `AmountInput` unit shows `NGN` while every other surface uses `₦`. |
| BR-14 | `/app/usd-account` | Wire button disabled when `a + 15 > bal` with no explanation shown to the user. |
| BR-15 | `/app/usd-account` | `submit()` runs `setBal(b => b - a)` for the convert and wire paths; the "add" path shares the modal state and could subtract if `amt` were set. |
| BR-16 | `/app/recipients` | Every "Send" button links to `/app/withdraw` with no recipient preselection. |
| BR-17 | `/admin/wallets` | `NETWORKS` derives from `ALL_NETWORKS` (which lists 15 names) but only 6 map to a `ChainId`; 9 render disabled as "Not enabled in the sandbox". Diverges from the 16 documented networks. |
| BR-18 | `/admin/wallets` | New wallet is created with `gas: { sym: "GAS" }` — a placeholder symbol. |
| BR-19 | `/admin/wallets` | `pickNet` derives names from `label.split(" ")[0]`, so Ethereum becomes `Main-Ethereum-Test` while the seeded wallet naming implies `Main-ETH-Test`. |
| BR-20 | `src/db/index.ts` | Module-level `throw` when `DATABASE_URL` is missing — any future route importing `db` fails at import time, not at request time. |
| BR-21 | `src/db/schema.ts` | `export {}` — `drizzle-kit push` would create nothing. |
| BR-22 | `drizzle.config.json` | Committed `postgresql://postgres:postgres@127.0.0.1:5432/app_db` credentials. |
| BR-23 | `src/app` | No `error.tsx`, `global-error.tsx`, `not-found.tsx` or `loading.tsx`. A thrown error in any client page yields the framework default. |

### 3.3 Disconnected workflows

| ID | Workflow | Break |
|---|---|---|
| DW-01 | Onboarding → Verification | PIN, address and liveness never reach `/app/kyc`; the checklist is a constant |
| DW-02 | Convert → Withdraw | Converting only changes local numbers; the naira balance on `/app/withdraw` reads the `NGN_BALANCE` constant, so the converted amount is not spendable |
| DW-03 | Receive → Wallet → Transfers | The simulated deposit credits nothing and creates no transaction |
| DW-04 | Recipients → Withdraw | Two separate data sets |
| DW-05 | Cards (new) → Cards (list) | Created card never appears |
| DW-06 | Transfer detail → Transfer list | Status overrides not shared |
| DW-07 | Admin transfer → Admin payouts | Different local maps for the same transaction |
| DW-08 | Admin KYC approve → Admin users | Approving does not change the user's `kyc` field |
| DW-09 | Admin compliance freeze → Admin users | Alert status changes; user stays active |
| DW-10 | Admin rates save → Customer convert | Customer pricing reads module constants, never the admin page |
| DW-11 | Admin wallet create → anything | New wallet is invisible to every other admin screen |
| DW-12 | Notifications bell ↔ page | Independent unread state |
| DW-13 | Support ticket from transfer detail ↔ Support page | No shared store |
| DW-14 | Tier 2 → card limit / USD account | The card and USD pages ignore `ME.tier` entirely |

---

## 4. Redundant or unnecessary pages

Recommendation key — **KEEP**, **KEEP+WIRE** (correct, needs a backend), **MERGE**, **RETIRE**, **OUT OF SCOPE** (spec §13), **REPLACE**.

| Route(s) | Finding | Recommendation |
|---|---|---|
| `/pricing` + `/#rate` | Same fee story in two places; the landing calculator is the better artifact | MERGE — keep `/pricing` as the canonical table, keep the calculator as marketing |
| `/security` + landing "Built to be checked" | Duplicate copy | KEEP `/security`; landing section links to it |
| `/help` + `/app/support` | Both render `FAQ_ITEMS`; two contact forms | MERGE — one FAQ source, `/app/support` owns tickets |
| `/forgot-password` + `/reset-password` | Two half-flows for one operation; the reset page is linked only from a sandbox button | MERGE into one flow once mail exists |
| `/verify` | Doubles as login-2FA and signup-verification via `?flow=` | KEEP, split by flow explicitly |
| `/app/wallets` + `/app/receive` + `/app/wallets/[id]` | Three routes answer "where do I send funds?" | MERGE receive into wallet detail; keep the list |
| `/app/convert` + `/app/withdraw` (NGN tab) | Two-step model that Blockradar does not have | REPLACE with one off-ramp flow (§7) |
| `/app/notifications` | Duplicates the bell popover | MERGE — page becomes the full list, bell links to it |
| `/app/cards`, `/app/cards/new`, `/app/cards/[id]` | No provider support, out of scope | OUT OF SCOPE — mark unavailable, remove from money flow |
| `/app/usd-account` | No provider support, out of scope | OUT OF SCOPE |
| `/admin/cards` | Same | OUT OF SCOPE |
| `/admin/providers` | 6 providers, 1 of which exists in scope; checklist duplicates `/admin/settings` keys | REPLACE with a Blockradar status page |
| `/admin/rates` | Spread/tier model was invented for a liquidity partner that is not in scope | REPLACE — Blockradar rates come from `GET /v1/assets/rates` and the fiat rate session |
| `/admin/ledger` | Hardcoded characters; `TRIAL_BALANCE` in `data.ts` is dead code | KEEP+WIRE (real ledger) |
| `/admin/audit` | Fine shape, no writer | KEEP+WIRE |
| `/admin/team` | Fine shape, no auth to enforce against | KEEP+WIRE (blocked on auth) |
| `/admin/compliance` | Rules editor invents thresholds for a screening product that only offers address lookup | REPLACE — keep alerts, drop the fake rule engine |
| `/admin/reconciliation` | Right concept; "Run now" fabricates | KEEP+WIRE |
| `/admin/webhooks` | Right concept; replay is local | KEEP+WIRE |
| `/admin/payouts` | Overlaps `/admin/transfers` filtered to `ngn_payout` | MERGE |

**Net:** from 48 routes, Phase 2–4 can keep ~30 functional surfaces, merge ~8, and park ~10 as explicitly unavailable. Nothing needs deleting outright before the backend exists.

---

## 5. Current project architecture and dependencies

### 5.1 Stack

| Layer | Reality |
|---|---|
| Framework | Next.js **16.4.2** App Router, React **19.2.6**, TypeScript 5.9.3 |
| Styling | Tailwind **v4** via `@tailwindcss/postcss`; design tokens in `@theme` (OKLCH) |
| Motion | `framer-motion` 12 |
| 3D | `three` 0.170 + `@react-three/fiber` 9 + `@react-three/drei` 10 |
| Icons | `lucide-react` |
| Data | **`src/lib/data.ts` only** — 302 lines of constants |
| DB | `drizzle-orm` 0.45 + `pg` 8.20, config present, **schema empty**, never imported by any page |
| Auth | none |
| HTTP client | none |
| Validation | none (ad-hoc regex) |
| Queue/jobs | none |
| Tests | none |
| Lint | ESLint 9 flat config via `eslint-config-next` |

### 5.2 Structure

```
src/
  app/
    (auth)/        5 routes + layout
    (marketing)/   5 routes + layout
    app/          17 routes + layout
    admin/        20 routes (1 standalone + 19 in (console) group) + layout
    onboarding/    1 route
    api/health/    1 route
    layout.tsx, globals.css
  components/     13 files (ui.tsx 800 lines, shell.tsx 522, marketing 268, txui 216, …)
  lib/            data.ts 302, format.ts 76, csv.ts 13
  db/             index.ts 24, schema.ts 3
```

### 5.3 Runtime facts that block Phase 2

| Item | State |
|---|---|
| `node_modules` | **Missing** |
| Lockfile | **None** |
| `.env` / `.env.example` | **None** |
| Git repository | **None** — no rollback safety net |
| Pages with `"use client"` | 44 of 48 — nearly the whole app is client-rendered |
| Shared state | None — every page owns its own `useState`, which is the root cause of §3.3 |
| Server actions / API | None |
| Image handling | No `next/image`, no `images` config |

**Assessment.** The design system (`ui.tsx`, `marks.tsx`, `charts.tsx`, tokens) is genuinely good and worth preserving. The *application* is a clickable prototype: the presentation layer was built to completion and the data layer was never started. That is the single fact that shapes the whole plan — Phase 2 must build a data layer *underneath* the existing UI, not rebuild the UI.

**One concrete architectural decision required before Phase 2:** the components import `CHAINS`, `MARKET`, `WALLETS` etc. directly from `lib/data.ts`. Blockradar is authoritative for assets, networks and rates. A server-side catalogue (cached from `GET /v1/assets`, `GET /v1/blockchains`, `GET /v1/assets/rates`) must replace these imports, which means converting most pages from client components to server components that fetch, with client islands for interaction.

---

## 6. Proposed Globify branding changes

### 6.1 Complete rebrand surface (31 occurrences, 11 files)

| File | What changes |
|---|---|
| `src/components/marks.tsx:19` | Wordmark text `Yangaplug` → `Globify`; the plug glyph must be replaced (a plug is the old identity) |
| `src/app/layout.tsx:12-13` | `metadata.title.default` and `template`; description |
| `src/components/shell.tsx:279` | `aria-label="Yangaplug home"` |
| `src/components/marketing.tsx:43` | `aria-label="Yangaplug home"` |
| `src/app/(auth)/layout.tsx:10` | `aria-label="Yangaplug home"` |
| `src/components/auth` (via login page) `:30` | "New to Yangaplug?" |
| `src/app/(auth)/login/page.tsx:11` | Default email `…@sandbox.yangaplug.com` |
| `src/components/CardVisual.tsx:44` | Card face wordmark |
| `src/components/landing.tsx:150` | FAQ "Is Yangaplug licensed?" |
| `src/app/(marketing)/legal/[doc]/page.tsx:8` | "Yangaplug provides wallets…" |
| `src/app/onboarding/page.tsx:88` | Consent sentence |
| `src/app/app/wallets/page.tsx:114` | Naira account name `YANGAPLUG / ADAEZE OKONKWO` |
| `src/app/app/settings/page.tsx:156-157` | `yangaplug-2fa-sample` QR value; `YNGP 4K7Q 2M9X` setup key |
| `src/app/app/transfers/page.tsx:25` | CSV filename `yangaplug-transfers.csv` |
| `src/app/admin/(console)/settings/page.tsx:42,69,71,72,80` | Webhook URL, company name, support/compliance/ops emails |
| `src/app/admin/login/page.tsx:13` | `kemi@yangaplug.com` |
| `src/lib/data.ts:30,282-285` | `ME.email`, four team emails |
| `src/lib/data.ts:91` + 4 more | `YP-` reference prefix in `TXS`, `BREAKS`, `WEBHOOKS` |
| `src/app/admin/(console)/reconciliation/[id]/page.tsx:103` | `YP-…` option labels |

### 6.2 Proposed changes

| Element | Current | Proposed | Rationale |
|---|---|---|---|
| Name | Yangaplug | **Globify** | Spec §1 |
| Wordmark | Plug glyph, `Yangaplug` | Retain typography; replace glyph with an abstract "G"/globe-orbit mark | The plug implies "plug-in", not multi-asset wallet |
| Tagline | "Plug in and get paid." | **"Your money. Your world. One wallet."** | Spec §1 positioning |
| Reference prefix | `YP-` | **`GLB-`** | Distinguishes new records from legacy seeds |
| Metadata title | "Yangaplug: crypto to naira, a dollar card, a US account" | "Globify: multi-asset wallet, crypto to naira" | Drop card/US-account promises (out of scope) |
| Description | current | "Receive, hold, send and convert supported digital assets. Cash out to any Nigerian bank." | Spec §1 |
| Emails | `@yangaplug.com` | `@globify.app` (or the client's registered domain — **needs confirmation**) | Placeholder until supplied |
| Theme colour | `#f4f1e8` | Unchanged | Preserve |
| Palette | paper/forest/accent OKLCH | **Unchanged** | Spec §1: preserve premium direction |
| Fonts | Bricolage / Instrument Sans / JetBrains Mono | **Unchanged** | |
| Favicon | None present | Add `src/app/icon.svg` in Globify mark | Currently missing entirely |
| OG image | None | Add `opengraph-image` | |
| Copy audit | "31 occurrences" | Also rewrite card/USD-account copy to "unavailable" per §13 | |

### 6.3 What must *not* change

The design system (`ui.tsx` primitives, `marks.tsx` asset/chain marks, `charts.tsx`, tokens, `CardVisual`), the page composition, the motion language, and the accessibility affordances (skip link, `noscript` reveal fallback, `prefers-reduced-motion`, `aria-live` toast region).

### 6.4 Branding risks

1. **No legal entity supplied.** `admin/settings` shows "Yangaplug Technologies Ltd" and an empty RC field. I will not invent a registration; it becomes a config value the client fills.
2. "Damco Space Inc." appears only in the spec, never in code. Needs a decision: is it the operator entity, the licensor, or both?
3. The legal documents currently carry a "Draft for legal review" banner. That must stay until reviewed.

---

## 7. Blockradar endpoint-to-feature integration map

Auth on every request: header **`x-api-key`**, base `https://api.blockradar.co`, **one key per master wallet** (keys are wallet-scoped, so a multi-chain product needs one key per chain or one merged wallet per chain-set — a Phase 2 decision).

### 7.1 Wallet & address provisioning

| Globify feature | Blockradar capability | Endpoint | Notes |
|---|---|---|---|
| Supported network list | Get Blockchains | `GET /v1/blockchains` | Source of truth for `/app/receive` and `/admin/wallets` |
| Supported asset list | Get Assets | `GET /v1/assets` | Filter by `network=mainnet/testnet`; returns `id` (UUID), `symbol`, `decimals`, `standard`, nested `blockchain.slug` |
| Assets enabled on wallet | Get Wallet Assets | `GET /v1/wallets/{walletId}/assets` | Per-wallet asset config |
| Wallet header | Get Master Wallet | `GET /v1/wallets/{walletId}` | |
| Balances | Get Balances | `GET /v1/wallets/{walletId}/balances` | And `GET /v1/wallets/{walletId}/balance` |
| Create customer deposit address | Generate Address | `POST /v1/wallets/{walletId}/addresses` | **Replaces** the fabricated address in `/app/wallets` |
| List customer addresses | Get Addresses | `GET /v1/wallets/{walletId}/addresses` | |
| Single address | Get Address | `GET /v1/wallets/{walletId}/addresses/{addressId}` | |
| Address balances | Get Address Balances | `GET /v1/wallets/{walletId}/addresses/{addressId}/balances` | |
| Sweep config per address | Update Address | `PATCH /v1/wallets/{walletId}/addresses/{addressId}` | `disableAutoSweep`, `enableGaslessWithdraw`, `metadata` |
| Address validation | Validate Address | `GET /v1/addresses/validate` | **Replaces** the regex logic incl. BR-01 |
| Whitelist a destination | Whitelist Address | `POST /v1/wallets/{walletId}/addresses/whitelist` | `/app/recipients` toggle |
| Remove whitelist | Unwhitelist | `DELETE /v1/wallets/{walletId}/addresses/whitelist/{addressId}` | |

### 7.2 Deposits (receive)

| Globify feature | Blockradar capability | Endpoint / event | Notes |
|---|---|---|---|
| Deposit detection | Webhooks | `deposit.processing` → `deposit.success` | Docs: `deposit.*` are for on-chain `DEPOSIT` only |
| Sweep states | Webhooks | `deposit.swept.success`, `deposit.swept.failed` | Auto-sweep is **on by default** |
| Manual sweep | Trigger Sweep | `POST /v1/wallets/{walletId}/sweep/assets` | Replaces `/admin/wallets` fake sweep |
| Transaction history | Get Transactions | `GET /v1/wallets/{walletId}/transactions` | Feeds `/app/transfers` |
| Single transaction | Get Transaction | `GET /v1/wallets/{walletId}/transactions/{id}` | Feeds both detail pages |
| AML on deposit | AML Lookup | `GET /v1/aml/lookup?address={address}` | Screen before crediting — the app claims this in copy but never does it |

### 7.3 Crypto withdrawals (send)

| Globify feature | Blockradar capability | Endpoint | Notes |
|---|---|---|---|
| Fee preview | Network Fee | `POST /v1/wallets/{walletId}/withdraw/network-fee` | There is **no flat USD fee table** like `CHAINS[].feeUsd`; fees are quoted |
| Withdraw from master | Withdraw | `POST /v1/wallets/{walletId}/withdraw` | Supports batch via `assets[]` |
| Withdraw from child address | Withdraw (child) | `POST /v1/wallets/{walletId}/addresses/{addressId}/withdraw` | Correct rail for "user sends their own balance" |
| Child network fee | | `POST /v1/wallets/{walletId}/addresses/{addressId}/withdraw/network-fee` | |
| Status | Webhooks | `withdraw.success` / `withdraw.failed` / `withdraw.cancelled` | Maps to the app's `processing/completed/failed` |
| Retry | Retry Transaction | `POST /v1/wallets/{walletId}/transactions/retry` | `/admin/payouts` retry |
| Cancel | Cancel Transaction | `POST /v1/wallets/{walletId}/transactions/cancel` | |
| Delivery audit | Webhook Logs | `GET /v1/wallets/{walletId}/transactions/{id}/webhooks` | `/admin/webhooks` |
| Redeliver | Resend Webhook | `POST /v1/wallets/{walletId}/transactions/webhooks/resend` | Real replay |

### 7.4 NGN off-ramp (the core feature)

This is the flow the current app gets structurally wrong. Blockradar has **no "convert to NGN balance" step**; it has a corridor session that ends in a bank payout.

| Step | Globify action | Endpoint (v2) |
|---|---|---|
| 1 | Which assets can be withdrawn | `GET /v2/wallets/{id}/withdraw/fiat/assets` |
| 2 | Which currencies + current rate (starts session) | `GET /v2/wallets/{id}/withdraw/fiat/rates?assetId=&currency=NGN&amount=&amountSide=` |
| 3 | Bank/mobile-money methods for this corridor | `GET /v2/wallets/{id}/withdraw/fiat/payment-methods?sessionId=` |
| 4 | Required fields (JSON Schema) | `GET /v2/wallets/{id}/withdraw/fiat/payment-method-requirements` |
| 5 | Resolve account name | `POST /v2/wallets/{id}/withdraw/fiat/payment-method/resolve` |
| 6 | Quote fees and rate | `POST /v2/wallets/{id}/withdraw/fiat/quote` (or child-address variant) |
| 7 | Execute payout | `POST /v2/wallets/{id}/withdraw/fiat/execute` (or child-address variant) |
| 8 | Track | `offramp.processing` → `offramp.success` / `offramp.failed` |

Documented NGN specifics: method `bank_transfer`, `country: "NG"`, `fiatCurrency: "NGN"`, `paymentMethodCategory: "bank"`, `processingSeconds: 60`, fee quoted in stablecoin (e.g. `"3.00"` USDC), session bound by `sessionExpiresAt`, errors `FIAT_WITHDRAWAL_SESSION_EXPIRED` / `FIAT_WITHDRAWAL_SESSION_UNAVAILABLE`.

**Implications:** the 45-second quote ring maps well to `sessionExpiresAt`. The NGN "balance" in the app must become a **transient quote**, not an account. The separate "withdraw naira" step is unnecessary — payout is part of the same flow.

### 7.5 Swap / bridge (asset conversion)

| Globify feature | Endpoint |
|---|---|
| Quote | `POST /v1/wallets/{walletId}/swaps/quote` |
| Execute | `POST /v1/wallets/{walletId}/swaps/execute` |
| Child address variants | `…/addresses/{addressId}/swaps/quote`, `…/execute` |
| Events | `swap.success` / `swap.failed` / `swap.cancelled` (async — docs say wait for `swap.success` before starting a payout) |

This is the correct primitive for asset-to-asset moves (USDT→USDC, chain-to-chain). It is **not** a fiat rail and must not be presented as "convert to naira".

### 7.6 Rates, compliance, recovery, ops

| Feature | Endpoint |
|---|---|
| Market rates | `GET /v1/assets/rates` |
| AML screening | `GET /v1/aml/lookup?address=` |
| Asset recovery | `POST /v1/wallets/{walletId}/salvage` |
| Signing (message/typed data/transaction/broadcast) | `POST /v1/wallets/{walletId}/signing/{message,typed-data,transaction,broadcast}` + child-address variants |
| Auto settlements | Rule CRUD per API reference (`use-cases/auto-settlements`) |
| Gateway (USDC via CCTP) | Per API reference (`use-cases/gateway`) |
| Virtual accounts (fiat in) | v2 discovery → requirements → create order (`use-cases/virtual-accounts`, `payment-orders`) |

### 7.7 Webhook contract (must be built once, correctly)

- Header `x-blockradar-signature` = **HMAC-SHA512** of the raw JSON body keyed by the wallet API key.
- Must return **200** or retries continue for **2 h 35 min**.
- Event families in scope: `deposit.*`, `withdraw.*`, `offramp.*`, `swap.*`, plus `customer.onboarding.*` if customer-level fiat flows are used.
- Types in payload: `DEPOSIT`, `WITHDRAW`, `OFFRAMP`, `ONRAMP`, `SWAP`, `SALVAGE`, `AUTO_SETTLEMENT`, `AUTO_FUNDING`, `SIGNED`, `GATEWAY_*`, `REWARD_*`.

---

## 8. Supported assets and networks — per the actual documentation

### 8.1 Networks (16, mainnet + testnet)

| Network | Testnet | Slug (API `blockchain.slug`) |
|---|---|---|
| Ethereum | Sepolia | `ethereum` |
| BNB Chain | Testnet | `bnb-smart-chain` |
| Polygon | Amoy | `polygon` |
| Tron | Nile | `tron` |
| Base | Sepolia | `base` |
| Arbitrum | Sepolia | `arbitrum` |
| Optimism | Sepolia | `optimism` |
| Solana | Devnet | `solana` |
| Stellar | Testnet | `stellar` |
| Celo | Alfajores | `celo` |
| Lisk | Sepolia | `lisk` |
| Avalanche | Fuji | `avalanche` |
| Asset Chain | Testnet | `asset-chain` |
| Arc | Testnet | `arc` |
| Plasma | Testnet | `plasma` |
| Tempo | Testnet | `tempo` |

*(Slugs shown are those explicitly evidenced in the OpenAPI examples: ethereum, bnb-smart-chain, polygon, tron, base, arbitrum, optimism, solana, asset-chain. The remainder must be confirmed from a live `GET /v1/blockchains` response in Phase 2 — I will not hardcode guesses.)*

### 8.2 Assets (14 stablecoins — no volatile assets, no BTC)

| Asset | Mainnet | Testnet |
|---|---|---|
| USDT | ✅ | ✅ (BSC, Tron, Asset Chain) |
| USDC | ✅ | ✅ |
| DAI | ✅ | ❌ |
| BUSD | ✅ | ❌ |
| cUSD | ✅ | ✅ |
| cNGN (Naira stablecoin) | ✅ | ✅ |
| EURC | ✅ | ✅ |
| IDRX | ✅ | ❌ |
| ZARP | ✅ | ❌ |
| JPYC | ✅ | ✅ |
| MXNB | ✅ | ❌ |
| PYUSD | ✅ | ✅ |
| AlphaUSD | ❌ | ✅ |
| OUSD | ✅ | ❌ |

The docs describe Blockradar as "blockchain and stablecoin agnostic" — everything is stablecoins. **There is no volatile-asset or BTC wallet.**

### 8.3 NGN corridor (the one that matters)

| Fiat | USDC chains | USDT chains | EURC chains |
|---|---|---|---|
| **NGN** | Ethereum, Base, Polygon | Ethereum, Base, Polygon | Base |

**This is the single most important table in the audit.** The app's headline rail — USDT on Tron — cannot pay out to NGN. Supported NGN sources are Ethereum, Base and Polygon.

Also documented: NGN fiat deposits live (virtual accounts), NGN payouts live, NGN → cNGN auto-funding possible. cNGN is the native naira stablecoin (Ethereum, BNB Chain, Base, Asset Chain, Arc on testnet).

### 8.4 Gaps between the app's constants and reality

| App constant | Documented reality |
|---|---|
| `SUPPORTED_ASSETS = { USDT: [tron,bsc,polygon], USDC: [polygon,base,bsc] }` | Assets are per-network pairs with UUIDs; far larger set; must be fetched |
| `ALL_NETWORKS` (15 names incl. "Stellar") | 16 networks; the list mixes marketing names and slugs |
| `CHAINS[].feeUsd` flat fees | Fees are quoted per transaction (`/withdraw/network-fee`) |
| `MARKET` hardcoded NGN rates | `GET /v1/assets/rates` + fiat session rate |
| `CHAINS[].confirmations` (20/15/30/12…) | Not a documented client-facing constant; confirmations are provider-side |
| `CHAINS[].test` regexes | `GET /v1/addresses/validate` |
| Ethereum listed as a wallet asset | Supported for NGN, but absent from `WALLETS` |
| Solana in `CHAINS` | Supported by Blockradar, unused by the app |
| "Minimum deposit 10 USDT" | Not in docs — must come from corridor `limits` |

---

## 9. Features Blockradar cannot support, or that require approval

### 9.1 Cannot support at all (product must be removed, marked unavailable, or re-scoped)

| Feature | Verdict | Evidence |
|---|---|---|
| **Virtual USD cards** (3 customer routes + 1 admin route) | **No card-issuing API exists.** Out of scope per spec §13 | Docs contain no card product; `see-all-products` lists 21 products, none card-related |
| **US virtual bank account** (deposit ACH/wire, hold USD, wire out) | **Not a Blockradar product.** Virtual Accounts are *fiat-in → stablecoin*, not a USD account you hold and wire from | `use-cases/virtual-accounts`: "receive fiat … automatically converted to stablecoins" |
| **Holdable NGN wallet balance + separate bank payout** | Blockradar OffRamp pays a bank directly; no NGN balance account | `withdraw-fiat` v2 flow |
| **Receive BTC** | "There are no Bitcoin wallets or deposit addresses, so you cannot receive BTC" | FAQ |
| **DAI / BUSD / IDRX / ZARP / MXNB / OUSD on testnet** | Mainnet-only | Supported Assets table |
| **USDT on Tron → NGN** | Tron absent from the NGN corridor | Supported Fiat Currencies |
| **Free-form AML rule engine** (5 custom thresholds in `/admin/compliance`) | Only `GET /v1/aml/lookup` exists — address screening against OFAC/FBI/Tether/Circle. No rules API | `aml-screening` |
| **Manual "top up gas"** | Activation/sweep economics are automatic; Tron activation is paid by the first sender, Stellar reserve comes from the master wallet, Solana rent from the fee payer | `address-activation` |
| **Per-chain flat withdrawal fees** | Fees are quoted, not tabled | `withdraw/network-fee` |
| **KYB/BVN/NIN identity verification** | Blockradar does **not** verify Nigerian identities. Its `customer.onboarding` is a *fiat-provider* KYB flow, distinct from Globify's own KYC | `customer-fiat-flows`: "customer onboarding does not unlock a missing business integration" |
| **Self-serve interbank name enquiry for Globify's own bank list** | Only corridor `payment-methods` + `resolve` — not a general NIBSS lookup | `withdraw-fiat` |

### 9.2 Requires approval / gating before it works

| Capability | Gate |
|---|---|
| **Withdraw Fiat (NGN payout)** | KYB: "Complete the Due Diligence process on the Dashboard: My Wallets → Settings → Compliance… your business must be approved with that provider before you can use the corridor" |
| **Virtual Accounts (NGN deposits)** | KYB **plus** explicit feature activation: "request virtual account activation from support@blockradar.co" |
| **Fiat deposit/withdraw generally** | Paid plan: "Depositing fiat and converting it to a stablecoin is a paid feature… Upgrade from Dashboard → Settings → Subscription" |
| **Liquidity Pool rates** | "approved Liquidity Providers" only |
| **IP allowlist** | Configured per account; recommended before production |
| **Testnet payouts** | "Testnet payouts do not deliver fiat"; a real demo payout needs a mainnet wallet |
| **Per-wallet API keys** | One key per master wallet — multi-chain deployment needs multiple keys and a secrets strategy |

### 9.3 Documentation gaps I will not guess around (to raise with Blockradar)

1. Exact NGN payout **limits** (`minAmount`/`maxAmount`) per method — only returned dynamically.
2. Whether **NGN payouts are enabled for a Nigerian-incorporated business** by default, and typical approval duration ("depends on the provider and corridor").
3. **Sweep cost** who pays gas for EVM sweeps at scale.
4. Whether **child-address balances can fund a fiat payout** without a prior sweep (child-address execute exists, so probably yes — needs confirmation).
5. **Rate limit** numbers: only `429` is documented, no quota.
6. Whether **`cNGN` can be held and later redeemed to NGN** as a balance alternative.
7. **Customer identity** requirements when using `customerId` on fiat flows.
8. Mainnet **BTC payout** minimums and whether it is enabled per account.

---

## 10. Phased implementation plan (preserving working functionality)

Rules applied throughout: no new provider, no invented endpoints, no fake success states, no framework change, no deletion of working UI without a stated reason. Every phase ends with a gate that must pass before the next begins.

### Phase 0 — Make the project runnable (blocking, ~0.5 day)

| Task | Why |
|---|---|
| `git init` + initial commit of the current tree | There is no rollback today; spec §16.11 |
| `npm install` and commit `package-lock.json` | No `node_modules`, no lockfile |
| Add `.env.example` (`DATABASE_URL`, `BLOCKRADAR_API_KEY_*`, `WEBHOOK_SECRET`) and `.gitignore` | No env scaffolding; and secrets must never re-enter the client bundle |
| Verify `next build` and `npm run typecheck` pass on the untouched tree | Establish a green baseline before any edit |
| Capture baseline screenshots of all 48 routes | Prove later that working UI was preserved |

**Gate:** build + typecheck pass; baseline captured; **zero** functional changes.

### Phase 1 — Audit sign-off (this document)

**Gate:** client approves §1–§9, the out-of-scope list (§4/§9.1), and the NGN corridor decision (**does Globify launch on Ethereum/Base/Polygon, or is Tron required and therefore blocked pending provider confirmation?**).

### Phase 2 — Foundation (branding + data layer, no money moves yet)

| Workstream | Content |
|---|---|
| Brand | Apply §6 everywhere; add `icon.svg` + OG image; replace plug glyph; `YP-` → `GLB-` |
| Database | Real Drizzle schema: customers, wallets, assets, networks, addresses, transactions, ledger_accounts, journal_entries, journal_lines, holds, recipients, quotes, payouts, webhook_events, reconciliation_runs, compliance_cases, audit_logs |
| Auth | Real sessions (httpOnly cookie), password hashing, OTP that rejects wrong codes, PIN hashing, route middleware for `/app` and `/admin` |
| Blockradar client | Server-only module; per-wallet keys; retries with backoff; typed responses; **no key reaches the browser** |
| Catalogue | Server-side cache of `GET /v1/assets`, `/v1/blockchains`, `/v1/assets/rates`; replaces `SUPPORTED_ASSETS`, `ALL_NETWORKS`, `MARKET`, `CHAINS[].feeUsd` |
| Webhooks | `/api/webhooks/blockradar`: raw-body HMAC-SHA512 verify, idempotent insert, queue, 200-fast |
| Ledger | Double-entry posting service; every journal balances (assert in code + test) |

**Gate:** auth works and rejects bad OTP/PIN; catalogue served from Blockradar sandbox; a webhook with a bad signature is rejected and one with a good signature is deduplicated; a test deposit posts a balanced journal.

### Phase 3 — Customer money flows (replace the fakes)

| Order | Feature | Replaces |
|---|---|---|
| 1 | Wallet provisioning: real addresses via `POST …/addresses`, keyed to `customerId` in `metadata` | BR-03, BR-04, DB-15/DB-18 |
| 2 | Receive: real address + real QR + `deposit.*` tracking, pending vs available split | `/app/receive` simulation, fake QR |
| 3 | Unified transaction history from DB + `GET …/transactions` | `/app/transfers` constants |
| 4 | Send crypto: `GET /v1/addresses/validate` → network fee quote → PIN → `POST …/withdraw` → `withdraw.*` | BR-01, BR-12, DB-33 |
| 5 | **NGN off-ramp** (single flow): assets → rates/session → methods → requirements → resolve → quote → execute → `offramp.*` | `/app/convert` + NGN tab of `/app/withdraw` |
| 6 | Recipients: DB-backed, shared with withdraw; whitelist via real endpoints | DW-04 |
| 7 | Convert (asset↔asset): swap quote/execute + `swap.*` | BR-11, BR-12 |
| 8 | Cards & USD account: mark **unavailable**, remove from dashboard money flow, keep routes redirecting with an explanatory state | §9.1 |

**Gate:** in Blockradar sandbox — one real deposit credited once, one withdrawal broadcast, one NGN payout executed end-to-end (or explicitly blocked with the corridor reason surfaced), duplicate webhook delivery credits once, quote expiry handled.

### Phase 4 — Admin (operational truth)

Order: customers → transactions → KYC review → ledgers → reconciliation → webhooks/health → audit → team/permissions → rates (Blockradar-sourced, read-only where provider-owned). Replace every row in §3.1 with a real action or an explicit "unavailable" state. Capability that stays out of scope (cards, USD account, fake AML rules, fake gas top-up, fake provider tests) is **removed**, not stubbed.

**Gate:** every admin mutation writes an audit row and is reflected on the customer side; reconciliation run compares ledger vs Blockradar balances and reports real breaks; RBAC denies a Support user a Finance action.

### Phase 5 — QA and readiness

Playwright over all routes; responsive checks; authz matrix; webhook signature/dedup/replay; failure injection (timeout, 500, session expired); ledger integrity property tests; secret scan of the client bundle; accessibility pass on the preserved design system.

**Gate:** test suite green, no secrets client-side, no route returns a fabricated success, and the §14 acceptance criteria from the spec are individually evidenced.

### What is explicitly **not** in this plan

Lending, staking, yield, NFTs, trading charts, AI assistants, gamification, a second crypto provider, card issuing, USD bank accounts, and any endpoint not present in the documentation I crawled.

---

## Appendix A — Blockradar facts used, with sources

| Fact | Source page |
|---|---|
| 16 networks, mainnet + testnet | `/en/use-cases/integrations` |
| 14 stablecoins, per-network testnet matrix | `/en/use-cases/supported-assets` |
| NGN → Ethereum/Base/Polygon (USDC + USDT), Base (EURC) | `/en/use-cases/supported-fiat-currencies` |
| v2 off-ramp: 8 endpoints, session, `bank_transfer`, fee in USDC, 60 s | `/en/use-cases/withdraw-fiat` |
| `x-api-key`, one key per master wallet | `/en/about-the-api/authentication`, `/en/essentials/wallets` |
| HMAC-SHA512 `x-blockradar-signature`, 2 h 35 min retries | `/en/utilities/webhooks` |
| Full event list incl. `offramp.*`, `deposit.swept.*` | `/en/utilities/webhooks` |
| BTC payout-only, no BTC receive | `/en/introduction/faq` |
| Auto-sweep default on; `disableAutoSweep` | `/en/use-cases/deposit-stablecoins` |
| Stellar/Tron/Solana activation economics | `/en/essentials/address-activation` |
| AML = OFAC/FBI/Tether/Circle address lookup only | `/en/use-cases/aml-screening` |
| KYB gates fiat features per corridor; virtual accounts need activation + paid plan | `/en/introduction/faq`, `/en/use-cases/virtual-accounts` |
| Swap is async; wait for `swap.success` before payout | `/en/use-cases/withdraw-fiat` |
| Exact paths for 20 core operations | embedded OpenAPI in `/en/api-reference/*` |

## Appendix B — Decisions required from you before Phase 2

1. **NGN corridor.** Launch on Ethereum/Base/Polygon (documented), or hold for Tron? This decides whether the headline "USDT on Tron" story survives.
2. **Cards and USD account.** Confirm they are parked (spec §13) so I can remove them from the money flow and mark them unavailable rather than build them.
3. **KYC provider.** Blockradar does not verify BVN/NIN. Which provider, or defer UI-only until chosen?
4. **Legal entity & domain.** "Damco Space Inc." vs the RC field; `@globify.app` vs a supplied domain.
5. **Multi-chain key strategy.** One master wallet per chain (one key each) is the documented model — confirm.
6. **Identity model.** Blockradar `customerId` for fiat flows: use it, or keep business-owned flows and track customers only internally?
7. **Hosting & queue.** Postgres is assumed; Redis/BullMQ is proposed by the spec — confirm the target environment.

---

*End of audit. No code, configuration or data was modified in producing this document.*
