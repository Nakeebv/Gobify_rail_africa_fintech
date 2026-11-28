# Globify Global Anti-Money Laundering, Counter-Terrorist Financing and Counter-Proliferation Financing Policy

| | |
|---|---|
| **Document reference** | GLOB-COM-AML-001 |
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
| Registered address | To be completed by the company |
| Regulatory registrations | None asserted in this document. See §11. |

References to "Globify" in this policy mean the brand operated by Damco Space Inc. References
to "the Company" mean Damco Space Inc.

## 2. Purpose

This policy sets out the standards Globify applies to prevent its platform being used to
launder the proceeds of crime, to finance terrorism, or to finance the proliferation of weapons
of mass destruction.

It establishes:

- the ownership and governance of financial crime risk;
- customer due diligence, beneficially extended by the KYC/CDD Policy (GLOB-COM-KYC-001);
- monitoring, screening and reporting expectations;
- record-keeping and evidential standards;
- how the policy is reviewed, versioned and evidenced.

## 3. Scope

This policy applies to all customers, employees, contractors, agents and service providers of
Damco Space Inc. who act for Globify, in respect of every product where Globify:

- holds or transmits customer value;
- initiates a crypto transfer on a customer's instruction;
- converts between assets or currencies;
- settles funds to a bank or mobile-money destination;
- creates or administers a customer identity record.

## 4. Definitions

| Term | Meaning |
|---|---|
| **AML** | Anti-money laundering. |
| **CFT** | Counter-terrorist financing. |
| **CPF** | Counter-proliferation financing of weapons of mass destruction. |
| **CDD** | Customer due diligence, as defined in the KYC/CDD Policy. |
| **Beneficial owner** | The natural person who ultimately owns or controls a customer or the funds used. |
| **PEP** | Politically exposed person, together with family members and close associates. |
| **Risk-based approach** | Allocating control intensity in proportion to assessed risk. |
| **Regulated service** | Any product through which customer funds can move. |

## 5. Policy statements

### 5.1 Prohibition

Globify prohibits the use of its services to facilitate money laundering, terrorist financing,
proliferation financing, sanctions evasion, fraud, or any other predicate offence. The Company
does not accept customers it cannot identify to its own standard.

### 5.2 Risk-based approach

The Company applies controls proportionate to assessed risk across customer risk, product risk,
delivery-channel risk and geographical risk. Higher-risk relationships receive enhanced
measures before and during the relationship.

### 5.3 Customer due diligence

No customer may transact until identity has been verified to the standard of the KYC/CDD Policy.
Verification is a precondition for access to regulated services, not a step that can be deferred
after funding.

### 5.4 Beneficial ownership

Where a customer acts for another person or entity, the Company identifies the underlying
beneficial owner and satisfies itself that the relationship is legitimate.

### 5.5 Sanctions and watchlists

Addresses, names and beneficiary details are screened against applicable sanctions, watchlist
and blocklist data, using the screening capability described in §8. A positive or inconclusive
result is escalated and, pending resolution, the affected transaction is held.

### 5.6 Transaction monitoring

Transactions are monitored for patterns inconsistent with the customer's verified profile,
including structuring, rapid movement without economic purpose, and exposure to high-risk
counterparties.

### 5.7 Enhanced due diligence

Enhanced measures apply to PEPs, customers in higher-risk jurisdictions, unusually large or
unusual-volume relationships, and any relationship where the Company cannot establish a
satisfactory source of funds.

### 5.8 Suspicious activity reporting

Suspected money laundering or terrorist financing is reported to the competent authority where
one exists and the Company is subject to that authority's jurisdiction. Reporting decisions are
taken by the compliance function, and customers are not informed where tipping-off prohibitions
apply.

### 5.9 Prohibited and restricted customers

The Company does not knowingly onboard persons subject to sanctions, persons in jurisdictions
where the service cannot lawfully be provided, or persons who decline to complete verification.

### 5.10 Record keeping

Records evidencing identity, risk assessment, monitoring outcomes, escalations and decisions are
retained for the period required by applicable law, and for the longer of that period and seven
years after the relationship ends.

### 5.11 Training and accountability

Personnel with compliance responsibilities receive periodic training. Responsibility for this
policy rests with the compliance function, reporting to the board of Damco Space Inc.

## 6. Roles and responsibilities

| Party | Responsibility |
|---|---|
| Board of Damco Space Inc. | Approves this policy; owns the risk appetite. |
| Compliance function | Interprets, operates and reports on this policy. |
| Operations staff | Executes verification, screening and escalation steps. |
| Engineering | Implements and maintains the controls in §8. |
| Every employee | Reports suspected financial crime; does not tip off. |

## 7. Customer lifecycle

1. **Before onboarding** — customer accepts this policy and the KYC/CDD Policy. Acceptance is
   recorded with the version and content hash.
2. **Onboarding** — identity verified; risk assessed; sanctions and PEP screening performed.
3. **During the relationship** — monitoring, re-screening on list updates, periodic review.
4. **On change** — material changes in ownership, activity or jurisdiction trigger review.
5. **On exit** — records retained; outstanding obligations discharged.

## 8. Controls currently implemented

The following controls exist in the application today and are verifiable in the repository:

| Control | Implementation |
|---|---|
| Versioned policy acceptance | `policy_documents` registry; acceptance bound to version and SHA-256 hash; immutable acceptance rows |
| Server-side acceptance enforcement | Registration is rejected unless both active policies were accepted; the browser cannot supply a policy version |
| Session integrity | scrypt password hashing; SHA-256-hashed session tokens; httpOnly cookies |
| Audit trail | `audit_logs` records registration, staff sign-in, address creation and transaction state changes |
| Webhook authenticity | HMAC-SHA512 verification over the raw body with replay protection |
| Ledger integrity | Double-entry posting with database-enforced balance constraints |
| Address screening | Address lookup against sanctions and blocklist data via the settlement provider, recorded in `aml_screenings` |

## 9. Controls pending implementation

The following are policy requirements that are **not yet operational**. They are stated here so
the gap between policy and control is explicit rather than implied:

| Requirement | Status |
|---|---|
| Formal customer risk scoring model | Not implemented |
| Automated transaction monitoring rules and alert queue | Schema present (`compliance_checks`), monitoring engine not built |
| Suspicious activity report workflow and regulator submission | Not implemented |
| Periodic review scheduling and refresh of expired CDD | Not implemented |
| PEP and adverse-media screening at onboarding | Not implemented |
| Record retention automation and legal hold | Not implemented |
| Independent AML audit | Not performed |
| Staff training programme | Not established |

**No claim is made that Globify is fully compliant with any AML regime.** This policy describes
intended standards and the controls that exist today.

## 10. Record keeping and evidence

Acceptance evidence consists of an immutable row in `customer_policy_acceptances` recording:

- the customer;
- the policy document identifier;
- the policy code and version;
- the SHA-256 hash of the canonical published document;
- a server-generated timestamp;
- the acceptance method (registration or reacceptance);
- where lawful and necessary, IP address and user agent.

Acceptance rows are never updated or deleted through the application. Historical versions remain
in the registry so an acceptance can be re-presented against the exact text that was accepted.

## 11. Jurisdictional limitations

This section states limits explicitly, so that no statement elsewhere in this document is read as
a regulatory claim.

1. **No licence is asserted.** Damco Space Inc. does not claim to hold, and this document does not
   evidence, any licence, registration, authorisation or approval from any financial regulator in
   Nigeria, Ghana, Kenya, Uganda, Tanzania, South Africa or elsewhere.
2. **No passporting.** The availability of a product in a country does not imply regulatory
   permission to offer it there.
3. **Provider dependency.** Settlement, custody and screening capabilities are provided by third
   parties. Their availability and approvals are prerequisites, not substitutes, for the Company's
   own obligations.
4. **Local law prevails.** Where local law imposes requirements stricter than this policy, local
   law governs. Where this policy conflicts with applicable law, applicable law governs and the
   conflict is escalated for resolution.
5. **Not legal advice.** This document is an internal policy draft, not a legal opinion.
6. **Destinations.** Some payout corridors, assets and counterparties are unavailable by design
   or by provider restriction. Availability is determined at the corridor level and is never
   implied by marketing material.

## 12. Policy review, approval and versioning

- This policy is reviewed at least annually, and on any material change in law, product,
  jurisdiction or provider.
- A material change produces a **new version**. Published versions are never overwritten.
- Each version records a SHA-256 hash of its canonical content.
- Only a published and active version may be required for acceptance.
- Where a new version materially affects customer obligations, affected customers are asked to
  accept the new version before continuing to use regulated services.
- Historical versions and the acceptance records bound to them are retained.

## 13. Approval record

| Role | Name | Signature | Date |
|---|---|---|---|
| Board approval | — | — | Not approved |
| Compliance lead | — | — | Not approved |
| External counsel review | — | — | Not performed |

**This policy is not approved. It is published as a draft for review and customer transparency.**
