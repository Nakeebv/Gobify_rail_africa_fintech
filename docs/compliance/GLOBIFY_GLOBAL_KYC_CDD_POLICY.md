# Globify Global Know Your Customer and Customer Due Diligence Policy

| | |
|---|---|
| **Document reference** | GLOB-COM-KYC-001 |
| **Version** | 1.0 |
| **Status** | Draft — Pending Legal, Regulatory and Governance Approval |
| **Legal review** | Pending |
| **Policy owner** | Compliance function, Damco Space Inc. |
| **Approved by** | Not yet approved |
| **Effective date** | Not yet assigned |
| **Last reviewed** | Not yet reviewed — initial draft |
| **Review cycle** | Annually, and on any material change in law, product or provider |
| **Supersedes** | None |
| **Customer acceptance required** | Yes |

> **Status notice.** This document is a draft prepared for internal review. It has not been
> approved by the board, has not been reviewed by external counsel, and does not by itself
> establish that Globify or Damco Space Inc. holds any licence, registration or regulatory
> approval. Customer acceptance of this policy does not confer regulatory approval, licensing
> or permission to use any financial service.

---

## 1. Corporate identity

| | |
|---|---|
| Customer-facing brand | **Globify** |
| Legal entity | **Damco Space Inc.** |
| Business activity | Multi-asset digital wallet and cross-border settlement platform |
| Primary market | Africa — Nigeria, Ghana, Kenya, Uganda, Tanzania, South Africa |
| Regulatory registrations | None asserted in this document. See §10. |

## 2. Purpose

This policy defines how Globify identifies its customers, verifies who they are, understands
the purpose of the relationship, and keeps that understanding current. It supports the AML/CFT/CPF
Policy (GLOB-COM-AML-001), which governs the broader financial-crime framework.

It establishes:

- what must be verified before a customer can use regulated services;
- how verification evidence is collected and protected;
- how customers are tiered and what each tier permits;
- when due diligence must be refreshed or enhanced;
- how verification records are kept.

## 3. Scope

This policy applies to every natural person or entity that opens a Globify account, and to every
employee or contractor who handles identity data.

## 4. Definitions

| Term | Meaning |
|---|---|
| **KYC** | Know your customer — establishing and verifying identity. |
| **CDD** | Customer due diligence — identity plus risk understanding. |
| **EDD** | Enhanced due diligence, applied to higher-risk relationships. |
| **SDD** | Simplified due diligence, where permitted and risk is demonstrably low. |
| **Tier** | The verification level determining permitted limits and services. |
| **Liveness** | A check that the person presenting identity evidence is physically present. |
| **Source of funds** | Where the money used in the relationship came from. |
| **Source of wealth** | How the customer accumulated their overall wealth. |

## 5. Standard due diligence

Before a customer may use a regulated service, Globify collects and verifies:

1. **Identity** — full legal name, and a government-issued identifier as specified below.
2. **Date of birth** — matched against the identity record.
3. **Contact details** — an email address and a mobile number subject to verification.
4. **Residential address** — collected at onboarding; documentary evidence required at higher tiers.
5. **Liveness** — a selfie check confirming a real person is present and matches the identity.
6. **Risk assessment** — an initial view of customer, product, channel and geography risk.
7. **Screening** — sanctions, PEP and adverse-media screening where available.
8. **Purpose and expected activity** — why the customer is opening an account.

## 6. Verification tiers

Tiers determine the services available. A customer only reaches a tier when its requirements are
fully satisfied; partial completion does not grant partial access.

| Tier | Requirements | Permitted |
|---|---|---|
| **0 — Unverified** | Account created; policies accepted | Read policies, view account, contact support, log out. **No funds may move.** |
| **1 — Starter** | Verified name, date of birth, phone (where an SMS provider is configured), and identity number check | Receive into own addresses; limited conversion limits |
| **2 — Standard** | Tier 1 plus documentary identity and liveness, and address details | Full wallet, conversion and payout limits as configured |
| **3 — Enhanced** | Tier 2 plus proof of address, source of funds and source of wealth | Higher limits; eligibility for additional products |

> Where a verification provider is not yet connected, the corresponding tier cannot be granted.
> The application must show the requirement as unavailable rather than grant a tier on an
> unverified basis.

## 7. Enhanced due diligence

EDD applies to:

- PEPs and their family members and close associates;
- customers in jurisdictions assessed as higher risk;
- unusually large relationships relative to the customer's profile;
- customers whose source of funds cannot be satisfactorily established;
- customers introduced through higher-risk channels.

EDD requires at minimum: documented source of wealth, documented source of funds, senior
compliance sign-off, and more frequent review.

## 8. Ongoing due diligence

- Customer records are refreshed periodically according to risk.
- A material change in ownership, activity, jurisdiction or counterparty triggers review.
- Sanctions and watchlist data are re-screened on list updates.
- Where re-verification is required, the customer is notified and the affected capability is
  suspended until the requirement is met.

## 9. Evidence, privacy and retention

### 9.1 What is stored

- Identification numbers are **not** stored in clear text. A masked form and a one-way hash are
  retained for matching, in `kyc_records`.
- Verification status, tier, reviewer and decision timestamps are stored.
- Policy acceptance is stored separately and immutably (see the AML policy, §10).

### 9.2 Lawful basis

Identity data is processed to meet legal obligations, to perform the contract, and on the basis
of the customer's explicit consent where consent is the applicable basis. Policy acceptance
records are processed to evidence agreement to the terms of service.

### 9.3 Access

- Customer identity data is accessible only to authenticated staff with a compliance role.
- IP address and user-agent on acceptance records are visible only to authorised compliance
  personnel, not to general support.
- Every administrative access to compliance data is recorded in the audit log.

### 9.4 Retention and deletion

Records are retained for the period required by applicable law, and for the longer of that period
and seven years after the relationship ends. Deletion requests are honoured only where no legal
retention obligation applies; where an obligation applies, the request is declined and the reason
is recorded.

### 9.5 What is deliberately not collected

Globify does not collect device fingerprints, behavioural biometrics or other data beyond what the
verification and evidential purpose requires.

## 10. Jurisdictional limitations

1. **No licence is asserted.** Damco Space Inc. does not claim to hold, and this document does not
   evidence, any licence, registration, authorisation or approval from any financial regulator.
2. **Identity providers are third parties.** BVN, NIN or equivalent checks depend on an approved
   provider. Where no provider is connected, verification cannot be completed and no tier is
   granted.
3. **Local requirements prevail.** Where local law requires additional verification, that
   requirement applies in addition to this policy.
4. **Provider onboarding is separate.** The settlement provider's own customer-onboarding checks
   do not replace Globify's identity obligations.
5. **Not legal advice.** This document is an internal policy draft, not a legal opinion.

## 11. Roles and responsibilities

| Party | Responsibility |
|---|---|
| Compliance function | Owns this policy, approves EDD, reviews escalations |
| Operations staff | Executes verification and document review |
| Engineering | Implements verification gates, masking and access control |
| Customer | Provides accurate information and completes verification |

## 12. Controls currently implemented

| Control | Implementation |
|---|---|
| Verification status and tier stored per customer | `customers.kyc`, `customers.tier`, `kyc_records` |
| Identity numbers not stored in clear | `kyc_records.id_last4` and `id_hash`; no raw identifier column |
| Policy acceptance precondition | Registration requires both active policies; recorded with version and hash |
| Server-side tier and status reads | Pages read the database; tier is never taken from the browser |
| Audit trail | `audit_logs` on registration, staff actions and transaction transitions |
| Staff-only compliance access | Console routes require an authenticated staff session |

## 13. Controls pending implementation

| Requirement | Status |
|---|---|
| Identity verification provider (BVN/NIN) integration | Not integrated |
| Liveness check provider | Not integrated |
| Sanctions and PEP screening at onboarding | Not implemented |
| Tier-based transaction limits enforced server-side | Schema present (`user_limits`); enforcement not built |
| Periodic review scheduler | Not implemented |
| Staff role separation for compliance data | Role column exists; permission matrix not enforced |
| Document storage with encryption and access logging | Not implemented |

**No claim is made that Globify is fully compliant with any KYC regime.** This policy describes
intended standards and the controls that exist today.

## 14. Policy review, approval and versioning

- Reviewed at least annually and on material change.
- A material change produces a new version; published versions are never overwritten.
- Each version records a SHA-256 hash of its canonical content.
- Affected customers are asked to accept a new material version before continuing.
- Historical versions and their acceptance records are retained.

## 15. Approval record

| Role | Name | Signature | Date |
|---|---|---|---|
| Board approval | — | — | Not approved |
| Compliance lead | — | — | Not approved |
| External counsel review | — | — | Not performed |

**This policy is not approved. It is published as a draft for review and customer transparency.**
