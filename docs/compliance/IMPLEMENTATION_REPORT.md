# Policy Acceptance — Implementation Report

**Date:** 2026-11-28
**Branch:** `build/globify-platform`
**Commit:** `355eaf3`
**Deployment:** none. Not pushed. Not deployed.

## 1. Files created

| Path | Purpose |
|---|---|
| `docs/compliance/GLOBIFY_GLOBAL_AML_CFT_CPF_POLICY.md` | Canonical AML/CFT/CPF policy (GLOB-COM-AML-001 v1.0) |
| `docs/compliance/GLOBIFY_GLOBAL_KYC_CDD_POLICY.md` | Canonical KYC/CDD policy (GLOB-COM-KYC-001 v1.0) |
| `docs/compliance/README.md` | How policies are published, hashed and enforced |
| `docs/compliance/IMPLEMENTATION_REPORT.md` | This report |
| `src/modules/policies/service.ts` | Registry reads, acceptance status, content loading |
| `src/modules/policies/actions.ts` | Reacceptance server action |
| `src/modules/policies/markdown.tsx` | Dependency-free markdown renderer |
| `src/modules/policies/corridors.ts` | Six-corridor registry + server-side validator |
| `src/components/policy/PolicyPage.tsx` | Public policy page |
| `src/components/policy/PrintButton.tsx` | Print affordance |
| `src/components/policy/AcceptPoliciesForm.tsx` | Blocking acceptance form |
| `src/components/auth/SignupForm.tsx` | Registration form (moved out of the page) |
| `src/app/(marketing)/legal/aml-policy/page.tsx` | Public route |
| `src/app/(marketing)/legal/kyc-policy/page.tsx` | Public route |
| `src/app/accept-policies/page.tsx` | Gate for outstanding acceptance |
| `src/app/app/compliance/page.tsx` | Customer acceptance record |
| `src/app/admin/(console)/policies/page.tsx` | Staff acceptance evidence |
| `scripts/publish-policies.ts` | Controlled publication |
| `scripts/verify-policies.ts` | 16 registry/acceptance/corridor tests |
| `scripts/verify-signup.mjs` | 14 browser enforcement tests |
| `drizzle/0003_huge_vector.sql` | Migration |

## 2. Files modified

`src/db/schema.ts` (two tables, four enums), `src/lib/auth/actions.ts` (registration
rewritten with enforcement + transaction), `src/app/(auth)/signup/page.tsx` (now a
server component), `src/app/app/layout.tsx` (acceptance gate), `src/components/shell.tsx`
(two nav entries), `src/app/(marketing)/page.tsx` (corridors section, Bitcoin),
`src/components/landing.tsx` (licensing FAQ removed), `src/components/marketing.tsx`
(pricing link removed), `src/db/seed.ts` (dev fixture acceptance), audit scripts.

## 3. Migrations

`drizzle/0003_huge_vector.sql` — additive only: `policy_type`, `policy_status`,
`legal_review_status`, `acceptance_method` enums; `policy_documents`;
`customer_policy_acceptances`. No table dropped, renamed or altered.

Pre-migration schema snapshot was taken (`/tmp/globify-predomain.sql`, 941 lines).

## 4. Registration changes

Two independent, unchecked-by-default checkboxes, one per policy, each linking to
the full document in a new tab. Neither preselects the other. Terms acceptance is
separate and not bundled with policy consent.

Server-side (`registerAction`): resolves active versions from the registry; refuses
if either policy is unpublished; requires both consents; refuses a form whose
rendered version differs from the active one; writes customer, both acceptances and
the audit event in one transaction; ignores any client timestamp.

## 5. Public URLs

- `/legal/aml-policy`
- `/legal/kyc-policy`
- `/accept-policies` (authenticated, blocking)

## 6. Enforcement behaviour

Verified in a real browser: with neither policy accepted the submit is disabled;
accepting only AML leaves it disabled; accepting both enables it; registration then
completes and exactly two acceptance rows are written, bound to the active versions
and file hashes.

Existing customers without acceptance: every `/app` route redirects to
`/accept-policies`; both policies remain readable; logout available.

## 7. Versioning and reacceptance

Published versions are immutable — republishing the same version with a different
hash is refused. A material change is a new version; publishing it deactivates the
previous one, so `acceptanceStatus` reports outstanding and the gate re-engages.
Accepting writes a new row; the historical row is never modified.

## 8. Tests executed

| Suite | Result |
|---|---|
| `verify-core` (ledger + webhook invariants) | 13/13 |
| `verify-domain` (decimal, state machine, authz, capabilities) | 22/22 |
| `verify-policies` (registry, acceptance, corridors) | 16/16 |
| `verify-webhook` (HTTP, replay, tampering) | 6/6 |
| `verify-signup` (browser enforcement) | 14/14 |
| `smoke-auth` (browser) | 10/10 |
| `audit-ui` (route render) | 36/36 |

`npm run typecheck` and `npm run build` both clean.

## 9. Remaining legal and operational dependencies

1. **The founder's policy text was not supplied.** Both documents are structural
   drafts written from the specification and the controls that exist. They must be
   replaced with the approved wording and reviewed by Nigerian counsel.
2. Board approval and `effective_at` assignment — currently "Not yet assigned".
3. Identity provider (BVN/NIN) and liveness integration.
4. Corridor enablement requires provider approval per currency.
5. Retention automation, legal hold, and role-restricted access to raw IP/user-agent.
6. No signed acceptance artefact; consent is recorded, not signed.

## 10. Git and deployment

- Branch `build/globify-platform`, HEAD `355eaf3`.
- **No remote is configured**, so nothing has been pushed.
- Not deployed. No claim of deployment is made.

## 11. Additional requirements

- **Six corridors** (NGN, GHS, KES, UGX, TZS, ZAR) added to marketing with the
  requested headline, description and features. Server-side
  `validatePayoutDestination` refuses a currency that does not match the country, a
  bank in another country, an unknown country, and a disabled corridor. All six
  default to disabled; marketing says availability depends on provider approval.
- **Bitcoin** added to Supported assets, labelled payout-only, with an explicit
  statement that no wallet, deposit address or custody is offered.
- **Pricing** page and navigation removed; not replaced with another table.
- **Licensing FAQ** removed.
