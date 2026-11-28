# Blockradar Capability Map

**Purpose:** the provider contract Globify is built against. Every statement here is sourced from
`https://docs.blockradar.co` (guide pages and the embedded OpenAPI reference). Nothing is inferred
from endpoint naming.

**Verified:** 2026-11-28 against the live documentation index (`/llms.txt`, 201 API pages, 40 guide
pages).

**Integration status:** adapter contract implemented, live calls deferred to a separate phase.
See `src/infrastructure/providers/blockradar/`.

---

## 1. Connection and authentication

| Item | Value |
|---|---|
| Base URL | `https://api.blockradar.co` |
| Auth header | `x-api-key: <key>` |
| Key scope | **One key per master wallet.** A multi-chain deployment holds one key per chain. |
| Environments | Mainnet and testnet, separate keys and separate wallets |
| Versioning | `/v1/…` for wallets, addresses, transactions, withdrawals, swap, AML. `/v2/…` for fiat payout and virtual accounts. |

**Consequence for Globify:** key material is per-chain and server-side only. `readProviderConfig()`
reports which chains have credentials; the UI must degrade per chain, not globally.

---

## 2. Supported networks

16 networks, each with a testnet. All information is also available at runtime via
`GET /v1/blockchains`, which is the source of truth the app should use.

| Network | Testnet | Globify scope |
|---|---|---|
| Ethereum | Sepolia | **enabled** |
| Polygon | Amoy | **enabled** |
| Base | Sepolia | **enabled** |
| Tron | Nile | **enabled** |
| BNB Chain | Testnet | **enabled** |
| Arbitrum | Sepolia | available, not enabled |
| Optimism | Sepolia | available, not enabled |
| Solana | Devnet | available, not enabled |
| Stellar | Testnet | available, not enabled |
| Celo | Alfajores | available, not enabled |
| Lisk | Sepolia | available, not enabled |
| Avalanche | Fuji | available, not enabled |
| Asset Chain | Testnet | available, not enabled |
| Arc | Testnet | available, not enabled |
| Plasma | Testnet | available, not enabled |
| Tempo | Testnet | available, not enabled |

**Enabling a network is a product decision plus a credential.** The registry in
`src/infrastructure/providers/blockradar/capabilities.ts` governs it; the UI reads that registry and
never hardcodes a chain list.

---

## 3. Supported assets

14 stablecoins. **There are no volatile assets and no Bitcoin.**

| Asset | Mainnet | Testnet | Note |
|---|---|---|---|
| USDT | yes | yes | Testnet on BSC, Tron, Asset Chain |
| USDC | yes | yes | |
| DAI | yes | no | Mainnet only |
| BUSD | yes | no | Mainnet only |
| cUSD | yes | yes | |
| cNGN | yes | yes | Nigerian naira stablecoin |
| EURC | yes | yes | |
| IDRX | yes | no | |
| ZARP | yes | no | |
| JPYC | yes | yes | |
| MXNB | yes | no | |
| PYUSD | yes | yes | Testnet on Ethereum, Arbitrum, Solana |
| AlphaUSD | no | yes | Testnet only |
| OUSD | yes | no | |

Runtime source of truth: `GET /v1/assets`, filtered by `network`. Asset support is **per network** —
USDT on Tron is a different asset id from USDT on Ethereum. Globify must key balances on
`(asset, network)`, never on the ticker alone.

### Bitcoin

> "You can pay out in Bitcoin… Blockradar does not hold Bitcoin: there are no Bitcoin wallets or
> deposit addresses, so you cannot receive BTC."

- **BTC deposits: unsupported.** No address, no custody.
- **BTC payout:** only as a swap destination from a mainnet wallet, and only by explicit address.
- Globify therefore ships **no BTC wallet, no BTC receive screen, and no BTC balance**. The asset
  registry carries a `bitcoin.deposit` capability marked `unsupported` so a future dedicated
  provider can slot in without reshaping the wallet model.

---

## 4. Deposit architecture

```
Customer sends USDT
        │
        ▼
Child address (per customer, per chain)   ← POST /v1/wallets/{walletId}/addresses
        │                                    metadata carries our customer id
        ▼  deposit.processing → deposit.success
Webhook (HMAC-SHA512)                     ← verified, stored, deduplicated
        │
        ▼
Auto-sweep to master wallet (default on)  ← deposit.swept.success / .failed
        │                                    or POST /v1/wallets/{walletId}/sweep/assets
        ▼
Internal ledger: Dr assets:clearing  Cr liabilities:customer
```

**Verified facts:**

- Deposits arrive at a **child address**, not the master wallet.
- **Auto-sweep is on by default.** It can be disabled per address (`disableAutoSweep: true`), after
  which sweeping is manual.
- Address activation costs: Tron activates on the first TRX transfer (paid by the sender); Stellar
  reserves 0.5 XLM per trustline from the master wallet; Solana rent is paid by the fee payer.
  **EVM chains cost nothing to create.**
- `deposit.*` events apply only to on-chain `DEPOSIT` transactions. Fiat-to-crypto uses `onramp.*`.

**Globify rule:** a deposit is credited **only** when confirmed, `status === SUCCESS` and AML
screening is not blocking. Anything else is stored and left pending. This is implemented in
`src/lib/webhooks/handlers.ts` and covered by tests.

---

## 5. Withdrawal architecture

| Step | Endpoint |
|---|---|
| Quote network fee | `POST /v1/wallets/{walletId}/withdraw/network-fee` |
| Withdraw from master | `POST /v1/wallets/{walletId}/withdraw` |
| Withdraw from child address | `POST /v1/wallets/{walletId}/addresses/{addressId}/withdraw` |
| Batch withdraw | same path, `assets[]` array |
| Validate destination first | `GET /v1/addresses/validate` |
| Retry a failure | `POST /v1/wallets/{walletId}/transactions/retry` |
| Cancel | `POST /v1/wallets/{walletId}/transactions/cancel` |

**Verified facts:**

- Fees are **quoted per transaction**. There is no published flat fee table, so the UI must call the
  fee endpoint before showing a total.
- Address validation is a provider call, not a regex. This replaces the old client-side pattern
  matching that accepted a wrong EVM network.
- Stellar recipients support memos via `recipientRouting` (`memo_id`, `memo_text`, `none`); Solana
  attaches `note` as an on-chain memo.
- Statuses arrive by webhook: `withdraw.success`, `withdraw.failed`, `withdraw.cancelled`.

---

## 6. Fiat payout (stablecoin → NGN bank)

The **v2 corridor flow**. This is the only documented route to naira, and it is a single atomic
payout — **not** "convert to an NGN balance, then withdraw".

| # | Step | Endpoint |
|---|---|---|
| 1 | Assets withdrawable | `GET /v2/wallets/{id}/withdraw/fiat/assets` |
| 2 | Currencies + rate, opens session | `GET /v2/wallets/{id}/withdraw/fiat/rates?assetId&currency&amount&amountSide` |
| 3 | Payment methods for the corridor | `GET /v2/wallets/{id}/withdraw/fiat/payment-methods?sessionId` |
| 4 | Required fields (JSON Schema) | `GET /v2/wallets/{id}/withdraw/fiat/payment-method-requirements` |
| 5 | Resolve beneficiary name | `POST /v2/wallets/{id}/withdraw/fiat/payment-method/resolve` |
| 6 | Quote | `POST /v2/wallets/{id}/withdraw/fiat/quote` |
| 7 | Execute | `POST /v2/wallets/{id}/withdraw/fiat/execute` |
| 8 | Track | `offramp.processing` → `offramp.success` / `offramp.failed` |

**Verified NGN specifics:** method `bank_transfer`, `country: "NG"`, `fiatCurrency: "NGN"`,
`paymentMethodCategory: "bank"`, `processingSeconds: 60`, fee quoted in stablecoin (e.g. `"3.00"`
USDC), session bound by `sessionExpiresAt`. Errors: `FIAT_WITHDRAWAL_SESSION_EXPIRED`,
`FIAT_WITHDRAWAL_SESSION_UNAVAILABLE`.

**Session discipline:** the `sessionId` from step 2 binds wallet, asset, currency, amount, side,
provider and route. Mixing a session with routing values from another rate request is invalid. On
expiry the flow restarts at step 2.

### NGN corridor support — the constraint that shapes the product

| Fiat | USDC chains | USDT chains | EURC chains |
|---|---|---|---|
| **NGN** | Ethereum, Base, Polygon | Ethereum, Base, Polygon | Base |

**Tron is absent.** USDT on Tron can be received and withdrawn, but **cannot be paid out to a
Nigerian bank**. The product must state this rather than discover it at payout time.

---

## 7. Virtual accounts (NGN deposits)

Fiat in, converted to stablecoin on arrival. `POST` per the v2 discovery → requirements → create
flow.

| Gate | Requirement |
|---|---|
| KYB | Due diligence approved under *My Wallets → Settings → Compliance* |
| Feature activation | Requested separately from `support@blockradar.co` |
| Plan | Must include stablecoin access |

NGN deposits are live. On arrival, NGN bank transfers can auto-fund **cNGN**; other corridors settle
to USDC.

**Globify:** virtual accounts are implemented behind a capability flag that is `false` until both the
approval and the activation exist. Until then the NGN funding screen states the account is not
issued rather than showing a placeholder number.

---

## 8. Swap and cross-chain

| Operation | Endpoint |
|---|---|
| Quote | `POST /v1/wallets/{walletId}/swaps/quote` |
| Execute | `POST /v1/wallets/{walletId}/swaps/execute` |
| Child-address variants | `…/addresses/{addressId}/swaps/quote` and `/execute` |

- The API decides whether a request is a swap (same chain) or a bridge (different chain) from
  `fromAssetId` and `toAssetId`.
- **Swaps are asynchronous.** The documentation is explicit: wait for `swap.success` before starting
  any dependent payout.
- Events: `swap.success`, `swap.failed`, `swap.cancelled`.

**Globify rule:** a swap is never shown as complete on request success. It settles on `swap.success`.

**Separate product:** *Gateway* moves USDC across chains via Circle CCTP with no bridge risk. It is
distinct from swap and is not part of the initial scope.

---

## 9. Webhook handling

| Item | Value |
|---|---|
| Header | `x-blockradar-signature` |
| Algorithm | **HMAC-SHA512** of the raw request body, keyed with the wallet API key |
| Acknowledgement | HTTP 200. Anything else retries for **~2h 35m** |
| Idempotency | Provider may deliver twice; the receiver must deduplicate |

**Event families in scope:** `deposit.*`, `withdraw.*`, `offramp.*`, `swap.*`, `onramp.*`,
`customer.onboarding.*`, `salvage.*`, `signed.*`, `gateway-*`, plus staking/reward families for
products Globify does not use.

**Transaction types in payloads:** `DEPOSIT`, `WITHDRAW`, `OFFRAMP`, `ONRAMP`, `SWAP`, `SALVAGE`,
`AUTO_SETTLEMENT`, `AUTO_FUNDING`, `SIGNED`, `GATEWAY_DEPOSIT`, `GATEWAY_WITHDRAW`,
`REWARD_DEPOSIT`, `REWARD_WITHDRAW`.

**Implemented:** raw-body HMAC verification in constant time across every configured key, persistence
before processing, unique dedupe key, idempotent handlers, failure records. See
`docs/WEBHOOK_ARCHITECTURE.md`.

---

## 10. AML

`GET /v1/aml/lookup?address=` screens one address against **OFAC, FBI, Tether blocklist and Circle
blocklist** in real time.

**Limits that matter:**

- It is **address screening only**. It is not a customer-identity check, not a transaction-monitoring
  engine, and not a substitute for Nigerian AML obligations.
- There is **no rules API**. The old admin "rule thresholds" screen had no provider counterpart and
  has been removed from the capability set.
- Deposit payloads carry an `amlScreening` result; Globify treats a non-`success` status as
  non-creditable.

---

## 11. Provider limitations

| Limitation | Consequence for Globify |
|---|---|
| No Bitcoin custody or deposit addresses | No BTC wallet. Registry marks it unsupported. |
| No card issuing | Card pages parked and marked unavailable. |
| No USD bank account product | USD-account pages parked. *Virtual Accounts* is fiat-in→stablecoin, a different thing. |
| No NGN balance account | NGN payout is a single offramp, not a holdable balance. The ledger models NGN as a customer liability only where Globify actually owes naira. |
| Tron absent from NGN corridor | Cannot promise fiat payout from Tron. Stated in the UI. |
| Fees are quoted per transaction | No static fee table in the client. |
| No identity verification | BVN/NIN KYC needs a separate provider. Blockradar's `customer.onboarding` is a *fiat-provider* KYB flow. |
| One API key per master wallet | Key management is per chain. |
| Rate limits | `429` documented, **no published quota**. Discovery endpoints should be cached. |
| Fiat corridors vary by provider | Only request approvals for corridors actually used. |

---

## 12. Approval and activation dependencies

| Capability | Gate |
|---|---|
| Stablecoin deposits, withdrawals, addresses | None beyond an account and a wallet |
| Swap / bridge | None documented |
| AML lookup | None documented |
| **Fiat payout (NGN)** | KYB approval per corridor |
| **Virtual accounts (NGN in)** | KYB **plus** support-requested feature activation **plus** a plan with stablecoin access |
| Liquidity Pool rates | Approved Liquidity Providers only |
| IP allowlist | Configured per account; recommended before production |
| Mainnet | KYB, signed agreement, live keys |

**Globify environment flags** mirror these gates so a fresh deployment cannot move money before
approval:

```
BLOCKRADAR_MODE=disabled            # disabled | sandbox | live
BLOCKRADAR_TEST_MODE=true
BLOCKRADAR_FIAT_CORRIDOR_APPROVED=false
BLOCKRADAR_VIRTUAL_ACCOUNTS_APPROVED=false
```

---

## 13. Open questions to raise with Blockradar

Recorded as unknowns rather than guesses:

1. Per-method NGN payout **limits** (`minAmount` / `maxAmount`) — only returned dynamically.
2. Approval **duration** for a Nigerian-incorporated business, and whether NGN is enabled by default.
3. **Sweep gas** cost allocation at scale on EVM.
4. Whether a **child-address balance** can fund a fiat payout without a prior sweep.
5. Published **rate limits** (only `429` is documented).
6. Whether **cNGN** can serve as a holdable naira balance and later be redeemed.
7. **Customer identity** requirements when passing `customerId` on fiat flows.
8. Mainnet **BTC payout** minimums and per-account enablement.
9. Exact response schema for `withdraw/network-fee`.
10. Full `fiat/execute` response beyond `id`, `status`, `processingStatus`.

---

## 14. Mapping to Globify modules

| Globify module | Provider capabilities | Status |
|---|---|---|
| `wallets` | address.create, address.list, address.balances | contract ready, calls deferred |
| `deposits` | deposit.webhook, transaction.read | handler implemented and tested |
| `withdrawals` | address.validate, withdrawal.network_fee, withdrawal.create, withdrawal.retry | contract ready |
| `conversions` | swap.quote, swap.execute | contract ready |
| `payouts` | fiat.* (6 operations) | contract ready, gated on approval |
| `virtual-accounts` | virtual_account.create | contract ready, gated |
| `compliance` | aml.lookup | contract ready |
| `reconciliation` | transaction.list, provider balances | internal implementation |
